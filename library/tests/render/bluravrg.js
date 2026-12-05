const assert = require('node:assert/strict');

module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Preserve legacy analysis and resynthesize', argv: ['avrg', '/in.ana', '/out.ana', '13'], download: 'render-src-blur-avrg.ana'},
    {name: 'Odd effective width from an even input', automation: {N: {value: 4}}},
    {name: 'Preserve 16384-point PVOC-EX and resynthesize', analysisSource: {format: 'pvx', flags: ['-c16384']},
      argv: ['avrg', '/in.pvx', '/out.pvx', '13'], download: 'render-src-blur-avrg.pvx'}
  ],
  async afterRender(page, scenario) {
    if (!scenario.download) return;
    const pending = page.waitForEvent('download');
    await page.locator('#analysisSave').click();
    const download = await pending;
    const bytes = [];
    for await (const chunk of await download.createReadStream()) bytes.push(chunk);

    const synth = await page.context().newPage();
    try {
      await synth.goto(new URL('PvocSynth.html', page.url()).href);
      await synth.locator('#file').setInputFiles({
        name: download.suggestedFilename(), mimeType: 'application/octet-stream', buffer: Buffer.concat(bytes)
      });
      await synth.locator('#render').click();
      await synth.waitForFunction(() => /^(Rendered|Render failed)/.test(document.querySelector('#status').textContent));
      const status = await synth.locator('#status').textContent();
      assert.match(status, /^Rendered ·/);
      assert.equal(download.suggestedFilename(), scenario.download);
      const command = await synth.evaluate(() => CDP.page.command().argv);
      const ext = scenario.download.split('.').at(-1);
      assert.deepEqual(command, ['synth', '/in.' + ext, ext === 'pvx' ? '-f/out.wav' : '/out.wav']);
      assert.ok(await synth.evaluate(() => CDP.page.result.channels === 1 && CDP.page.result.high.some(peak => peak > .02)));
    } finally { await synth.close(); }
  }
};
