const assert = require('node:assert/strict');
module.exports = {
  program: 'pvoc', wav: 'mono-b.wav', analysisResult: true,
  list: [
    {name: 'standard analysis uses the native defaults', mode: 1, argv: ['anal', '1', '/in.wav', '/out.ana'], points: 1024, format: 'ana', paired: true},
    {name: 'PVOC-EX carries standard paired frames', mode: 1, parameters: {format: 1, points: 128, overlap: 2},
      argv: ['anal', '1', '/in.wav', '/out.pvx', '-c128', '-o2'], points: 128, format: 'pvx', paired: true},
    {name: 'PVOC-EX accepts the full 32768 points', mode: 1, parameters: {format: 1, points: 32768}, points: 32768, format: 'pvx', paired: true},
    {name: 'legacy envelope mode writes one value per channel', mode: 2, parameters: {points: 128, format: 1},
      argv: ['anal', '2', '/in.wav', '/out.ana', '-c128'], points: 128, format: 'ana', paired: false},
    {name: 'legacy magnitude mode writes one value per channel', mode: 3, parameters: {points: 128},
      argv: ['anal', '3', '/in.wav', '/out.ana', '-c128'], points: 128, format: 'ana', paired: false},
    {name: 'an odd non-power-of-two request rounds up to even', mode: 1, parameters: {points: 61}, points: 62, format: 'ana', paired: true},
    {name: 'CDP analysis rejects points above its format limit', mode: 1, parameters: {points: 8193}, problem: /at most 8192 FFT points/}
  ],
  async afterRender(page, sc) {
    const metadata = await page.evaluate(() => {
      const {ext, points, paired, bins, frames, hop} = CDP.page.module('textResult').analysis;
      return {ext, points, paired, bins, frames, hop};
    });
    assert.equal(metadata.points, sc.points);
    assert.equal(metadata.bins, sc.points / 2 + 1);
    assert.equal(metadata.ext, sc.format);
    assert.equal(metadata.paired, sc.paired);
    assert.ok(metadata.hop > 0 && metadata.frames > 0);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#analysisSave').click()]);
    assert.match(download.suggestedFilename(), new RegExp('\\.' + sc.format + '$'));
    const bytes = require('node:fs').readFileSync(await download.path());
    const checksum = await page.evaluate(async () => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', CDP.page.module('textResult').bytes))));
    assert.equal(require('node:crypto').createHash('sha256').update(bytes).digest('hex'), Buffer.from(checksum).toString('hex'));
  }
};
