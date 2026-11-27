const assert = require('node:assert/strict');
module.exports = {
  program: 'newscales', generator: true, numberedWavs: true,
  afterRender: async (page, scenario) => {
    const menu = page.locator('#resultFile');
    if (scenario.fileCount < 2) return;
    await menu.selectOption('1');
    const result = await page.evaluate(() => ({duration: CDP.page.result.d, filename: document.querySelector('#download').dataset.filename}));
    assert.equal(result.duration, .4);
    assert.equal(result.filename, 'note1.wav');
  },
  list: [{name: 'two numbered notes share one spectrum', fileCount: 2,
    argv: ['note', '/notes.txt', '/spectra.txt', '44100']},
  {name: 'a single note at 48 kHz', parameters: {sr: 48000}, preset: {notes: '330 .4\n'}, fileCount: 1}]
};
