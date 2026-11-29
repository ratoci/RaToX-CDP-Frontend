// Render scenarios for SFEDIT CUTMANY (tests/render.js). Each segment is a numbered output, compared with a direct run.
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'two segments, seconds', argv: ['cutmany', '1', '/in.wav', '-f/out', '/cuts.txt', '15'], tables: {'/cuts.txt': '0.1 0.4\n0.8 1.3\n'}, fileCount: 2},
    {name: 'three segments, sample count, stereo', wav: 'stereo.wav', mode: 2, preset: {regionText: '0.1 0.2\n0.5 0.9\n1.5 2'}, parameters: {splice: 5},
      tables: {'/cuts.txt': '8820 17640\n44100 79380\n132300 176400\n'}, fileCount: 3},
    {name: 'pasted file in grouped samples', mode: 3, paste: {path: '/cuts.txt', text: '4410 8820\n22050 44100\n'}, tables: {'/cuts.txt': '4410 8820\n22050 44100\n'}, fileCount: 2},
    {name: 'overlapping regions', preset: {regionText: '0.1 0.5\n0.4 0.9'}, problem: 'Region 2 must start after region 1 ends (times in increasing order, no overlaps).'},
    {name: 'no regions', preset: {regionText: ''}, problem: /Drag on the waveform/}
  ]
};
