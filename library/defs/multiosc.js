(function () {
  const {number, curve, pitch, duration, process} = SYNTH_FIELDS;
  const oscillators = [2, 3, 4];
  const drivers = oscillators.flatMap(n => {
    const modes = oscillators.filter(count => count >= n).map(count => count - 1);
    return [
      pitch('frq' + n, 'Oscillator ' + n + ' frequency', [.001, 10000], n * 2, 'Hz', {modes, group: 'Oscillator ' + n}),
      curve('amp' + n, 'Oscillator ' + n + ' depth', [0, 1], .35, 'linear', {modes, group: 'Oscillator ' + n})
    ];
  });
  process('Multiosc', 'multiosc', 'multiosc', {
    intro: 'Generate a tone using two, three or four nested oscillators. Each driver has its own frequency and depth.',
    modes: oscillators.map(n => ({label: n + ' oscillators'})),
    timeline: duration(),
    params: [pitch('frq1', 'Main oscillator frequency', [.001, 10000], 220, 'Hz'), ...drivers,
      SYNTH_SETTINGS.rateField('srate'), number('dovesplice', 'Splice length', [1, 50], 5, 'ms', {common: 'splice'})],
    argv: ['@duration', 'frq1', ...drivers.map(p => p.id), 'sr', 'dovesplice'],
    rollLookupRate: ({state}) => state.sr,
    check(state, {duration}) {
      const frames = Math.round(duration * state.sr);
      if (frames > 0x7fffffff) return 'CDP fault MULTIOSC-001: the output exceeds the native sample count.';
      if (frames <= 2 * Math.round(state.dovesplice * state.sr / 1000)) return 'Duration must exceed two splices.';
      return '';
    },
    notes: [{id: 'MULTIOSC-001', text: 'The bundled engine checks its two-splice duration limit, but the actual fade code is disabled. The editor also checks the signed sample-count limit.'}]
  });
})();
