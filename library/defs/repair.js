(() => {
  const {define, integer, wavSet} = HOUSEKEEP;
  define('repair', {
    program: 'repair', input: 'bank', mono: true,
    intro: 'Join groups of mono WAVs into numbered multichannel results. Enter all files for output channel 1 in result order, then all files for channel 2, and so on.',
    params: [integer('channels', 'channels', 'Output channel count', [2, 16], 2, {common: 'channels'})],
    argv: ['channels'],
    modules: [{use: 'housekeepBankList', help: 'Use matching sample rates. The sources for the same output file must have equal frame counts.',
      // Shows for each input file which channel of which output it becomes.
      role: (i, ctx) => {
        const count = ctx.bank.length / ctx.state.channels;
        if (Number.isInteger(count) && count > 0) return 'channel ' + (Math.floor(i / count) + 1) + ' → output ' + (i % count + 1);
        return '';
      }}, ...wavSet('Audition assembled file')],
    outPattern: '^out_[0-9]+\\.wav$',
    check: (s, {bank}) => {
      const count = bank.length / s.channels;
      if (!Number.isInteger(count) || count < 1) return 'Load a positive multiple of ' + s.channels + ' mono WAVs.';
      for (let i = 0; i < bank.length; i++) {
        const first = bank[i % count], file = bank[i];
        if (Math.round(file.d * file.rate) !== Math.round(first.d * first.rate)) {
          return 'Match the number of frames in ' + first.name + ' and ' + file.name + ' for output ' + (i % count + 1) + '.';
        }
      }
      return '';
    },
    readout: (s, {bank}) => bank.length / s.channels + ' output files · ' + s.channels + ' channels per file'
  });
})();
