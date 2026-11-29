// Render scenarios for SFEDIT SYLLABLES (tests/render.js). Each syllable is a numbered output, compared with a direct run.
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'three syllables, seconds', preset: {list: '0.1 0.5 0.9 1.3'}, argv: ['syllables', '1', '/in.wav', '-f/out', '/cuts.txt', '5', '10'], tables: {'/cuts.txt': '0.1\n0.5\n0.9\n1.3\n'}, fileCount: 3},
    {name: 'sample count, pairs', mode: 2, preset: {list: '0.1 0.5 0.9 1.3 1.7'}, parameters: {pairs: true}},
    {name: 'one time only', preset: {list: '0.5'}, problem: /at least two/i}
  ]
};
