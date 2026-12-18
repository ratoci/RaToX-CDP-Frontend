(() => {
  const S = SPECTRAL;
  S.process('SPECNU', 'speculate', 'speculate', 'speculate', {
    intro: 'Permute analysis channels in the selected frequency span. CDP resynthesises each permutation as a WAV. Narrow spans produce fewer files.',
    params: [
      S.number('minfrq', 'Lower frequency', [0, S.nyq], 100, 'Hz', {rangeText: '0 Hz to Nyquist'}),
      S.number('maxfrq', 'Upper frequency', [0, S.nyq], (...args) => Math.min(S.nyq(...args), 100 + S.width(...args) * 3), 'Hz',
        {rangeText: '0 Hz to Nyquist'}),
      S.toggle('remove', '-r', 'Components outside the span', {states: ['retain', 'remove']})
    ],
    argv: ['minfrq', 'maxfrq', 'remove'], outputPath: () => '/out.wav', outPattern: '^out[0-9]+\\.wav$',
    modules: [{use: 'numberedWavs', label: 'Permutation'}],
    check(s, ctx) {
      if (s.maxfrq <= s.minfrq) return 'Min frq must be less than the max frq.';
      const w = S.width(ctx.d, ctx.rate, ctx.source?.channels, ctx.source);
      if (Math.round(s.maxfrq / w) - Math.round(s.minfrq / w) < 3)
        return 'Min and max frqs must be separated by at least three analysis channels.';
      return '';
    },
    notes: [{id: 'SPECNU-003', text: 'standnew/speculation.c accepts 0 Hz to Nyquist and requires three rounded channels between the limits. It writes numbered WAVs.'}]
  });
})();
