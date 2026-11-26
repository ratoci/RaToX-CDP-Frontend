// MADRID · definition for cdp-lib
// CDP: madrid madrid 1 infile1 infile2 [...] outfile dur ochans strmcnt delfact step rand [-sseed] [-e] [-l] [-r|-R]
//      madrid madrid 2 infile1 infile2 [...] outfile seqfile dur ochans strmcnt delfact step rand [-sseed] [-e] [-l]
//      Mono sources only.
CDP.process({
  key: 'madrid', program: 'madrid', argv0: 'madrid', title: 'MADRID', processId: 'cdp.madrid.madrid',
  paths: {cdp: 'Time domain › EXTEND › MADRID', soundshaper: 'Soundfile › EXTEND/SEGMENT › MADRID', command: 'madrid madrid'},
  manual: 'madrid', engine: ['madrid'], mono: true, input: 'bank',
  intro: 'Each onset sends one source to the surviving spatial streams. Deletion controls the changing accents and locations.',
  modes: [{label: 'Source bank order'}, {label: 'Specified source sequence'}],
  timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [0, 32767], rangeText: 'first source duration to 32767 s', init: d => Math.min(32767, 2 * d)},
  params: [
    {id: 'chans', native: 'ochans', type: 'integer', desc: 'Output channels', range: [2, 16], init: 8, common: 'channels'},
    {id: 'streams', native: 'strmcnt', type: 'integer', desc: 'Spatial streams', range: [2, 64], init: 3},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Deletion seed', range: [0, 256], init: 256, common: 'seed'},
    {id: 'linear', flag: '-l', type: 'switch', desc: 'Linear speaker array', states: ['ring', 'line for 3–16 channels']},
    {id: 'empty', flag: '-e', type: 'switch', desc: 'Allow empty steps'},
    {id: 'order', type: 'choice', label: 'Source selection (default / -r / -R)', options: ['In bank order', 'Random permutation (-r)', 'Random with replacement (-R)'], args: ['', '-r', '-R'], init: 0, modes: [1]},
    {id: 'deletion', native: 'delfact', type: 'curve', desc: 'Deletion factor', range: [0, 1000], init: .5, view: [0, 2]},
    {id: 'step', native: 'step', type: 'curve', desc: 'Repetition spacing', unit: 's', range: [0, 60], init: .2, view: [0, 1],
      laneCheck: (v, c) => v.some(x => Math.floor(x * c.rate) < 1) ? 'Step must advance by at least one sample frame.' : ''},
    {id: 'rand', native: 'rand', type: 'curve', desc: 'Spacing variation', range: [0, 1], init: 0}
  ],
  groups: {musical: {'Repetition timing': ['step', 'rand'], 'Spatial deletion': ['deletion']}},
  // MADRID advances its event counter before it reads the first slot, so the file is rotated by one step:
  // the first audible event then uses the first step drawn here.
  modules: [{use: 'sourceSequence', modes: [2], file: '/sequence.txt', label: 'Source sequence (seqfile, slots 1 to source count)', init: '1 2', rotate: 1}],
  argv: m => [...(m === 2 ? ['@module:sourceSequence'] : []), '@duration', 'chans', 'streams', 'deletion', 'step', 'rand', 'seed', 'empty', 'linear', 'order'],
  check: (s, c) => c.duration < (c.bank[0]?.d ?? c.d) ? 'Duration must reach the end of the first source.' : '',
  // Presets from earlier Madrid editors kept switches as a flag string.
  importPreset(p) {
    if (p?.process !== 'cdp.madrid.madrid' || !p.parameters) return p;
    p = {...p, parameters: {empty: false, linear: false, order: 0, ...p.parameters}};
    for (const token of (p.flags || '').trim().split(/\s+/).filter(Boolean)) {
      if (token === '-l') p.parameters.linear = true; else if (token === '-e') p.parameters.empty = true;
      else if (['-r', '-R'].includes(token)) p.parameters.order = token === '-r' ? 1 : 2; else throw Error('Unknown option ' + token);
    }
    p.flags = ''; return p;
  }
});
