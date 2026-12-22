// Render scenarios for GRAIN GREV (tests/render.js).
const {openIn} = require('./open-in');
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true, textModes: [6],
  list: [
    {name: 'reverse', mode: 1, argv: ['grev', '1', '/in.wav', '/out.wav', '5', '0.2', '1']},
    {name: 'repeat', mode: 2, automation: {repets: {value: 3}}},
    {name: 'delete', mode: 3, parameters: {outof: 3}, automation: {keep: {value: 2}}},
    {name: 'silence', mode: 4, parameters: {outof: 3}, automation: {keep: {value: 2}}},
    {name: 'stretch gaps', mode: 5},
    {name: 'positions', mode: 6, parameters: {wsiz: 8, trof: .3}},
    {name: 'place at times', mode: 7},
    {name: 'stereo refused', mode: 1, wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ],
  async afterRender(page, s) {
    if (s.mode !== 6) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    await openIn(page, '.openIn', {sound: 'mono-a.wav', numbers: {'/times.txt': text}, settings: ['wsiz', 'trof', 'gpcnt']});   // sample counts again
  }
};
