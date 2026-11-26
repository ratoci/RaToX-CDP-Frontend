// RTX IterlineF: the set is made from the built-in test sound with MODIFY SPEED 2 on both pages, then ITERLINEF renders.
// Identical renders also show that the 25 generated files are identical.
const base = require('./iterlinef.js');
module.exports = {
  wavs: [], setup: '#testTone',
  setupReady: '[...document.querySelectorAll("#setGrid button")].filter(b => !b.disabled).length === 25',
  cases: base.cases.filter(c => !/^duration shorter/.test(c.name)).concat(
    {name: 'duration shorter than file 1, the −12 transposition (error)', mode: 1, automation: {duration: .8}})
};
