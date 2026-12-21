// SUBMIX TEST: native printed result and standard mixfile validation.
const assert = require('node:assert/strict');
const pilot = require('./submixmix');
const list = [
  {name: 'valid standard mixfile, comments, blank line and mono/stereo sources',
    mixfile: '; syntax test\nmono-a.wav 0 1 -3dB -0.5\n\nstereo.wav 0.75 2 0.8 L 0.6 0.3\nmono-b.wav 1.5 1 1.0 0.9\n',
    sounds: ['mono-a.wav', 'stereo.wav', 'mono-b.wav'], argv: ['test', '/mixfile.mix']},
  ...pilot.list.filter(s => s.problem && s.name !== 'end before start'),
  {name: 'empty mixfile', mixfile: '', sounds: [], problem: 'Add sounds to the maquette (Load sounds, then drag or Add), or load a mixfile.'},
  {name: 'mixfile name is a path', mixfile: '/mono-a.wav 0 1 1 C\n', sounds: ['mono-a.wav'], problem: /Mixfile line 1: \/mono-a\.wav names a folder/},
  {name: 'mixfile name lacks an extension', mixfile: 'mono-a 0 1 1 C\n', sounds: ['mono-a.wav'], problem: /CDP needs a file extension/},
  {name: 'output name is reserved', mixfile: 'out.wav 0 1 1 C\n', sounds: [['mono-a.wav', 'out.wav']], problem: /rename out\.wav/},
  {name: 'non-ASCII mixfile filename', mixfile: 'é.wav 0 1 1 C\n', sounds: ['mono-a.wav'], problem: /CDP cannot read the name/},
  {name: 'spaces in the mixfile filename refuse the line', mixfile: 'my sound.wav 0 1 1 C\n', sounds: [['mono-a.wav', 'my sound.wav']], problem: /Mixfile line 1:/}
];
module.exports = {
  program: 'submix', generator: true, textStdout: true, prepareInputs: pilot.prepareInputs, list,
  async afterRender(page) {
    const report = await page.evaluate(() => CDP.page.module('textResult').text);
    assert.match(report, /MIX SYNTAX IS CORRECT\./);
  }
};
