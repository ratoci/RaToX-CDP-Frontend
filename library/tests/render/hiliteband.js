const assert = require('node:assert/strict');
const checkDownload = require('./spectral-roundtrip');

module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Place a band over the spectrum', argv: ['band', '/in.ana', '/out.ana', '/datafile.txt'], graph: true, download: 'render-src-hilite-band.ana'},
    {name: 'Shelf and additive transposition', preset: {datafile: '100 900 1111 0.5 2 +200\n1000 3000 1000 0.3\n'}},
    {name: 'Place a band over PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      argv: ['band', '/in.pvx', '/out.pvx', '/datafile.txt'], graph: true},
    {name: 'Preserve 16384-point PVOC-EX and resynthesize', analysisSource: {format: 'pvx', flags: ['-c16384']},
      argv: ['band', '/in.pvx', '/out.pvx', '/datafile.txt'], download: 'render-src-hilite-band.pvx'},
    {name: 'Set band treatment with the controls', treatment: true},
    {name: 'Reject an amplitude slope without amp1', preset: {datafile: '100 800 0100 2\n'}, problem: /amp1/},
    {name: 'Reject overlapping bands', preset: {datafile: '100 800 1000 2\n400 500 1000 0.5\n'}, problem: /overlap/}
  ],
  async afterRender(page, scenario) {
    if (scenario.download) await checkDownload(page, scenario.download);
    if (scenario.treatment) {
      const data = () => page.locator('textarea[id^=dataText]').inputValue();
      await page.locator('#bandBit-shift').check();
      assert.equal(await data(), '100 1000 1110 0.5 1.5 2\n');
      await page.locator('#band-trans').fill('1.5'); await page.locator('#band-trans').dispatchEvent('change');
      await page.locator('#bandBit-add').check();
      assert.equal(await data(), '100 1000 1111 0.5 1.5 1.5\n');
      await page.locator('#bandBit-gain').uncheck();
      assert.equal(await data(), '100 1000 0011 1.5\n', 'Clearing bit 1 clears bit 2');
      await page.locator('#band-trans-mode').selectOption('add');
      assert.equal(await data(), '100 1000 0011 +100\n');
      await page.locator('#bandBit-slope').check();
      assert.equal(await data(), '100 1000 1111 0.5 0.5 +100\n', 'Setting bit 2 sets bit 1 and restores the last amp1');
      await page.locator('textarea[id^=dataText]').fill('100 900 1100 0.5 2\n');
      assert.equal(await page.locator('#band-amp2').inputValue(), '2');
      assert.ok(await page.locator('#band-trans').isHidden());
      const gain = await page.evaluate(() => CDP.page.module('datafile').gainAt(500));
      assert.ok(Math.abs(gain - 1.25) < 1e-9, 'The response follows the amp1 to amp2 slope');
      await page.locator('#bandBit-gain').click();
      assert.ok(await page.locator('#bandBit-gain').isChecked());
      assert.equal(await data(), '100 900 1100 0.5 2\n', 'A band keeps at least one bit');
    }
    if (!scenario.graph) return;
    const plot = page.locator('#bandSpectrum');
    await plot.scrollIntoViewIfNeeded();
    const box = await plot.boundingBox();
    const {edge, target, visible} = await page.evaluate(() => {
      const graph = CDP.page.module('datafile');
      const canvas = document.getElementById('bandSpectrum');
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return {edge: graph.edgeX(1000), target: graph.edgeX(1450),
        visible: pixels.some((red, i) => i % 4 === 0 && red === 175 && pixels[i + 1] === 215 && pixels[i + 2] === 198)};
    });
    assert.ok(visible, 'The analysis amplitudes should be visible in the graph');
    await page.mouse.move(box.x + edge, box.y + 42);
    await page.mouse.down();
    await page.mouse.move(box.x + target, box.y + 42, {steps: 4});
    await page.mouse.up();
    const high = Number(await page.locator('#bandHigh').inputValue());
    assert.ok(Math.abs(high - 1450) < 15, 'The graph should move hifrq to the new value');
    const data = await page.evaluate(() => CDP.page.command().tables['/datafile.txt']);
    assert.equal(data, '100 ' + high + ' 1100 0.5 1.5\n');
  }
};
