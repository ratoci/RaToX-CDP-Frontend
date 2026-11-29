// Render scenarios for MODIFY SCALEDPAN (tests/render.js).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'pan curve', automation: {pan: {curve: true, points: [[0, -1], [1, 1], [2, -2]]}}, tables: {'/pan.txt': '0 -1\n1 1\n2 -2\n'}},
    {name: 'pasted pan file is stretched by CDP', paste: {path: '/pan.txt', text: '0 -1\n10 1\n'}, automation: {pan: {curve: true, points: [[0, 0], [2, 0.5]]}}, tables: {'/pan.txt': '0 -1\n10 1\n'}},
    {name: 'fixed position written as a file (SCALEDPAN-002)', parameters: {prescale: 1}, automation: {pan: {value: .3}}, argv: ['scaledpan', '/in.wav', '-f/out.wav', '/pan.txt', '-p1'], tables: {'/pan.txt': '0 0.3\n2 0.3\n'}},
    {name: 'stereo source', wav: 'stereo.wav', problem: 'This mode works only on mono files.'}
  ]
};
