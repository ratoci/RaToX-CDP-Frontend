// SUBMIX FILEFORMAT: usage-only exit must display the native printed text.
const assert = require('node:assert/strict');
module.exports = {
  program: 'submix', generator: true, textStdout: true,
  list: [{name: 'native usage-only format output', argv: ['fileformat']}],
  async afterRender(page) {
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    assert.match(text, /MIXFILES CONSIST OF LINES WITH ONE OF THE FOLLOWING FORMATS/);
    assert.equal(await page.locator('#openSubmixMix').getAttribute('href'), 'SubmixMix.html');
  }
};
