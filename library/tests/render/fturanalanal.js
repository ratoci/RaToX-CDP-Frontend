const assert = require('node:assert/strict');
const path = require('path'), {openIn} = require('./open-in');
const marks = '0\n0.2\n0.5\n0.8\n';
module.exports = {
  program: 'fturanal', wav: 'vox01.wav', analysisSource: {}, dataPanel: true,
  list: [
    {name: 'write formant and brightness lists from marked regions', mode: 1,
      parameters: {rand: 0}, preset: {marks}, argv: ['anal', '1', '/in.ana', '/out.txt', '/marks.txt', '-r0'], tables: {'/marks.txt': marks}},
    {name: 'marked-tail mode reproduces FTURANAL-001', mode: 2, preset: {marks}, renderError: 'memory access out of bounds'},
    {name: 'tail-only mode reproduces FTURANAL-001', mode: 3, preset: {marks}, renderError: 'memory access out of bounds'},
    {name: 'fewer than four marks are rejected', mode: 1, preset: {marks: '0\n0.1\n0.2\n'}, problem: /at least four marks/}
  ],
  async afterRender(page, s) {
    const rows = await page.evaluate(() => CDP.page.module('textResult').text.trim().split('\n').map(s => s.trim().split(/\s+/).map(Number)));
    assert.equal(rows.length, 5);
    assert.ok(rows.every(row => row.length === rows[0].length));
    assert.ok(rows[0].length >= 4);
    assert.ok(rows[4].every(n => n >= 0 && n <= 1));
    // Only the analysis was loaded: the page says that the sound itself is not there.
    const [tab] = await Promise.all([page.context().waitForEvent('page'), page.click('.openIn')]);
    await tab.waitForFunction(() => /did not have: the sound behind render-src\.ana/.test(document.getElementById('filemsg')?.textContent), null, {timeout: 30000});
    await tab.close();
    // A WAV analysed on the page goes along with the features.
    await page.setInputFiles('#file', path.join(__dirname, '..', 'wav', 'vox01.wav'));
    await page.waitForFunction(() => document.getElementById('filename').textContent === 'vox01.ana' && !document.getElementById('render').disabled, null, {timeout: 60000});
    await page.click('#render');
    await page.waitForFunction(() => /^Render(ed| failed)/.test(document.getElementById('status').textContent), null, {timeout: 60000});
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    await openIn(page, '.openIn', {sound: 'vox01.wav', files: {'/features.txt': text}});
  }
};
