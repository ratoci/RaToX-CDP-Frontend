// Shared ENVEL WARP, RESHAPE and REPLOT modes. Ranges are from CDP8 tklib1.c and envlcon.h.
const ENVEL_WARP_MODES = (() => {
  const {number, integer, curve, window, reduce, input, output, table, tableDuration,
    sourceClock, tableClock, waveOut, textOut, envOut, textPattern, envPattern} = ENVEL;
  const labels = [
    'Normalise', 'Reverse', 'Exaggerate', 'Attenuate', 'Lift', 'Time stretch', 'Flatten',
    'Gate', 'Invert', 'Limit', 'Corrugate', 'Expand', 'Trigger', 'Ceiling', 'Duck', 'Count peaks'
  ];
  const group = 'Warp parameters';
  const lane = (id, native, desc, range, value, modes, extra = {}) =>
    curve(id, native, desc, range, value, {modes, group, ...extra});
  const gate = lane('gate', 'gate', 'Gate level', [0, 1], .15, [8, 9, 12, 13, 15]);
  const controls = [
    lane('exaggerate', 'exaggerate', 'Contour exponent', [.01, 100], 2, [3]),
    lane('attenuation', 'attenuation', 'Gain multiplier', [0, 1], .5, [4]),
    lane('lift', 'lift', 'Level lift', [0, 1], .1, [5]),
    number('stretch', 'timestretch', 'Envelope time multiplier', [.001, 1000], 1.4, {modes: [6]}),
    lane('flatten', 'flatten', 'Flattening width', [2, 5000], 4, [7], {integer: true, unit: 'windows'}),
    gate,
    integer('smooth', 'smoothing', 'Excise short low-level segments', [0, 32767], 0, {modes: [8, 12], unit: 'windows', note: '0 = off'}),
    lane('mirror', 'mirror', 'Mirror level', [0, 1], .45, [9]),
    lane('limit', 'limit', 'Limit level', [0, 1], .7, [10]),
    lane('threshold', 'threshold', 'Threshold level', [0, 1], .4, [10, 12, 15]),
    lane('trough', 'trofdel', 'Windows zeroed per trough', [1, 32767], 2, [11], {integer: true, unit: 'windows'}),
    lane('separation', 'peak_separation', 'Peak search separation', [2, 32767], 4, [11, 16], {integer: true, unit: 'windows'}),
    number('rise', 'rise', 'Minimum rise to trigger', [1 / 32767, 1], .15, {modes: [13]}),
    number('trigtime', 'dur', 'Time allowed for the rise', [5, Infinity], 80, {unit: 'ms', rangeText: 'envelope window to input duration', modes: [13]})
  ];
  const modeArg = [
    [], [], ['exaggerate'], ['attenuation'], ['lift'], ['stretch'], ['flatten'], ['gate', 'smooth'],
    ['gate', 'mirror'], ['limit', 'threshold'], ['trough', 'separation'], ['gate', 'threshold', 'smooth'],
    ['gate', 'rise', 'trigtime'], [], ['gate', 'threshold'], ['separation']
  ];
  // Window size and duration in milliseconds for the page's input type: envelope file, breakpoint text or sound.
  const timing = (kind, ctx) => {
    if (kind === 'reshape') {
      const evl = ctx.module('envelInput').get('/in.evl');
      return {window: evl.milliseconds, duration: evl.duration * 1000};
    }
    const duration = kind === 'replot' ? tableDuration(ctx, 'shape') : ctx.d;
    return {window: ctx.state.window, duration: duration * 1000};
  };
  // One definition for WARP, RESHAPE and REPLOT: the same transformations on a sound, a binary envelope and a
  // breakpoint text.
  function definition(kind) {
    const audio = kind === 'warp', binary = kind === 'reshape', text = kind === 'replot';
    return {
      input: audio ? 'one' : 'none',
      intro: {
        warp: 'Extract, transform and reapply the amplitude contour of a sound. Mode 16 counts envelope peaks.',
        reshape: 'Load a native binary envelope and transform its contour. Mode 16 reports CDP’s peak count.',
        replot: 'Transform editable gain breakpoints into another text envelope. Mode 16 reports CDP’s peak count.'
      }[kind],
      modes: labels.map(label => ({label})),
      timeline: audio ? sourceClock : tableClock,
      params: [
        ...(text ? [table('shape', 'input breakpoint file', false)] : []),
        ...(!binary ? [window(text ? Infinity : undefined, {
          rangeText: text ? '5 ms to last breakpoint time' : '5 ms to source duration',
          init: d => Math.min(20, d * 1000)
        })] : []),
        ...controls,
        ...(text ? [reduce()] : [])
      ],
      modules: [
        ...(binary ? [{
          ...input('binary envelope'), preview: true,
          // A loaded envelope sets the length of the timeline.
          onEnvelope(info, ctx) {
            ctx.curves.transfer(false, info.duration);
            ctx.curves.sync();
          }
        }] : []),
        {use: 'textFile', key: 'ramp', file: '/ramp.txt', modes: [13],
          label: 'Trigger envelope (rampfile, time in seconds and gain 0–1)',
          init: '0 0\n0.015 1\n0.08 0.15\n0.12 0\n'},
        output(kind, mode => binary && mode !== 16, text ? labels.slice(0, 15).map((_, i) => i + 1) : undefined, mode => mode === 16),
        {use: 'envelPeakCount', kind}
      ],
      argv: mode => [...(text ? ['shape'] : []), '@out', ...(mode === 13 ? ['@module:ramp'] : []),
        ...(!binary ? ['window'] : []), ...modeArg[mode - 1], ...(text ? ['reduce'] : [])],
      textResult: mode => !audio || mode === 16,
      outputPath: audio ? waveOut : binary ? envOut : textOut,
      outPattern: audio ? undefined : binary ? envPattern : textPattern,
      workerCode: ENVEL_PEAK_COUNT.worker.toString(),
      check(s, c) {
        const {window, duration} = timing(kind, c);
        if (window > duration) return 'The envelope window must fit within the input duration.';
        if (c.mode === 13 && (s.trigtime < window || s.trigtime > duration)) return 'Trigger time must be between one envelope window and the input duration.';
        return '';
      },
      notes: [ENVEL_PEAK_COUNT.note(kind)]
    };
  }
  return definition;
})();
