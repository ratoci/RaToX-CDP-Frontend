(() => {
  const S = SPECTRAL;
  const result = S.result('Analysis with transferred envelope');
  S.process('FORMANTS', 'specenv', 'specenv', 'specenv', {
    ...result,
    intro: 'Apply the envelope of the second analysis to the first, with optional mixing of either source.',
    params: [
      S.integer('windowsize', 'Spectral window', [1, S.bins], (d, r, c, a) => Math.min(60, S.bins(d, r, c, a)), '',
        {rangeText: '1 to the number of analysis channels, or 1 to 4 octaves with -p'}),
      S.number('bal', 'Mix with original analysis', [-1, 1], 0, '', {flag: '-b',
        rangeText: 'greater than −1 to less than +1', note: 'negative mixes in source 2, positive mixes in source 1'}),
      S.toggle('octaves', '-p', 'Count window size in octaves'),
      S.toggle('impose', '-i', 'Impose the second envelope'),
      S.toggle('keepLoudness', '-k', 'Keep the second source loudness contour')
    ],
    argv: ['windowsize', 'bal', 'octaves', 'impose', 'keepLoudness'],
    check(state, ctx) {
      const [first, second] = ctx.module('labelledSources').list();
      if (first.frames > second.frames) return 'CDP: “First file is longer than 2nd: cannot proceed.”';
      if (state.octaves && state.windowsize > 4) return 'CDP: “For octave-wise spectral envelope, max octaves-per-window is 4.”';
      if (state.bal === 1) return 'CDP: “Input file1 is not affected, if balance is set at 1.”';
      if (state.bal === -1) return 'CDP: “Input file1 is merely replace by file2, if balance is set at -1.”';
      return '';
    },
    modules: [...result.modules, FORMANTS.roles('Carrier (inanalfil1)', 'Envelope source (inanalfil2)')],
    notes: [{id: 'FORMANTS-005', text: 'Positive balance mixes in file 1. Negative balance mixes in file 2. CDP rejects the endpoints and limits octave windows to four.'}]
  });
})();
