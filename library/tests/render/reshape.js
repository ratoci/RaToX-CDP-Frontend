const assert = require('node:assert/strict');
const scenarios = require('./envel-warp-tests.cjs')('reshape');

module.exports = {
  ...scenarios,
  async afterRender(page, scenario) {
    if (scenario.mode !== 1) return;
    const graph = page.getByLabel('Loaded binary envelope contour', {exact: true});
    assert.equal(await graph.isVisible(), true);
    const {duration, previewBelowLoad} = await page.evaluate(() => {
      const asset = CDP.page.module('envelInput').get('/in.evl');
      const load = document.querySelector('#envel-in-evl');
      const canvas = document.querySelector('canvas[aria-label="Loaded binary envelope contour"]');
      return {
        duration: asset.wave.samples.length * .02,
        previewBelowLoad: Boolean(load.compareDocumentPosition(canvas) & Node.DOCUMENT_POSITION_FOLLOWING)
      };
    });
    assert.ok(previewBelowLoad);
    assert.equal(Number(await page.locator('#dur').inputValue()), duration);
    assert.equal(await graph.evaluate(canvas => {
      const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      return data.some((channel, i) => i % 4 === 2 && channel > 160);
    }), true);
  }
};
