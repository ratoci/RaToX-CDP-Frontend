// SFEDIT RANDCHUNKS · definition for cdp-lib
// CDP: sfedit randchunks infile chunkcnt minchunk [-mmaxchunk] [-l] [-s]
// No output name: the outputs are named after the input, shortened by one letter, with 0, 1, 2 … added (in.wav → i0.wav …).
// chunkcnt 2–999, minchunk and maxchunk 0.05 (MINOUTDUR) to the duration (cdp2k/tklib1.c, RANDCHUNKS). Random (clock seed).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditrandchunks', ...SFEDIT_CMD('sfedit', 'randchunks'), title: 'SFEDIT RANDCHUNKS', processId: 'cdp.sfedit.randchunks',
    paths: S.paths('RANDCHUNKS', 'sfedit randchunks'), manual: 'sfeditrandchunks', output: '', dataPanel: true,
    intro: 'Cuts chunks of random length from random places in the source, each into its own file.',
    params: [{id: 'count', native: 'chunkcnt', type: 'integer', desc: 'Number of chunks', range: [2, 999], rangeText: '2–999', init: 4},
      {id: 'minchunk', native: 'minchunk', type: 'number', desc: 'Shortest chunk', unit: 's', range: [.05, d => d], rangeText: '0.05 s to source duration', init: .2},
      {id: 'maxchunk', native: 'maxchunk', flag: '-m', type: 'number', desc: 'Longest chunk', unit: 's', range: [0, d => d], rangeText: '0.05 s to source duration; 0 = off', init: 0, omitWhen: s => s.maxchunk === 0},
      {id: 'linear', flag: '-l', type: 'switch', desc: 'Spread the chunks evenly over the source (-l; default random)'},
      {id: 'start', flag: '-s', type: 'switch', desc: 'Every chunk starts at the beginning of the source (-s)'}],
    modules: [{use: 'numberedWavs', label: 'Chunk'}],
    outputPath: () => '', outPattern: '^i\\d+\\.wav$',
    argv: ['@out', 'count', 'minchunk', 'maxchunk', 'linear', 'start'],
    check: s => s.maxchunk > 0 && s.maxchunk < .05 ? 'maxchunk (-m) must be at least 0.05 s.' : s.maxchunk > 0 && s.maxchunk < s.minchunk ? 'maxchunk (-m) must not be shorter than minchunk.' : '',
    notes: [S.note('RANDCHUNKS-001', 'CDP takes no output name: it names the chunks after the input file, shortened by one letter (the page’s /in.wav gives i0.wav, i1.wav …). Each render differs (clock seed).')]
  });
})();
