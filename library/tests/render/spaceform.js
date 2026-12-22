// Render scenarios for MODIFY SPACEFORM (tests/render.js).
const {openIn} = require('./open-in');
module.exports = {
  program: 'modify', generator: true, dataPanel: true,
  list: [
    {name: 'defaults (10 s)', argv: ['spaceform', '/out.txt', '1', '1', '10', '0.01', '0']},
    {name: 'cycle length curve, narrowing width', timeline: {duration: 4}, parameters: {quant: .05, phase: 90},
      automation: {cyclelen: {curve: true, points: [[0, 2], [4, .2]]}, width: {curve: true, points: [[0, 1], [4, .3]]}}, open: true},
    {name: 'time step too long', parameters: {quant: .5}, problem: 'The time step (quantisation, 0.5 s) must be shorter than half the shortest cycle (1 s).'}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    const pan = {curves: {'/pan.txt': text}};
    await openIn(page, '.openIn >> nth=0', {load: 'mono-a.wav', ...pan});
    await openIn(page, '.openIn >> nth=1', {load: 'mono-a.wav', ...pan});
    await openIn(page, '.openIn >> nth=2', pan);
  }
};
