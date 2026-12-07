(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focusfreeze', 'focus', 'freeze', {
    ...S.result('FocusFreeze analysis'),
    intro: "Freeze amplitudes, frequencies or both over marked time ranges.",
    params: [],
    argv: ['@module:datafile'],
    modules: [...S.result('Rendered analysis').modules,
      S.textFile('datafile', 'Freeze points (datafile, increasing seconds, a freezes after, b freezes before)', "0\na0.10\n0.30\n", (text, ctx) => {
        const points = text.split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean);
        if (!points.every(row => /^(?:[ab])?\d*(?:\.\d+)?$/.test(row) && /\d/.test(row)))
          return 'Each line needs a non-negative time, optionally prefixed directly with a or b.';
        const times = points.map(row => Number(row.replace(/^[ab]/, '').trim()));
        return times.length < 2 || times.some((t, i) => t > ctx.d || (i && t <= times[i - 1]))
          ? 'Enter at least two strictly increasing times within the analysis.' : '';
      })], dataPanel: true,
    notes: [{id: 'FOCUS-004', text: 'The parser needs a or b immediately attached to its time, as in a0.10 or b0.30.'}],
    modes: S.modes('Amplitudes', 'Frequencies', 'Amplitudes and frequencies')
  });
})();
