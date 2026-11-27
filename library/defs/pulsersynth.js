window.definePulserSynth = function (rtx = false) {
  const {number, integer, curve, pitch, duration, option, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  const limits = {rise: [.002, .2, .01], sus: [0, .2, .02], decay: [.02, 2, .08]};
  const bounds = Object.entries(limits).flatMap(([id, [lo, hi, init]]) => ['min', 'max'].map(end =>
    number(end + id, (end === 'min' ? 'Minimum ' : 'Maximum ') + (id === 'sus' ? 'sustain' : id), [lo, hi], init, 's')));
  process(rtx ? 'RTXPulserSynth' : 'PulserSynth', 'pulser', 'synth', {
    manual: 'pulsersynth', title: rtx ? 'RTX PULSER SYNTH' : 'PULSER SYNTH', legacyName: 'PulserSynth',
    paths: {cdp: 'Time domain › SYNTH › PULSER SYNTH', soundshaper: 'not yet verified', command: 'pulser synth'},
    intro: rtx ? 'RTX workaround for PULSERSYNTH-001. Fixed spectra render as two identical rows in CDP mode 2.' :
      'Generate a stream of wave packets from fixed, time-varying or randomly selected spectra.',
    ...(rtx ? {transformCommand: (cmd, ctx) => PULSERSYNTH_FAULTS.transform(cmd, ctx)} : {}),
    firstMode: rtx ? 1 : 2,
    modes: [rtx ? 'Fixed spectrum' : 'Fixed spectrum (browser engine fault)', 'Time-varying spectra', 'Random spectra'].map(label => ({label})),
    timeline: duration([.02, 32767]),
    modules: [
      text('fixed', 'partials-data', 'Packet partials', 'partial 1–64 and signed level −1 to 1 per pair', '1 1\n2 .4\n', {modes: [1]}),
      text('spectra', 'partials-data', 'Packet spectra', 'ascending times from 0 s, then partial 1–64 and signed level −1 to 1 pairs',
        '0 1 1 2 .4\n1 1 1 3 .3\n', {modes: [2, 3]})
    ],
    params: [
      pitch('pitch', 'Packet pitch', [24, 96], 60, 'MIDI'), ...bounds,
      curve('speed', 'Packet interval', [.05, 1], .15, 's', {group: 'Timing'}),
      curve('scatter', 'Onset scatter', [0, 1], 0, '', {group: 'Timing'}),
      curve('riseExp', 'Rise exponent', [.25, 4], 1, '', option('-e', {group: 'Shape'})),
      curve('decayExp', 'Decay exponent', [.25, 4], 1, '', option('-E', {group: 'Shape'})),
      curve('pitchScatter', 'Pitch scatter', [0, 1], 0, 'semitones', option('-p', {group: 'Pitch'})),
      curve('ampScatter', 'Amplitude scatter', [0, 1], 0, '', option('-a')),
      curve('octave', 'Octave reinforcement', [0, 24], 0, '', option('-o', {group: 'Pitch'})),
      curve('bend', 'Upward bend', [0, 24], 0, 'semitones', option('-b', {group: 'Pitch'})),
      integer('seed', 'Random seed', [0, 32767], 1, '', option('-s', {common: 'seed'})),
      {...SYNTH_SETTINGS.rateField('srate', SYNTH_SETTINGS.rates.slice(0, 6)), flag: '-S'},
      curve('partialCount', 'Partial count', [0, 64], 0, '', option('-c', {note: '0 = all in fixed mode, breakpoint values 1–64'}))
    ],
    argv: [tableArg('fixed'), tableArg('spectra'), '@duration', 'pitch', ...bounds.map(p => p.id), 'speed', 'scatter',
      'riseExp', 'decayExp', 'pitchScatter', 'ampScatter', 'octave', 'bend', 'seed', 'sr', 'partialCount'],
    rollLookupRate: ({state}) => state.sr,
    check(_s, ctx) {
      if (ctx.duration < .02) return 'Enter at least 0.02 seconds of output.';
      if (ctx.mode === 1) return PULSERSYNTH_FAULTS.fixedProblem(ctx);
      if (!rowsIn(ctx, 'spectra').length) return 'Enter at least one spectrum row.';
      return '';
    },
    curveCheck({values, ctx}) {
      const lane = ctx.curves.snapshot().parameters.partialCount;
      const required = lane.curve && lane.points.length;
      if (values('partialCount').some(v => v < 1 && (required || v > 0))) return 'Use zero for a fixed count of all partials, or values from 1 to 64.';
      return '';
    },
    errorHint: (_s, ctx, error) => rtx ? '' : PULSERSYNTH_FAULTS.errorHint(ctx.mode, error),
    notes: [{id: 'PULSERSYNTH-001', text: rtx ?
      'This RTX page sends two identical spectra to mode 2 when Fixed spectrum is selected. The score and preset keep the original fixed partial list.' :
      'The bundled WebAssembly engine can trap in mode 1. Use <a href="RTXPulserSynth.html">RTX Pulser Synth</a> to render a fixed spectrum in the browser.'}]
  });
};
