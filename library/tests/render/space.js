// Render scenarios for MODIFY SPACE (tests/render.js).
const {openIn} = require('./open-in');
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true, textModes: [3],
  list: [
    {name: 'mode 1 fixed pan', mode: 1, automation: {pan: {value: -.5}}, argv: ['space', '1', '/in.wav', '-f/out.wav', '-0.5', '-p0.7']},
    {name: 'mode 1 pan curve beyond the speakers', mode: 1, parameters: {prescale: .5}, automation: {pan: {curve: true, points: [[0, -3], [1, 0], [2, 2]]}}, tables: {'/pan.txt': '0 -3\n1 0\n2 2\n'}},
    {name: 'mode 1 stereo source', mode: 1, wav: 'stereo.wav', problem: 'This mode works only on mono files.'},
    {name: 'mode 2 mirror', mode: 2, wav: 'stereo.wav'},
    {name: 'mode 2 mono source', mode: 2, problem: 'This mode works only on stereo files.'},
    {name: 'mode 3 mirror a pan file', mode: 3, automation: {pan: {curve: true, points: [[0, -1], [1, .5], [2, 3]]}}, argv: ['space', '3', '/pan.txt', '/out.txt'], expectText: '0.000000\t1.000000\n1.000000\t-0.500000\n2.000000\t-3.000000\n', open: true},
    {name: 'mode 3 without a curve', mode: 3, problem: 'MIRRORPAN reads a pan file: draw the pan positions as a curve.'},
    {name: 'mode 4 narrow', mode: 4, wav: 'stereo.wav', parameters: {narrow: -.5}}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const pan = {curves: {'/pan.txt': s.expectText}};
    await openIn(page, '.openIn >> nth=0', {sound: 'mono-a.wav', ...pan});
    await openIn(page, '.openIn >> nth=1', {sound: 'mono-a.wav', ...pan});
    await openIn(page, '.openIn >> nth=2', pan);
  }
};
