// TRANSIT SEQUENCE render scenarios (shared helpers: transit-common.js).
const assert = require('node:assert/strict');
const {scenarios, speed} = require('./transit-common');
const five = {transit: {cards: [{kind: 'shift', st: -5, id: 1}, {kind: 'shift', st: -2, id: 2}, {kind: 'src', id: 0}, {kind: 'shift', st: 2, id: 3}, {kind: 'shift', st: 5, id: 4}]}};
module.exports = scenarios([
  {name: 'mode 1, three cards (source, +3, +7)', mode: 1, prep: [speed('/t1.wav', 3), speed('/t2.wav', 7)], events: 3,
    argv: ['sequence', '1', '/in.wav', '/t1.wav', '/t2.wav', '/out.mmx', '1', '3', '85', '0.9']},
  {name: 'mode 2 with three sounds: the outer events are panned one speaker short (TRANSIT-006)', mode: 2, prep: [speed('/t1.wav', 3), speed('/t2.wav', 7)],
    argv: ['sequence', '2', '/in.wav', '/t1.wav', '/t2.wav', '/out.mmx', '1.5', '3', '85', '0.9'], summary: /the first step passes/},
  {name: 'mode 4, five cards with the source in the middle', mode: 4, preset: five, parameters: {dur: 4.5}, prep: [speed('/t1.wav', -5), speed('/t2.wav', -2), speed('/t3.wav', 2), speed('/t4.wav', 5)], events: 5,
    argv: ['sequence', '4', '/t1.wav', '/t2.wav', '/in.wav', '/t3.wav', '/t4.wav', '/out.mmx', '1.5', '4.5', '85', '0.9']},
  {name: 'dur must be at least twice the length of the first card', mode: 1, preset: five, problem: /at least twice the length of the first sound/},
  {name: 'an even number of cards is refused', mode: 1, preset: {transit: {cards: [{kind: 'src', id: 0}, {kind: 'shift', st: 3, id: 1}]}}, problem: /odd number of sounds/}
], {
  // drag the last card onto the first: the order changes in the command
  'mode 1, three cards (source, +3, +7)': async page => {
      await page.dragAndDrop('.trcard[data-i="2"]', '.trcard[data-i="0"]');
      assert.match(await page.evaluate(() => CDP.page.command().argv.join(' ')), /^sequence 1 \/t2\.wav \/in\.wav \/t1\.wav /);
    }
});
