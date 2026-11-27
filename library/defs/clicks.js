// SYNTH CLICKS · native score syntax is handled by CDP's text parser.
(function () {
  const limit = 32767, file = '/clickfile.txt';
  const initialScore = '1 1=120 4:4 1\n2 1=120 4:4 1\n';
  function boundary(id, flag, native, desc, mode, min, blank, note) {
    return {id, flag, native, desc, modes: [mode], type: mode === 1 ? 'number' : 'integer',
      range: [min, limit], unit: mode === 1 ? 's' : 'lines', init: null, blank, note};
  }
  CDP.process({
    key: 'clicks', program: 'synth', argv0: 'clicks', title: 'CLICKS', processId: 'cdp.synth.clicks',
    paths: {cdp: 'Time domain › SYNTH › CLICKS', soundshaper: 'not yet verified', command: 'synth clicks'},
    manual: 'clicks', engine: ['synth'], input: 'none',
    intro: 'Edit or paste a CDP click score. Number data lines from 1. Use tempo, meter and bar count, with optional accents, or enter TIME and GP lines. Renders a mono 44.1 kHz PCM WAV.',
    modes: [{label: 'Select by time'}, {label: 'Select by score line'}],
    params: [
      boundary('startTime', '-s', 'start', 'Start time', 1, 0, 0, 'blank = 0 s'),
      boundary('endTime', '-e', 'end', 'End time', 1, 0, limit, 'blank = end of score'),
      boundary('startLine', '-s', 'start', 'Start line', 2, 1, 1, 'blank = line 1'),
      boundary('endLine', '-e', 'end', 'End line boundary', 2, 2, limit, 'blank = end of score'),
      {id: 'zero', flag: '-z', native: 'zero', type: 'integer', desc: 'Music start line',
        range: [1, limit], unit: 'lines', init: null, blank: 1, note: 'existing score line, blank = line 1'},
      {id: 'lineTimes', flag: '-t', type: 'switch', desc: 'Print score line times'}
    ],
    modules: [{use: 'textFile', file, init: initialScore, label: 'Click score (clickfile, numbered lines from 1)'}],
    argv: mode => ['@module:textFile', ...(mode === 1 ? ['startTime', 'endTime'] : ['startLine', 'endLine']), 'zero', 'lineTimes'],
    check(state, ctx) {
      const text = ctx.module('textFile').text();
      const fault = CLICKS_FAULTS.check(text, state.zero);
      if (fault) return fault;
      if (ctx.mode === 1 && (state.startTime ?? 0) >= (state.endTime ?? limit)) return 'End time must be later than start time.';
      if (ctx.mode === 2 && (state.startLine ?? 1) > (state.endLine ?? limit)) return 'End line must be at or after start line.';
      return '';
    },
    errorHint: (state, ctx, error) => CLICKS_FAULTS.errorHint(state, ctx.mode, error),
    importPreset(p, _ctx, current) {
      if (p?.process !== 'Clicks' || p.version !== 1) return p;
      const fields = Number.isInteger(p.mode) && p.states?.length === 2 && p.states[p.mode]?.fields;
      if (!fields) throw Error('Choose a Clicks preset.');
      const byTime = p.mode === 0;
      return {...current(), name: p.name, mode: p.mode + 1, dataText: fields.clickfile.value, parameters: {
        startTime: byTime ? fields['-s'].value : null, endTime: byTime ? fields['-e'].value : null,
        startLine: byTime ? null : fields['-s'].value, endLine: byTime ? null : fields['-e'].value,
        zero: fields['-z'].value, lineTimes: fields['-t'].value
      }};
    },
    notes: [
      {id: 'CLICKS-001', text: 'An empty or comment-only score can crash the CDP reader. The editor requires a data line.'},
      {id: 'CLICKS-002', text: 'Some nonzero start positions fail with a WebAssembly memory access error. The native renderer advances its click-data pointer when discarding early clicks. The render log identifies this fault when it occurs. The -t flag can also fail when the selected start is after the last score line begins.'},
      {id: 'CLICKS-003', text: 'In line mode, the end line normally marks the boundary before that line; the last score line is included when selected as end. CDP can also drop the final intended click if the end line begins with a rest. In time mode an end before the first click may leave the full track in the output.'},
      {id: 'CLICKS-004', text: 'CDP uses fixed-size score buffers and does not check the music-start offset against the score length. The editor checks these inputs before rendering.'},
      {id: 'CLICKS-005', text: 'CDP generates one random pulse and scales it for each accent. In the bundled engine, PCM conversion can wrap these amplitudes. Forcing float output produces invalid samples. This page renders 16-bit PCM.'}
    ]
  });
})();
