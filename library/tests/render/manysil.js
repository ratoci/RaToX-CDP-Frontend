// Render scenarios for MANYSIL (tests/render.js).
module.exports = {
  program: 'manysil', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two silences', argv: ['manysil', '/in.wav', '/out.wav', '/sil.txt', '15'], tables: {'/sil.txt': '0.5 0.3\n1.2 0.5\n'}},
    {name: 'silence longer than the source rest, stereo', wav: 'stereo.wav', preset: {regionText: '0.4 0.2\n2 3'}, parameters: {splice: 5}},
    {name: 'pasted', paste: {path: '/sil.txt', text: '0.2 1\n0.9 0.1\n'}, tables: {'/sil.txt': '0.2 1\n0.9 0.1\n'}},
    {name: 'too close for splice', preset: {regionText: '0.5 0.1\n0.52 0.1'}, problem: /too close/},
    {name: 'times not increasing', preset: {regionText: '0.8 0.1\n0.5 0.1'}, problem: /must increase/}
  ]
};
