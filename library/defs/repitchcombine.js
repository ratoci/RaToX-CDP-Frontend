// REPITCH COMBINE · definition for cdp-lib (page builder: defs/repitch-combine.js). Binary output.
(() => {
  const R = REPITCH;
  R.combine('repitchcombine', 'combine', {
    intro: 'Combine two sets of pitch data into binary data. Mode 1: the transposition that turns input 1 into input 2. Mode 2: input 1 transposed by input 2. Mode 3: the sum of two transpositions. Input 2 may be a file or drawn.',
    result: {outputPath: mode => mode === 2 ? '/out.frq' : '/out.trn', outPattern: '^out\\.(frq|trn)$',
      modules: [{use: 'pitchResult', key: 'textResult', name: mode => ['', 'combine-transposition', 'combine-pitch', 'combine-transposition'][mode]}]}
  });
})();
