// MCHANPAN mode 1 · mchanpan mchanpan 1 inf outf panfile outchans [-ffocus]
(() => {
  const {cdpNumber} = CDP.util;
  const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;
  const wholeSpeaker = position => Number.isInteger(position) && position > 0;
  // Reads the pan data: time, position and pan type on each line.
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
  // Checks each timepoint against CDP's rules; returns one message per timepoint.
  function validate(points, ctx) {
    const n = ctx.state.outchans;
    return points.map(({time, position, type}, i) => {
      if (!Number.isFinite(time) || time < 0) return 'Time must be a non-negative number of seconds.';
      if (Math.round(time * ctx.rate) > 2147483647) return 'Time is beyond the CDP sample counter.';
      if (i && time <= points[i - 1].time) return 'Time must be greater than the preceding time.';
      if (!Number.isFinite(position) || position < 0 || position > n) return 'Position must be 0 to ' + n + ' for this layout.';
      if (![-1, 0, 1].includes(type)) return 'Path type must be −1, 0 or 1.';
      if (type === 0 || points[i - 1]?.type === 0) {
        if (!wholeSpeaker(position)) return 'A Direct path uses whole speaker numbers from 1 to ' + n + ' at both ends.';
      }
      return '';
    });
  }
  // Warnings that do not block the render: effects of CDP's own pan routine.
  function warning(points, ctx) {
    const warnings = [];
    if (points.some((p, i) => i > 0 && i < points.length - 1 && p.type === 0 && points[i - 1].type !== 0)) warnings.push('A Direct segment after a rotation can begin at the wrong speaker.');
    const end = points.at(-1), previous = points.at(-2);
    if (previous?.type && previous.position !== end.position && ctx.d > end.time) warnings.push('A final rotation can leave a faint signal beside its endpoint.');
    if (points[0]?.time > 0) warnings.push('CDP begins at the first position at 0 s, regardless of its printed time.');
    if (points.length === 1 && points[0].type !== 0 && !wholeSpeaker(points[0].position)) warnings.push('With one fractional timepoint CDP rounds the position. A position below 0.5 can be silent.');
    return warnings.join(' ');
  }

  // Keep the existing path editors mounted and their preset data available when switching modes.
  for (const name of ['speakerLayoutView', 'spatialTimepointEditor']) {
    // Wraps a shared editor so that it appears in mode 1 only.
    CDP.modules['mchanpan' + name] = (ctx, opts) => {
      const module = CDP.modules[name](ctx, opts);
      const mount = module.mount, update = module.update;
      let children;
      // Mounts the shared editor and remembers which elements it added.
      module.mount = holder => {
        const before = holder.children.length;
        mount(holder);
        children = [...holder.children].slice(before);
      };
      // Shows these elements in mode 1 only. In other modes the editor keeps its data but does not check or load.
      module.update = () => {
        for (const child of children) child.hidden = ctx.mode !== 1;
        if (ctx.mode === 1) update?.();
      };
      for (const method of ['problem', 'loadText']) {
        const original = module[method];
        if (original) module[method] = (...args) => ctx.mode === 1 ? original(...args) : undefined;
      }
      return module;
    };
  }
  const args = {
    1: ['@module:spatialTimepointEditor', 'outchans', 'focus'],
    2: ['@module:sequence', 'outchans', 'focus', 'minsil'],
    3: ['outchans', 'centre', 'spread', 'depth', 'rolloff', 'minsil', 'step'],
    4: ['outchans', 'centreFixed', 'spread', 'depth', 'rolloff'],
    5: ['@module:antiphon', 'outchans', 'minsil'],
    6: ['@module:antiphon', 'outchans', 'eventdur', 'gap', 'splicelen'],
    7: ['@module:crosspan', 'crossrolloff'],
    8: [],
    9: ['outchans', 'startchan', 'speed', 'rotationFocus', 'anticlockwise'],
    10: ['outchans', 'focus', 'minsil', 'grouping', 'avoid', 'randomCount']
  };
  const number = (id, desc, range, init, modes, extra = {}) => ({id, native: id, type: 'number', desc, range, init, modes, ...extra});
  const curve = (id, desc, range, init, modes, extra = {}) => number(id, desc, range, init, modes, {type: 'curve', ...extra});
  const numbers = text => text.split(/\r?\n/).flatMap(row => row.trim().startsWith(';') ? [] : row.trim().split(/\s+/).filter(Boolean).map(Number));
  // All values of a parameter: its timepoints or its fixed value.
  const values = (ctx, id) => {
    const p = ctx.curves.snapshot().parameters[id];
    return p.curve ? p.points.map(point => point[1]) : [p.value];
  };
  // Checks the two channel groups of the antiphon string.
  function antiphonProblem(text, ctx) {
    const groups = text.trim().split('-');
    if (groups.length !== 2 || groups.some(g => !/^[a-p]+$/.test(g))) return 'Antiphon must contain two groups of lower-case letters a–p separated by a hyphen.';
    if (groups.some(g => new Set(g).size !== g.length)) return 'Repeated channel in antiphon group.';
    if (groups.some(g => [...g].some(c => c.charCodeAt(0) - 96 > ctx.state.outchans))) return 'Antiphon channel exceeds output channel count.';
    if (groups.some(g => g.length % ctx.source.channels)) return 'Each antiphon group must be an integral multiple of input channel count.';
    return '';
  }
  // Checks the channel mapping of the crosspan data.
  function crosspanProblem(text, ctx) {
    const data = numbers(text), n = ctx.source.channels;
    if (!data.length || data.length % (n + 1) || data.some(v => !Number.isFinite(v))) return 'Each mapping timepoint needs a time and one channel per input channel.';
    let last = -1;
    for (let i = 0; i < data.length; i += n + 1) {
      if (data[i] < 0 || data[i] <= last) return 'Mapping times must be non-negative and strictly increasing.';
      last = data[i];
      const map = data.slice(i + 1, i + n + 1).map(v => v < 0 ? -Math.round(-v) : Math.round(v));
      if (map.every(v => v === 0)) continue;
      if (map.some(v => v < 1 || v > n) || new Set(map).size !== n) return 'Mapping channels must be a permutation of the input channels or all zero.';
    }
    return '';
  }
  // MODULE: plain curves. Shows the timeline in the modes with automation and reads their files.
  CDP.modules.mchanpanPlainCurves = ctx => ({
    update() { document.getElementById('timelineSection').hidden = ![3, 4, 6, 7, 9, 10].includes(ctx.mode); },
    loadText(name, text) {
      const id = name.slice(1, -4), lane = ctx.curves.lane(id);
      if (!lane || !args[ctx.mode].includes(id)) return undefined;
      const data = numbers(text);
      if (!data.length || data.length % 2 || data.some(v => !Number.isFinite(v))) throw Error('Expected time and value pairs.');
      const points = [];
      for (let i = 0; i < data.length; i += 2) {
        const [t, v] = data.slice(i, i + 2);
        if (t < 0 || (points.length && t <= points.at(-1)[0])) throw Error('Times must be non-negative and strictly increasing.');
        const [lo, hi] = lane.def.range;
        if (v < lo || v > hi || (lane.def.integer && !Number.isInteger(v))) throw Error('Value outside native parameter range.');
        points.push([t, v]);
      }
      if (points[0][0] > 0) points.unshift([0, points[0][1]]);
      const doc = ctx.curves.snapshot();
      Object.assign(doc.parameters[id], {curve: true, value: points[0][1], points, axis: null, distribution: null});
      ctx.curves.restore(doc);
      return points.length + ' timepoints';
    }
  });

  CDP.process({
    key: 'mchanpan', processId: 'cdp.multichannel.mchanpan', title: 'MCHANPAN', program: 'mchanpan', argv0: 'mchanpan', engine: ['mchanpan'],
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHANPAN', command: 'mchanpan mchanpan'}, manual: 'mchanpan',
    dataPanel: 'editor', plotsBesideTimeline: true, commonBeforeModules: true,
    intro: mode => mode === 1 ? 'Move a mono source around a ring of speakers. Set the position and the path to the next timepoint.' : 'Set the native parameters for the selected spatial process. Plain faithful page. A dedicated interface for this process is planned.',
    timeline: {sourceClock: true}, fitExempt: mode => mode === 1,
    modes: [
      {label: 'Timed path'}, {label: 'Event switching'}, {label: 'Stepwise spread'},
      {label: 'Continuous spread'}, {label: 'Antiphonal events'}, {label: 'Antiphonal sources'},
      {label: 'Channel remapping'}, {label: 'Reference only (Sound Loom, no output file)'},
      {label: 'Rotation'}, {label: 'Random event switching'}
    ],
    onlyModes: [1, 2, 3, 4, 5, 6, 7, 9, 10], showUnavailableModes: true,
    params: [
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [3, 16], init: 8, common: 'channels', modes: [1, 2, 3, 4, 5, 6, 9, 10]},
      {id: 'focus', native: 'focus', flag: '-f', type: 'number', desc: 'Focus', range: [0, 1], note: 'blank uses CDP default 1', optional: true, init: null, value: s => cdpNumber(s.focus), modes: [1, 2, 10]},
      number('minsil', 'Minimum inter-event silence', [(_d, r) => 2000 / r, (_d, r) => 32767000 / r], .5, [2, 3, 5, 10], {unit: 'ms', flag: mode => [2, 10].includes(mode) ? '-m' : '', rangeText: '2 to 32767 samples in ms'}),
      curve('centre', 'Spread centre', [0, 8], 1, [3]),
      number('centreFixed', 'Spread centre', [0, 8], 1, [4], {native: 'centre', type: 'integer'}),
      curve('spread', 'Spread', [0, 16], 8, [3, 4]),
      curve('depth', 'Maximum depth', [0, 8], 4, [3, 4]),
      curve('rolloff', 'Rolloff', [0, 1], 0, [3, 4]),
      {id: 'step', type: 'switch', flag: '-s', desc: 'Whole-speaker steps', modes: [3]},
      curve('eventdur', 'Antiphonal event duration', [0, 60], .5, [6], {unit: 's'}),
      curve('gap', 'Gap between events', [0, 60], 0, [6], {unit: 's'}),
      number('splicelen', 'Splice length', [0, 1000], 15, [6], {unit: 'ms', common: 'splice'}),
      curve('crossrolloff', 'Rolloff', [0, 1], 1, [7], {native: 'rolloff'}),
      number('startchan', 'Starting channel', [0, 16], 1, [9], {type: 'integer'}),
      curve('speed', 'Rotation speed', [0, 64], 1, [9], {unit: 'cycles/s'}),
      number('rotationFocus', 'Focus', [0, 1], 1, [9], {native: 'focus'}),
      {id: 'anticlockwise', type: 'switch', flag: '-a', desc: 'Anticlockwise rotation', modes: [9]},
      curve('grouping', 'Events per group', [1, 100], 1, [10], {flag: '-g', integer: true}),
      {id: 'avoid', type: 'switch', flag: '-a', desc: 'Avoid adjacent channels', modes: [10]},
      {id: 'randomCount', type: 'switch', flag: '-r', desc: 'Randomise group size', modes: [10]}
    ],
    modules: [
      {use: 'mchanpanspeakerLayoutView', key: 'speakerLayoutView', editor: 'spatialTimepointEditor', count: 'outchans', drawPath: true, displayModes: 'Spiral', positionCurve: true,
        turns: {'-1': -1, 0: 0, 1: 1}, whole: (p, previous) => p?.type === 0 || previous?.type === 0},
      {use: 'mchanpanspatialTimepointEditor', key: 'spatialTimepointEditor', file: '/panfile.txt', label: 'Path timepoints (panfile)',
        timeLabel: 'Time (time, 0 s or later, strictly increasing)',
        positionLabel: s => 'Position (pan-position, whole speakers 1–' + (s.outchans || 8) +
          ' for Direct, 0–' + (s.outchans || 8) + ' for rotations)',
        typeLabel: 'Path (pantype, to next timepoint)',
        types: [[0, '0 · Direct'], [1, '1 · Clockwise'], [-1, '−1 · Anticlockwise']],
        initial: '0 1 1\n1 2.5 1\n2 5 1\n', chooseInsertType: true, newPoint: {position: 1, type: 1}, decode, encode, validate, warning},
      {use: 'textFile', key: 'sequence', file: '/sequence.txt', modes: [2], loadFromPanel: true, init: '1 2 3 4',
        label: 'Event speaker sequence (snake data, rounded channels 1 to output count)', check: (text, ctx) => {
          const list = numbers(text).map(Math.round);
          return !list.length || list.some(v => !Number.isFinite(v) || v < 1 || v > ctx.state.outchans) ? 'Sequence must contain channels 1 to output channel count.' : '';
        }},
      {use: 'textFile', key: 'antiphon', file: '/antiphon.txt', modes: [5, 6], inline: text => text.trim(), init: 'ab-cd',
        label: 'Antiphon groups (antiphon, a–p separated by a hyphen)', check: antiphonProblem},
      {use: 'textFile', key: 'crosspan', file: '/crosspan.txt', modes: [7], loadFromPanel: true, init: '0 1 2\n1 2 1\n',
        label: 'Channel maps (crosspan, time in seconds then permutation or all zeros)', check: crosspanProblem},
      {use: 'labelledSources', modes: [6], roles: ['First antiphonal source'], more: i => 'Antiphonal source ' + i,
        check: files => files.some(f => f.channels !== files[0].channels) ? 'Antiphonal sources must have equal channel counts.' : ''},
      {use: 'mchanpanPlainCurves'},
      {use: 'multichannelMonitor'}
    ],
    argv: mode => args[mode],
    sourceCheck: (_state, ctx) => {
      const n = ctx.source.channels;
      if ([1, 2, 3, 10].includes(ctx.mode) && n !== 1) return 'MCHANPAN requires a mono source.';
      if (ctx.mode === 4 && n > 2) return 'MCHANPAN mode 4 requires mono or stereo.';
      if (ctx.mode === 7 && n < 2) return 'MCHANPAN mode 7 requires a multichannel source.';
      return '';
    },
    check(state, ctx) {
      if (ctx.mode === 3 && state.step && ['centre', 'spread', 'depth'].some(id => ctx.curves.snapshot().parameters[id].curve)) return 'Breakpoint files for centre, spread and depth cannot be used with -s.';
      if ((ctx.mode === 3 && values(ctx, 'centre').some(v => v > state.outchans)) || (ctx.mode === 4 && state.centreFixed > state.outchans)) return 'Spread centre exceeds output channel count.';
      if (ctx.mode === 6 && values(ctx, 'eventdur')[0] < .05) return 'Antiphonal steps too small (minimum .05 seconds at start).';
      if (ctx.mode === 9 && state.startchan > state.outchans) return 'Start channel exceeds output channel count.';
      return '';
    },
    importPreset(p, _ctx, preset) {
      const current = preset();
      if (p?.version !== 1 || p.process !== current.process) return p;
      return {...current, ...p, parameters: {...current.parameters, ...p.parameters},
        automation: {...current.automation, duration: p.reference?.seconds ?? current.automation.duration, ...p.automation,
          parameters: {...current.automation.parameters, ...p.automation?.parameters}}};
    },
    notes: [
      {id: 'MCHANPAN-001', text: 'After a rotation the next Direct segment can start at the last Direct target or at the starting speaker. With eight channels, 0 1 1 / 0.7 4 0 / 1.4 6 0 rotates toward 4 and then fades from 1 to 6. The path view shows the authored route.'},
      {id: 'MCHANPAN-002', text: 'CDP holds the last block-step position after a final rotation. At 44.1 kHz, 0 1 1 / 1 4 1 leaves about 0.4% of the dominant amplitude in speaker 5 after 1 s. Anticlockwise over the same endpoints can leave about 0.7% in speaker 3.'},
      {id: 'MCHANPAN-003', text: 'CDP accepts a positive first time but starts at the first position as soon as the source begins. 0.5 1 1 / 1 4 1 renders the same as 0 1 1 / 1 4 1. The editor retains the entered time.'},
      {id: 'MCHANPAN-004', text: 'With one fractional timepoint CDP defaults to Direct and rounds the position. 0 0.5 1 plays through speaker 1 and 0 0.25 1 is silent. The editor retains the fractional position.'},
      {id: 'MCHANPAN-006', text: 'Mode 8 is a Sound Loom-only operation: standalone/mchanpan.c selects NO_OUTPUTFILE. It remains disabled.'},
      {id: 'MCHANPAN-007', text: 'Mode 3 allows spread 0–16 in setup_mchanpan_param_ranges_and_defaults(), while usage describes 1–16. The page uses the source range.'},
      {id: 'MCHANPAN-005', text: 'The file reader intends to require advancing times but never updates its previous time in mode 1. CDP can accept duplicate or decreasing times with undefined traversal. The editor flags these timepoints and requires increasing times before rendering.'}
    ]
  });
})();
