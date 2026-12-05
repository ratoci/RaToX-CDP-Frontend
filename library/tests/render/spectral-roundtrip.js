// Use the browser's actual download as input to the SYNTH page.
const assert = require('node:assert/strict');

module.exports = async function checkSpectralDownload(page, expectedName) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#analysisSave').click()]);
  const name = download.suggestedFilename();
  assert.equal(name, expectedName);
  const bytes = [];
  for await (const chunk of await download.createReadStream()) bytes.push(chunk);

  const synth = await page.context().newPage();
  try {
    await synth.goto(new URL('PvocSynth.html', page.url()).href);
    await synth.locator('#file').setInputFiles({
      name, mimeType: 'application/octet-stream', buffer: Buffer.concat(bytes)
    });
    const format = name.split('.').at(-1);
    await synth.locator('#render').click();
    await synth.waitForFunction(() => /^(Rendered|Render failed)/.test(document.querySelector('#status').textContent));
    assert.match(await synth.locator('#status').textContent(), /^Rendered ·/);
    const command = await synth.evaluate(() => CDP.page.command().argv);
    assert.deepEqual(command, ['synth', '/in.' + format, format === 'pvx' ? '-f/out.wav' : '/out.wav']);
    assert.ok(await synth.evaluate(() => CDP.page.result.channels === 1 && CDP.page.result.high.some(peak => peak > 0)));
  } finally { await synth.close(); }
};
