// Commands, curve files and renders for SUBMIX BALANCE (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
const argv = ['balance', '/in.wav', '/in2.wav', '-f/out.wav'];
const path = '/balance.txt';
const curve = {balance: {curve: true, points: [[0, 1], [1, 0], [2, 1]]}};
const tables = {[path]: '0 1\n1 0\n2 1\n'};
module.exports = {
  program: 'submix', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'fixed balance defaults', auxWav: second, argv: [...argv, '-k0.5', '-e2']},
    {name: 'minimum fixed balance', auxWav: second, automation: {balance: {value: 0}}, argv: [...argv, '-k0', '-e2']},
    {name: 'maximum fixed balance with start and end', auxWav: second, parameters: {start: .25, end: 1},
      automation: {balance: {value: 1}}, argv: [...argv, '-k1', '-b0.25', '-e1']},
    {name: 'curve writes a native -k breakpoint file', auxWav: second, automation: curve, tables, argv: [...argv, '-k' + path, '-e2']},
    {name: 'uses pasted breakpoint text for the render', auxWav: second, automation: curve,
      paste: {path, text: '; first sound share\n0 0.75\n2 0.25'}, tables: {[path]: '; first sound share\n0 0.75\n2 0.25\n'},
      argv: [...argv, '-k' + path, '-e2']},
    {name: 'CDP rejects a pasted balance above 1', auxWav: second, automation: curve,
      paste: {path, text: '0 0\n1 1.1'}, renderError: 'out of range'},
    {name: 'curve with a later mix start (SUBMIX-005)', auxWav: second, parameters: {start: 1.25}, automation: curve,
      tables, argv: [...argv, '-k' + path, '-b1.25', '-e2'], expected: {channels: 1, seconds: 2}},
    {name: 'mono then stereo preserves the native header (SUBMIX-004)', auxWav: {...second, file: 'stereo.wav'},
      argv: [...argv, '-k0.5', '-e2'], expected: {channels: 1, seconds: 4}},
    {name: 'end at start', auxWav: second, parameters: {start: 1, end: 1}, problem: 'Mix end (-e end) must be after mix start (-b start).'},
    {name: 'end above first source duration', auxWav: second, parameters: {end: 2.01},
      problem: 'Mix end (-e end, 0 s to length of sndfile1, after mix start) requires a value between 0 and 2.'}
  ],
  async afterRender(page, scenario) {
    if (!scenario.expected) return;
    const result = await page.evaluate(() => ({channels: CDP.page.result.channels, seconds: CDP.page.result.d}));
    if (result.channels !== scenario.expected.channels || result.seconds !== scenario.expected.seconds) {
      throw Error('unexpected native channel count or duration: ' + JSON.stringify(result));
    }
  }
};
