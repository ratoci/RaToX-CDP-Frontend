(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'suppresspartials', 'suppress', 'partials', {
    ...S.result('SuppressPartials analysis'),
    intro: "Remove strong partials within a frequency band and during specified time spans.",
    params: [
      S.number('lofrq', 'Lowest frequency', [0, S.nyq], 0, 'Hz', {rangeText: '0 Hz to Nyquist'}),
      S.number('hifrq', 'Highest frequency', [0, S.nyq], S.nyq, 'Hz', {rangeText: '0 Hz to Nyquist'}),
      S.integer('chancnt', 'Partials to remove', [1, S.bins], 1, 'channels', {rangeText: '1 to the analysis channel count'})],
    argv: ['@module:timeslots', 'lofrq', 'hifrq', 'chancnt'],
    modules: [...S.result('').modules.map(m => ({...m, label: () => 'Rendered analysis'})),
      S.textFile('timeslots', 'Suppression spans (timeslots, start/end pairs in seconds)', "0.1 0.3\n", (text, ctx) => {
        const tokens = text.split(/\r?\n/).flatMap(line => line.split(';')[0].trim().split(/\s+/).filter(Boolean));
        const values = tokens.map(Number);
        return !values.length || values.length % 2 || values.some((v, i) => !Number.isFinite(v) || v < 0 || v > ctx.d ||
          (i && (i % 2 ? v <= values[i - 1] : v < values[i - 1]))) ? 'Enter ordered start/end pairs within the source.' : '';
      })], dataPanel: true, check: s => s.hifrq <= s.lofrq ? 'Highest frequency must exceed lowest frequency.' : ''
  });
})();
