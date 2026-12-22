// GENERATORS LOGISTIC · CDP8 dev/science/logistic.c (a plain C program; CDP8 does not build it)
// CDP: logistic outname R timestep timerand taillen limit datacount seed pmin pmax [-c]
// R and timestep are a number or a text file holding two numbers (bottom and top of a range).
// Writes datacount text files outname1.txt, outname2.txt … of time / MIDI-pitch pairs.
// Engine: logistic.wasm, compiled for this page from the CDP8 source (see tools/build-engines.md).
(function () {
  const {fmt} = CDP.util;
  CDP.process({
    key: 'logistic', program: 'logistic', argv0: null, title: 'LOGISTIC', processId: 'cdp.logistic.logistic',
    manual: 'logistic', manualLabel: 'CDP usage text', engine: ['logistic'], input: 'none', dataPanel: true,
    paths: {cdp: 'Outside the CDP manuals › GENERATORS › LOGISTIC', soundshaper: 'not in Soundshaper', command: 'logistic'},
    intro: 'Iterate the logistic equation x → R·x·(1 − x) from a random start and write the values as MIDI pitches at regular times, one text file per pass. Below R ≈ 3.57 the values settle into a cycle of 1, 2, 4 … values and the file ends a tail length after the cycle begins; above it the values are chaotic and the file runs to the limit.',
    outputPath: () => '/out', outPattern: '^out\\d+\\.txt$', textResult: true,
    params: [
      {id: 'rMode', type: 'choice', label: 'Logistic constant form (R: one value or a range file)', options: ['One value', 'Range (file with bottom and top)'], args: ['', ''], init: 0},
      {id: 'r', native: 'R', type: 'number', desc: 'Logistic constant', range: [.0001, 4], rangeText: 'above 0 to 4', init: 3.2, activeWhen: s => s.rMode === 0},
      {id: 'rlo', native: 'R file, first value', type: 'number', desc: 'Bottom of R range', range: [0, 4], init: 2.8, activeWhen: s => s.rMode === 1},
      {id: 'rhi', native: 'R file, second value', type: 'number', desc: 'Top of R range', range: [0, 4], init: 3.5, activeWhen: s => s.rMode === 1},
      {id: 'tMode', type: 'choice', label: 'Time step form (timestep: one value or a range file)', options: ['One value', 'Range (file with bottom and top)'], args: ['', ''], init: 0},
      {id: 'step', native: 'timestep', type: 'number', desc: 'Time step', unit: 's', range: [.020001, 1], rangeText: 'above 0.02 to 1 s', init: .1, activeWhen: s => s.tMode === 0},
      {id: 'steplo', native: 'timestep file, first value', type: 'number', desc: 'Shortest time step', unit: 's', range: [.02, 1], init: .05, activeWhen: s => s.tMode === 1},
      {id: 'stephi', native: 'timestep file, second value', type: 'number', desc: 'Longest time step', unit: 's', range: [.02, 1], init: .2, activeWhen: s => s.tMode === 1},
      {id: 'timerand', native: 'timerand', type: 'number', desc: 'Time randomisation', range: [0, .999999], rangeText: '0 to below 1, fraction of the step', init: 0},
      {id: 'taillen', native: 'taillen', type: 'number', desc: 'Tail after the cycle begins', unit: 's', range: [0, 60], init: 2},
      {id: 'limit', native: 'limit', type: 'number', desc: 'Maximum duration (chaotic or non-cyclic data)', unit: 's', range: [.001, 32767], rangeText: 'above 0 s', init: 10},
      {id: 'count', native: 'datacount', type: 'integer', desc: 'Number of output files', range: [1, 1000], init: 4},
      {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [1, 32767], rangeText: '1 or more', init: 1, common: 'seed'},
      {id: 'pmin', native: 'pmin', type: 'number', desc: 'Lowest MIDI pitch', unit: 'MIDI', range: [0, 127], init: 48},
      {id: 'pmax', native: 'pmax', type: 'number', desc: 'Highest MIDI pitch', unit: 'MIDI', range: [0, 127], init: 72},
      {id: 'cont', flag: '-c', type: 'switch', desc: 'Warn and continue on unexpected non-cyclic data'}
    ],
    // R and timestep: the number itself, or the range file written below.
    argv: ['r', 'step', 'timerand', 'taillen', 'limit', 'count', 'seed', 'pmin', 'pmax', 'cont'],
    transformCommand(cmd, ctx) {
      // In range form the r and step fields are inactive, so the file names go in at argument 1 (R) and 2 (timestep).
      const s = ctx.state, n = CDP.util.cdpNumber;
      if (s.rMode === 1) { cmd.tables['/r.txt'] = n(s.rlo) + ' ' + n(s.rhi) + '\n'; cmd.argv.splice(1, 0, '/r.txt'); }
      if (s.tMode === 1) { cmd.tables['/timestep.txt'] = n(s.steplo) + ' ' + n(s.stephi) + '\n'; cmd.argv.splice(2, 0, '/timestep.txt'); }
      return cmd;
    },
    modules: [{use: 'textResult', label: 'Time and MIDI-pitch files written by CDP', name: 'out1.txt', set: true,
      summary: (_t, files) => 'Rendered · ' + files.length + ' file' + (files.length === 1 ? '' : 's')}],
    check(s) {
      const lo = s.tMode ? Math.min(s.steplo, s.stephi) : s.step;
      if (Math.abs(s.pmax - s.pmin) < 1) return 'The MIDI pitch range must be at least one semitone.';
      if (s.taillen / lo > 32767) return 'This tail length and time step give too many values to store (CDP limit 32767).';
      if (s.limit / lo > 32767) return 'This limit and time step give too many values to store (CDP limit 32767).';
      return '';
    },
    readout(s) {
      if (s.rMode === 0) return 'R ' + fmt(s.r, 5) + (s.r > 3.571 ? ' · chaotic range: each file runs to the limit (' + fmt(s.limit, 4) + ' s)' : ' · cyclic range: each file ends ' + fmt(s.taillen, 4) + ' s of steps after the cycle begins');
      const a = Math.min(s.rlo, s.rhi), b = Math.max(s.rlo, s.rhi), d = (b - a) / s.count;
      return 'R per file · ' + Array.from({length: Math.min(s.count, 8)}, (_, i) => fmt(a + i * d, 5)).join(' · ') + (s.count > 8 ? ' …' : '');
    },
    notes: [
      {id: 'LOGISTIC-001', text: 'Build. CDP8 has the source (dev/science/logistic.c) but no build line for it, and Release 8 does not install it. This page runs logistic.wasm, compiled from that source against the cdp-wasm 0.7.0 core. The program draws its random numbers with drand48, which the CDP library defines as rand()/RAND_MAX, so the seed works. With seed 1 the first random number of this C library is 0: the first file starts at x = 0 and holds the lowest pitch throughout. A desktop build would use a different random generator and write different values.'},
      {id: 'LOGISTIC-002', text: 'A single time step of exactly 0.02 s is rejected (“Timestep out of range (0.02 to 1)”), although the usage gives 0.02 as the minimum. A range file accepts 0.02.'},
      {id: 'LOGISTIC-003', text: 'With an R range, file n uses R = bottom + (n − 1) × (top − bottom) / datacount, so the top of the range is never used. The readout lists the values.'},
      {id: 'LOGISTIC-004', text: 'With an R range, the switch to chaotic output (a file of the full limit) happens only after a pass with R above 3.571. A range that starts above 3.571 treats the first pass as cyclic: CDP warns “Encountered non-cyclic data unexpectedly” and stops, unless -c is set.'},
      {id: 'LOGISTIC-005', text: 'Between R ≈ 3.45 and 3.571 the cycles can be longer than 32 values, which CDP does not detect: it warns and stops at the limit, unless -c is set. With -c the first warning is printed and later passes continue silently.'},
      {id: 'LOGISTIC-006', text: 'Tail length and limit are converted to a count of values with the shortest time step. With a time-step range, files with a longer step are longer in seconds. The files are named outname1.txt, outname2.txt … (the usage says myname1, myname2).'}
    ]
  });
})();
