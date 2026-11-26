// EXTEND SCRAMBLE · definition for cdp-lib
// CDP: extend scramble 1 infile outfile minseglen maxseglen outdur [-wsplen] [-sseed] [-b] [-e]
//      extend scramble 2 infile outfile seglen scatter outdur [-wsplen] [-sseed] [-b] [-e]
CDP.process({
  key: 'scramble', program: 'extend', argv0: 'scramble', title: 'SCRAMBLE', processId: 'cdp.extend.scramble',
  paths: {cdp: 'Time domain › EXTEND › SCRAMBLE', soundshaper: 'Soundfile › RE-ORDER › SCRAMBLE', command: 'extend scramble'},
  manual: 'scramble', engine: ['extend'], output: '-f',
  intro: 'Random chunks may revisit overlapping source regions. Partition and shuffle first divides the source, then reorders the pieces.',
  modes: [{label: 'Random chunks'}, {label: 'Partition and shuffle'}],
  params: [
    {id: 'min', native: 'minseglen', type: 'number', desc: 'Shortest chunk', unit: 's', range: [.031, d => d - .015], rangeText: '0.031 s to source − 0.015 s', init: d => Math.max(.031, Math.min(.1, d * .1)), modes: [1]},
    {id: 'max', native: 'maxseglen', type: 'number', desc: 'Longest chunk', unit: 's', range: [.031, d => d - .015], rangeText: '0.031 s to source − 0.015 s', init: d => Math.max(.031, d * .25), modes: [1]},
    {id: 'segment', native: 'seglen', type: 'number', desc: 'Mean chunk', unit: 's', range: [.06, d => d / 2 - .015], rangeText: '0.06 s to half the source − 0.015 s', init: d => Math.max(.06, d * .25), modes: [2]},
    {id: 'scatter', native: 'scatter', type: 'number', desc: 'Partition scatter', range: [0, 32767], init: .5, modes: [2]},
    {id: 'length', native: 'outdur', type: 'number', desc: 'Target output', unit: 's', range: [.031, 32767], init: d => 2 * d, common: 'duration'},
    {id: 'splice', native: 'splen', flag: '-w', type: 'number', desc: 'Splice', unit: 'ms', range: [1, 5000], init: 15, common: 'splice'},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], note: '0 = fresh draw', init: 0, common: 'seed'},
    {id: 'begin', flag: '-b', type: 'switch', desc: 'Retain source beginning'},
    {id: 'endAt', flag: '-e', type: 'switch', desc: 'Retain source ending'}
  ],
  argv: m => [...(m === 1 ? ['min', 'max'] : ['segment', 'scatter']), 'length', 'splice', 'seed', 'begin', 'endAt'],
  check: (s, c) => {
    const d = c.source.d, r = c.source.rate, ch = c.source.channels;
    if (c.mode === 1) return s.min > s.max ? 'Minimum chunk length exceeds the maximum.' : s.min < s.splice * .002 ? 'The shortest chunk must cover two splices.' : s.length < s.max ? 'Target duration must cover the longest chunk.' : '';
    return s.scatter > Math.floor(Math.round(d * r) * ch / Math.round(s.segment * r * ch)) ? 'Scatter exceeds the number of whole chunks in the source.' : '';
  }
});
