// HOVER2 · definition for cdp-lib
// CDP: hover2 hover2 infile outfile frq loc frqrand locrand dur [-s] [-n]
// loc is a source position: a click on the source sets it at the timeline cursor.
CDP.process({
  key: 'hover2', program: 'hover2', argv0: 'hover2', title: 'HOVER2', processId: 'cdp.hover2.hover2',
  paths: {cdp: 'Time domain › EXTEND › HOVER2', soundshaper: 'Soundfile › EXTEND/SEGMENT › HOVER › Hover2', command: 'hover2 hover2'},
  manual: 'hover2', engine: ['hover2'], output: '-f', mono: true,
  intro: 'Click or drag on the source to set Location at the automation cursor. The shaded span shows the nominal forward read from the next downward zero crossing. CDP builds the other three quarters of the cycle from that read.',
  timeline: {native: 'dur', desc: 'Target output', unit: 's', range: [0, 100], rangeText: 'up to 100 s', init: d => Math.min(100, 2 * d), sourceLocation: 'loc'},
  params: [
    {id: 'stepped', flag: '-s', type: 'switch', desc: 'Step between source locations'},
    {id: 'normalise', flag: '-n', type: 'switch', desc: 'Normalise each wavecycle'},
    {id: 'frq', native: 'frq', type: 'curve', desc: 'Frequency', unit: 'Hz', range: [d => .5 / d, (d, r) => r / 2], rangeText: '0.5 / source duration to half the sample rate', init: (d, r) => Math.min(r / 2, Math.max(.5 / d, 40)), view: (d, r) => [Math.max(.5 / d, 1), Math.min(r / 2, 500)]},
    {id: 'loc', native: 'loc', type: 'curve', desc: 'Source location', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d / 2},
    {id: 'frqrand', native: 'frqrand', type: 'curve', desc: 'Frequency scatter', range: [0, 1], init: 0},
    {id: 'locrand', native: 'locrand', type: 'curve', desc: 'Location scatter', range: [0, 1], init: 0}
  ],
  modules: [{use: 'hoverWindow', loc: 'loc', frq: 'frq'}],
  argv: ['frq', 'loc', 'frqrand', 'locrand', '@duration', 'stepped', 'normalise'],
  check: (s, c) => c.duration > 100 ? 'HOVER2 accepts up to 100 output seconds.' : ''
});
