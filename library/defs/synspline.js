(function () {
  const {integer, curve, pitch, duration, option, toggle, process} = SYNTH_FIELDS;
  const varied = (id, flag, desc, range, unit, group) => curve(id, desc, range, 0, unit,
    option(flag, {integer: /^-[si]$/.test(flag), group, omitWhen: p => !(p.curve && p.points.length) && !p.value}));
  const extra = [
    varied('maxPoints', '-s', 'Maximum spline points', [0, 64], 'points', 'Spline morphology'),
    varied('maxInterp', '-i', 'Maximum interpolation', [0, 4096], 'wavecycles', 'Interpolation'),
    varied('drift', '-d', 'Pitch drift', [0, 12], 'semitones', 'Pitch'),
    varied('vel', '-v', 'Drift interval', [0, 1000], 'ms', 'Pitch')
  ];
  process('Synspline', 'synspline', 'synspline', {
    intro: 'Generate waves from random spline points and interpolate between wavecycles.',
    timeline: duration(), params: [
      integer('sr', 'Sample rate', [16000, 96000], 44100, 'Hz', {native: 'srate'}),
      pitch('frq', 'Frequency', [.001, 10000], 220, 'Hz'),
      curve('splinecnt', 'Spline points', [0, 64], 4, 'points', {integer: true, group: 'Spline morphology'}),
      curve('interpval', 'Interpolation', [0, 4096], 3, 'wavecycles', {integer: true, group: 'Interpolation'}),
      integer('seed', 'Random seed', [0, 64], 1, '', {common: 'seed'}),
      ...extra, toggle('normalise', '-n', 'Normalise wavecycles')
    ],
    argv: ['sr', '@duration', 'frq', 'splinecnt', 'interpval', 'seed', ...extra.map(p => p.id), 'normalise'],
    // The spline shapes the waveform. Frequency uses CDP's linear breakpoint reader.
    rollLookupRate: ({state}) => state.sr,
    check: (_s, ctx) => ctx.duration > 0 ? '' : 'Enter a positive output duration.',
    // The engine accepts at most three optional arguments (known fault).
    curveCheck({values, ctx}) {
      const lanes = ctx.curves.snapshot().parameters;
      const used = extra.filter(p => values(p.id).some(v => v !== 0) || (lanes[p.id].curve && lanes[p.id].points.length)).length + Number(ctx.state.normalise);
      if (used > 3) return 'CDP fault: the engine accepts at most three optional arguments.';
      return '';
    },
    notes: [{id: 'SYNSPLINE-001', text: 'The bundled parser accepts at most three optional arguments. Fixed zero-valued options are omitted.'}]
  });
})();
