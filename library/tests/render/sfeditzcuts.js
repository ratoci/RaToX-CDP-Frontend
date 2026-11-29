// Render scenarios for SFEDIT ZCUTS (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'two segments', argv: ['zcuts', '1', '/in.wav', '-f/out', '/cuts.txt'], tables: {'/cuts.txt': '0.1 0.4\n0.8 1.3\n'}, fileCount: 2},
    {name: 'sample count', mode: 2, preset: {regionText: '0.2 0.3\n0.6 0.7\n1 1.9'}, tables: {'/cuts.txt': '8820 13230\n26460 30870\n44100 83790\n'}, fileCount: 3},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
