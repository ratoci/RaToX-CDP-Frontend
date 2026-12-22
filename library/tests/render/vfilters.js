// Render scenarios for FILTER VFILTERS (tests/render.js): every text file is compared with a direct cdp-wasm run.
const {openIn} = require('./open-in');
module.exports = {
  program: 'filter', generator: true, textSet: true,
  list: [
    {name: 'two chords in MIDI', fileCount: 2, argv: ['vfilters', '/pitches.txt', '/out.txt'], tables: {'/pitches.txt': '48 55 60 64\n50 57 62 65\n'},
      expectText: '0\t48.000000\t1\t55.000000\t1\t60.000000\t1\t64.000000\t1\n10000\t48.000000\t1\t55.000000\t1\t60.000000\t1\t64.000000\t1\n', open: true},
    {name: 'three single pitches', fileCount: 3, preset: {dataText: '60\n64\n67\n'}},
    {name: 'lines of different length', fileCount: 2, preset: {dataText: '60 64\n72\n'}},
    {name: 'VFILTERS-001 list taken for a breakpoint file', preset: {dataText: '60 50\n70 40\n'}, renderError: 'Application doesn'},
    {name: 'text rejected', preset: {dataText: '60 x 64\n'}, problem: 'Line 1: use numbers only, separated by spaces.'}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    for (const n of [0, 1]) await openIn(page, '.openIn >> nth=' + n, {load: 'mono-a.wav', numbers: {'/bank.txt': text}});
  }
};
