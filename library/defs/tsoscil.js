(function () {
  const {number, curve, span, option, toggle, tableArg, series, requireSeries, process} = SYNTH_FIELDS;
  process('TsOscil', 'ts', 'oscil', {
    title: 'TS OSCIL',
    paths: {cdp: 'Time domain › SYNTH › TS OSCIL', soundshaper: 'not yet verified', command: 'ts oscil'},
    intro: 'Treat a numeric time series as a waveform. Stretch each data interval toward audio rates and choose linear or cubic interpolation.',
    modules: [series], timeline: span(2),
    params: [
      curve('downsample', 'Downward transposition', [0, 16], 11, 'octaves'),
      number('maxdur', 'Maximum duration', [1, 60], 2, 's', option('-d', {common: 'duration'})),
      toggle('cubic', '-c', 'Cubic spline interpolation'), toggle('force', '-f', 'Loop to maximum duration')
    ],
    argv: [tableArg('series'), '@out', 'downsample', 'maxdur', 'cubic', 'force'],
    check: (state, ctx) => requireSeries(ctx) || TSOSCIL_FAULTS.check(state, ctx),
    notes: [
      {id: 'TS-001', text: 'Time-series synthesis uses a fixed output rate of 44.1 kHz.'},
      {id: 'TSOSCIL-001', text: 'With cubic interpolation and nonzero or automated slowdown, the bundled engine can write a single silent frame. It leaves the playback pointer at the end after measuring the spline peak. The editor blocks this combination with forced looping because it can overrun the buffer. Linear interpolation renders normally.'}
    ]
  });
})();
