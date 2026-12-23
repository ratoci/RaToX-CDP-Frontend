(function () {
  const {number, integer, curve, pitch, duration, option, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  const limits = {rise: [.002, .2, .01], sus: [0, .2, .02], decay: [.02, 2, .08]};
  const bounds = Object.entries(limits).flatMap(([id, [lo, hi, init]]) => ['min', 'max'].map(end =>
    number(end + id, (end === 'min' ? 'Minimum ' : 'Maximum ') + (id === 'sus' ? 'sustain' : id), [lo, hi], init, 's')));
  process('PulserSynth', 'pulser', 'synth', {
    title: 'PULSER SYNTH',
    paths: {cdp: 'Time domain › SYNTH › PULSER SYNTH', command: 'pulser synth'},
    intro: 'Generate a stream of wave packets from fixed, time-varying or randomly selected spectra.',
    transformCommand: (cmd, ctx) => PULSERSYNTH_FAULTS.transform(cmd, ctx),
    firstMode: 2,
    modes: ['Fixed spectrum', 'Time-varying spectra', 'Random spectra'].map(label => ({label})),
    timeline: duration([.02, 32767]),
    modules: [
      text('fixed', 'partials-data', 'Packet partials', 'partial 1–64 and signed level −1 to 1 per pair', '1 1\n2 .4\n', {modes: [1]}),
      text('spectra', 'partials-data', 'Packet spectra', 'ascending times from 0 s, then partial 1–64 and signed level −1 to 1 pairs',
        '0 1 1 2 .4\n1 1 1 3 .3\n', {modes: [2, 3]}),
      {use: 'pulserFixedSpectrum'}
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
    rollRate: ({state}) => state.sr,
    check(_s, ctx) {
      if (ctx.duration < .02) return 'Enter at least 0.02 seconds of output.';
      if (ctx.mode === 1) return PULSERSYNTH_FAULTS.fixedProblem(ctx);
      if (!rowsIn(ctx, 'spectra').length) return 'Enter at least one spectrum row.';
      return '';
    },
    // 0 means all partials, but CDP accepts 0 only as a fixed value.
    curveCheck({values, ctx}) {
      const lane = ctx.curves.snapshot().parameters.partialCount;
      const required = lane.curve && lane.points.length;
      if (values('partialCount').some(v => v < 1 && (required || v > 0))) return 'Use zero for a fixed count of all partials, or values from 1 to 64.';
      return '';
    },
    errorHint: (_s, ctx, error) => PULSERSYNTH_FAULTS.errorHint(ctx, error),
    notes: [
      {id: 'PULSERSYNTH-001', text: 'The bundled WebAssembly engine can trap in mode 1. The fixed-spectrum option sends two identical rows to CDP mode 2. The editor and preset keep the fixed partial list. The option is enabled by default.'},
      {id: 'PULSERSYNTH-002', text: 'CDP interpolates the pitch table with a cubic spline. The Monophonic roll writes smooth steps so the spline holds each note.'},
      {id: 'PULSERSYNTH-003', text: 'CDP generates packets on a 44100 Hz clock and writes the selected sample rate in the WAV header. Select 44100 Hz for the intended playback pitch and timing.'}
    ]
  });
})();
