// MCHANPAN mode 1 · mchanpan mchanpan 1 inf outf panfile outchans [-ffocus]
(() => {
  const {cdpNumber} = CDP.util;
  const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;
  const wholeSpeaker = position => Number.isInteger(position) && position > 0;
  function decode(text) {
    return text.split(/\r?\n/).flatMap((record, i) => {
      const row = record.trim();
      if (!row || row.startsWith(';')) return [];
      const values = row.split(/\s+/);
      if (values.length !== 3 || values.some(value => !decimal.test(value) || !Number.isFinite(Number(value)))) {
        throw Error('Expected three decimal values (time, pan-position, pantype) at file row ' + (i + 1) + '.');
      }
      const [time, position, type] = values.map(Number);
      return [{time, position, type}];
    });
  }
  function encode(points) {
    return points.map(p => [p.time, p.position, p.type].map(v => Number.isFinite(v) ? cdpNumber(v) : '').join(' ') + '\n').join('');
  }
  function validate(points, ctx) {
    const n = ctx.state.outchans;
    return points.map(({time, position, type}, i) => {
      if (!Number.isFinite(time) || time < 0) return 'Time must be a non-negative number of seconds.';
      if (Math.round(time * ctx.rate) > 2147483647) return 'Time is beyond the CDP sample counter.';
      if (i && time <= points[i - 1].time) return 'Time must be greater than the preceding time (MCHANPAN-005).';
      if (!Number.isFinite(position) || position < 0 || position > n) return 'Position must be 0 to ' + n + ' for this layout.';
      if (![-1, 0, 1].includes(type)) return 'Path type must be −1, 0 or 1.';
      if (type === 0 || points[i - 1]?.type === 0) {
        if (!wholeSpeaker(position)) return 'A Direct path uses whole speaker numbers from 1 to ' + n + ' at both ends.';
      }
      return '';
    });
  }
  function warning(points, ctx) {
    const warnings = [];
    if (points.some((p, i) => i > 0 && i < points.length - 1 && p.type === 0 && points[i - 1].type !== 0)) warnings.push('MCHANPAN-001 · A Direct segment after a rotation can begin at the wrong speaker.');
    const end = points.at(-1), previous = points.at(-2);
    if (previous?.type && previous.position !== end.position && ctx.d > end.time) warnings.push('MCHANPAN-002 · A final rotation can leave a faint signal beside its endpoint.');
    if (points[0]?.time > 0) warnings.push('MCHANPAN-003 · CDP begins at the first position at 0 s, regardless of its printed time.');
    if (points.length === 1 && points[0].type !== 0 && !wholeSpeaker(points[0].position)) warnings.push('MCHANPAN-004 · With one fractional timepoint CDP rounds the position. A position below 0.5 can be silent.');
    return warnings.join(' ');
  }

  CDP.process({
    key: 'mchanpan', processId: 'cdp.multichannel.mchanpan', title: 'MCHANPAN', program: 'mchanpan', argv0: 'mchanpan', engine: ['mchanpan'],
    paths: {cdp: 'MULTICHANNEL › MCHANPAN', command: 'mchanpan mchanpan'}, manual: 'mchanpan', mono: true,
    dataPanel: 'editor', plotsBesideTimeline: true, commonBeforeModules: true,
    intro: 'Move a mono source around a ring of speakers. Set the position and the path to the next timepoint.',
    modes: [
      {label: 'Timed path'}, {label: 'Event switching (later)'}, {label: 'Stepwise spread (later)'},
      {label: 'Continuous spread (later)'}, {label: 'Antiphonal events (later)'}, {label: 'Antiphonal sources (later)'},
      {label: 'Channel remapping (later)'}, {label: 'Reference only'},
      {label: 'Rotation (later)'}, {label: 'Random event switching (later)'}
    ],
    onlyModes: [1], showUnavailableModes: true,
    params: [
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [3, 16], init: 8, common: 'channels'},
      {id: 'focus', native: 'focus', flag: '-f', type: 'number', desc: 'Focus', range: [0, 1], note: 'blank uses CDP default 1', optional: true, init: null, value: s => cdpNumber(s.focus)}
    ],
    modules: [
      {use: 'speakerLayoutView', editor: 'spatialTimepointEditor', count: 'outchans', drawPath: true, displayModes: 'Spiral', positionCurve: true,
        turns: {'-1': -1, 0: 0, 1: 1}, whole: (p, previous) => p?.type === 0 || previous?.type === 0},
      {use: 'spatialTimepointEditor', file: '/panfile.txt', label: 'Path timepoints (panfile)',
        timeLabel: 'Time (time, 0 s or later, strictly increasing)',
        positionLabel: s => 'Position (pan-position, whole speakers 1–' + (s.outchans || 8) +
          ' for Direct, 0–' + (s.outchans || 8) + ' for rotations)',
        typeLabel: 'Path (pantype, to next timepoint)',
        types: [[0, '0 · Direct'], [1, '1 · Clockwise'], [-1, '−1 · Anticlockwise']],
        initial: '0 1 1\n1 2.5 1\n2 5 1\n', chooseInsertType: true, newPoint: {position: 1, type: 1}, decode, encode, validate, warning},
      {use: 'multichannelMonitor'}
    ],
    argv: ['@module:spatialTimepointEditor', 'outchans', 'focus'],
    notes: [
      {id: 'MCHANPAN-001', text: 'After a rotation the next Direct segment can start at the last Direct target or at the starting speaker. With eight channels, 0 1 1 / 0.7 4 0 / 1.4 6 0 rotates toward 4 and then fades from 1 to 6. The path view shows the authored route.'},
      {id: 'MCHANPAN-002', text: 'CDP holds the last block-step position after a final rotation. At 44.1 kHz, 0 1 1 / 1 4 1 leaves about 0.4% of the dominant amplitude in speaker 5 after 1 s. Anticlockwise over the same endpoints can leave about 0.7% in speaker 3.'},
      {id: 'MCHANPAN-003', text: 'CDP accepts a positive first time but starts at the first position as soon as the source begins. 0.5 1 1 / 1 4 1 renders the same as 0 1 1 / 1 4 1. The editor retains the entered time.'},
      {id: 'MCHANPAN-004', text: 'With one fractional timepoint CDP defaults to Direct and rounds the position. 0 0.5 1 plays through speaker 1 and 0 0.25 1 is silent. The editor retains the fractional position.'},
      {id: 'MCHANPAN-005', text: 'The file reader intends to require advancing times but never updates its previous time in mode 1. CDP can accept duplicate or decreasing times with undefined traversal. The editor flags these timepoints and requires increasing times before rendering.'}
    ]
  });
})();
