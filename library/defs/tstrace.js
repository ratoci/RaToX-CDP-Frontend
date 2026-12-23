(function () {
  const {number, curve, span, option, toggle, tableArg, series, text, requireSeries, numberData, process} = SYNTH_FIELDS;
  const useCurve = s => s.automateStretch, useFixed = s => !s.automateStretch;
  process('TsTrace', 'ts', 'trace', {
    title: 'TS TRACE',
    paths: {cdp: 'Time domain › SYNTH › TS TRACE', command: 'ts trace'},
    intro: 'Map a numeric time series to the pitch of a sine tone or a harmonic spectrum. Output is fixed at 44.1 kHz.',
    modules: [series, text('harmonics', 'harmdata', 'Harmonic spectrum', '0 for sine, or partial number and amplitude pairs', '0',
      {inline: value => value.trim() === '0' ? '0' : null})],
    timeline: span(2),
    params: [
      {id: 'automateStretch', type: 'switch', regroup: true, label: 'Time stretch control (tstr, off = fixed ratio, on = breakpoint octaves)'},
      number('stretch', 'Time stretch ratio', [1, 10000], 1000, 'ratio', {native: 'tstr', activeWhen: useFixed}),
      curve('stretchCurve', 'Time stretch curve', [1, Math.log2(10000)], 9, 'octaves', {
        native: 'tstr', activeWhen: useCurve, alwaysFile: true, note: '1–13.2877 octaves for ratios up to 10000'
      }),
      number('frq', 'Mean frequency', [16, 11025], 440, 'Hz'),
      number('hrange', 'Pitch half-range', [0, 48], 12, 'semitones'),
      number('maxdur', 'Maximum duration', [0, 600], 0, 's', option('-d', {common: 'duration', note: '0 = unlimited, otherwise at least 1 s'})),
      toggle('cubic', '-c', 'Cubic spline interpolation'), toggle('force', '-f', 'Loop to maximum duration')
    ],
    argv: [tableArg('series'), '@out', tableArg('harmonics'), 'stretch', 'stretchCurve', 'frq', 'hrange', 'maxdur', 'cubic', 'force'],
    check(state, ctx) {
      const issue = requireSeries(ctx);
      if (issue) return issue;
      const partials = numberData(ctx, 'harmonics');
      if (!(partials.length === 1 && partials[0] === 0) && (!partials.length || partials.length % 2 ||
          partials.some((v, i) => !Number.isFinite(v) || (i % 2 === 0 && v < 1)))) return 'Enter 0 for sine or partial and amplitude pairs.';
      if (state.maxdur > 0 && state.maxdur < 1) return 'Maximum duration must be at least 1 s or 0 for unlimited.';
      if (state.force && !state.maxdur) return 'Looping requires a maximum duration of at least 1 s.';
      return '';
    },
    // Converts a preset of the earlier page.
    convertLegacy(p, {fields}) {
      const f = fields.tstr;
      const automate = f?.kind !== 'Fixed';
      p.parameters.automateStretch = automate;
      if (automate) {
        p.parameters.stretch = 1000;
        Object.assign(p.automation.parameters.stretchCurve, {curve: true, value: 9, points: f.points,
          axis: null});
      }
      return p;
    },
    notes: [{id: 'TSTRACE-001', text: 'The native fixed value is a time-stretch ratio. The breakpoint reader interprets the values as exponents of 2, so the editor uses octaves for a breakpoint file.'}]
  });
})();
