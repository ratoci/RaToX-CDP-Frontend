const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const list = '/filelist.txt', cue = '/out.wav.cue', files = {[list]: '/in0.wav\n/in1.wav\n'};
module.exports = {
  program: 'njoin', wavs: ['stereo.wav', 'stereo.wav'], textModes: [2], dataPanel: true,
  async prepareInputs({page, scenario, cdp}) {
    if (!scenario.layouts) return {};
    const mono = readFileSync(join(__dirname, '../wav/mono-a.wav'));
    const inputs = {}, wavs = [];
    for (const [i, layout] of scenario.layouts.entries()) {
      const r = await cdp.run('interlx', ['-t' + layout, '/source.wav', '/mono.wav', '0'],
        {inputs: {'/mono.wav': mono}, collect: [{prefix: '/source'}]});
      const buffer = Buffer.from(r.outputs['/source.wav']);
      inputs['/in' + i + '.wav'] = buffer;
      wavs.push({name: 'layout-' + layout + '.wav', mimeType: 'audio/wav', buffer});
    }
    await page.click('#drop');
    await page.setInputFiles('#file', wavs);
    await page.waitForFunction(count => document.getElementById('bank').options.length === count, wavs.length);
    return inputs;
  },
  async directText(cdp, inputs, argv) {
    const r = await cdp.run('njoin', argv, {inputs});
    assert.equal(r.exitCode, 0);
    return r.stderr.trimEnd() + '\n';
  },
  list: [
    {name: 'join two WAVs in source order', mode: 1, argv: [list, 'out.wav'], tables: files, seconds: 5},
    {name: 'join and export cue with leading and intermediate silence', mode: 1, parameters: {spacing: 1, gap: 0.1, cue: true},
      argv: ['-s0.1', '-c' + cue, list, 'out.wav'], tables: files, seconds: 5.2, cue: true},
    {name: 'join with silence between files only', mode: 1, parameters: {spacing: 2, gap: 0.1},
      argv: ['-S0.1', list, 'out.wav'], tables: files, seconds: 5.1},
    {name: 'scan without rendering a WAV', mode: 2, argv: [list], tables: files},
    {name: 'promote a generic layout before reading an assigned layout', mode: 2, wavs: ['stereo.wav'], layouts: [0, 1, 2],
      argv: [list], tables: {[list]: '/in0.wav\n/in1.wav\n/in2.wav\n'}},
    {name: 'reject incompatible standard and assigned layouts', mode: 2, wavs: ['stereo.wav'], layouts: [0, 2],
      problem: /channel format mismatch/},
    {name: 'require more than one file', wavs: ['stereo.wav'], problem: /only one file listed/},
    {name: 'check strict CD duration', parameters: {strict: true}, problem: /not CD-compatible/},
    {name: 'reject a pasted path outside the staged bank', paste: {path: list, text: '/in0.wav\n/missing.wav\n'}, problem: /Use the staged WAV paths/},
    {name: 'use a pasted manifest with a repeated staged path', mode: 1, paste: {path: list, text: '/in1.wav\n/in1.wav\n'},
      argv: [list, 'out.wav'], tables: {[list]: '/in1.wav\n/in1.wav\n'}, seconds: 5}
  ].map(scenario => scenario.mode === 1 ? {...scenario,
    // The test runner looks up absolute filesystem paths. Both argument forms name the same output WAV.
    referenceRuns: [{argv: [...scenario.argv.slice(0, -1), '/out.wav'], tables: scenario.tables}]
  } : scenario),
  async afterRender(page, scenario) {
    if (scenario.mode === 2) {
      assert.match(await page.locator('#textOut').innerText(), /Total outfile length including spacing/);
      return;
    }
    const result = await page.evaluate(() => ({channels: CDP.page.result.channels, seconds: CDP.page.result.d}));
    assert.deepEqual(result, {channels: 2, seconds: scenario.seconds});
    if (scenario.cue) {
      const text = await page.locator('[aria-label="CDP cue sheet"]').innerText();
      assert.match(text, /^FILE out\.wav WAVE/m);
      assert.match(text, /TRACK 02 AUDIO/);
      assert.equal(await page.locator('#download').getAttribute('data-filename'), 'out.wav');
    }
  }
};
