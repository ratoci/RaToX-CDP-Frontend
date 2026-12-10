// REPITCH COMBINEB · definition for cdp-lib (page builder: defs/repitch-combine.js). Breakpoint (text) output.
(() => {
  const R = REPITCH;
  R.combine('repitchcombineb', 'combineb', {
    intro: 'Combine two sets of pitch data into a breakpoint text file: time and Hz (mode 2) or time and transposition ratio (modes 1 and 3). Mode 1: the transposition that turns input 1 into input 2. Mode 2: input 1 transposed by input 2. Mode 3: the sum of two transpositions. Input 2 may be a file or drawn.',
    params: [{id: 'dred', native: 'I', flag: '-d', type: 'number', desc: 'Acceptable pitch error in the data reduction', unit: 'semitones',
      range: [.00002, 12], rangeText: '0.00002–12 semitones, CDP default 0.25 (an eighth-tone)', init: .25}],
    argv: ['dred'],
    result: {outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
      modules: [{use: 'pitchResult', key: 'textResult', textModes: [1, 2, 3], textLabel: 'Breakpoint file written by CDP', name: mode => ['', 'combineb-transposition', 'combineb-pitch', 'combineb-transposition'][mode]}]},
    notes: [{id: 'REPITCH-011', text: 'Documentation. The usage text gives the range of -d as “> 1.0”; CDP accepts 0.00002 to 12 semitones (tklib1.c, PW_MIN_DRED–PW_MAX_DRED) and the default is 0.25, an eighth-tone.'}]
  });
})();
