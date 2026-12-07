(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focushold', 'focus', 'hold', {
    ...S.result('FocusHold analysis'),
    intro: "Extend the selected analysis frames by specified durations.",
    params: [],
    argv: ['@module:datafile'],
    modules: [...S.result('Rendered analysis').modules,
      S.textFile('datafile', 'Hold points (datafile, source time and hold duration in seconds)', "0.10 0.08\n0.25 0.10\n", (text, ctx) => {
        const fields = text.split(/\r?\n/).flatMap(line => line.split(';')[0].trim().split(/\s+/).filter(Boolean));
        const values = fields.map(Number);
        return !values.length || values.length % 2 || values.some((v, i) => !Number.isFinite(v) ||
          (i % 2 ? v <= 0 : v < 0 || v >= ctx.d || (i && v <= values[i - 2])))
          ? 'Enter increasing source times paired with positive durations.' : '';
      })], dataPanel: true
  });
})();
