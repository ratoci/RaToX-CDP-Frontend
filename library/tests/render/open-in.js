// Test of an "Open in …" button (CDP.package): the page it opens must hold everything the first page had.
// openIn(page, button, {sound, files, settings, reload}) clicks the button and checks, in the new tab:
//   - the page reports no missing or unusable file, and (when a sound goes along) is ready to render as it stands,
//   - Render sends the engine the same sound bytes (`sound`: fixture name in tests/wav) and the given datafiles (`files`:
//     {path: text}; `numbers`: compared as numbers, for text the page writes again in its own layout; `curves`: time–value pairs), and succeeds,
//   - the shared parameters hold the same values as on the first page (`settings`: parameter ids),
//   - `reload: true`: the files come back after a reload.
// `load`: the target needs a sound that the first page has no place for; the test loads this fixture there.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const wav = name => path.join(__dirname, '..', 'wav', name);
const hash = b => b.reduce((h, v) => (h * 31 + v) | 0, 0);
const values = (page, ids) => page.evaluate(ids => { const p = CDP.page.preset(); return ids.map(id => p.automation?.parameters[id] ?? p.parameters[id]); }, ids);
const arrived = tab => tab.waitForFunction(() => /^(?!Receiving|Analysing)./.test(document.getElementById('filemsg').textContent), null, {timeout: 30000});

async function openIn(page, button, {sound, files = {}, numbers = {}, curves = {}, settings = [], load, reload} = {}) {
  const [tab] = await Promise.all([page.context().waitForEvent('page'), page.click(button)]);
  try {
    await tab.waitForLoadState('load'); await arrived(tab);
    if (reload) { await tab.reload(); await tab.waitForLoadState('load'); await arrived(tab); }
    const message = await tab.textContent('#filemsg');
    assert.match(message, /^From /); assert.doesNotMatch(message, /did not have|could not be used/);
    if (load) await tab.setInputFiles('#file', wav(load));
    else assert.doesNotMatch(message, /Load a source/);
    await tab.waitForFunction(() => !document.getElementById('render').disabled, null, {timeout: 30000});
    assert.deepEqual(await values(tab, settings), await values(page, settings), 'shared settings');
    await tab.evaluate(() => {
      const post = Worker.prototype.postMessage;
      // A page can also start a measuring run of its own (the grain map) after the render: keep the render's message,
      // which alone carries trapAfter.
      Worker.prototype.postMessage = function (m, ...rest) { if (!window.sent || 'trapAfter' in m) window.sent = m; return post.call(this, m, ...rest); };
      document.getElementById('render').click();
    });
    await tab.waitForFunction(() => /^Render(ed| failed)/.test(document.getElementById('status').textContent), null, {timeout: 120000});
    assert.match(await tab.textContent('#status'), /^Rendered/);
    const sent = await tab.evaluate(() => ({tables: sent.tables, inputs: Object.values(sent.inputs || {}).map(b => [b.length, b.reduce((h, v) => (h * 31 + v) | 0, 0)])}));
    if (sound) { const b = Buffer.isBuffer(sound) ? sound : fs.readFileSync(wav(sound)); assert.deepEqual(sent.inputs, [[b.length, hash(b)]], 'same sound bytes'); }
    for (const [name, text] of Object.entries(files)) assert.equal(sent.tables[name], text, name);
    const list = t => t.trim().split(/\s+/).map(Number);
    for (const [name, text] of Object.entries(numbers)) {
      const a = list(sent.tables[name]), b = list(text);
      assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-5), name + ': same numbers');
    }
    // The page cuts a curve at the end of its timeline, or holds the last value up to it: compare the time both cover.
    const rows = t => { const v = list(t); return v.flatMap((x, i) => i % 2 ? [] : [[x, v[i + 1]]]); };
    for (const [name, text] of Object.entries(curves)) {
      const a = rows(sent.tables[name]), b = rows(text), end = Math.min(a.at(-1)[0], b.at(-1)[0]) + 1e-9, upTo = r => r.filter(([t]) => t <= end);
      assert.ok(upTo(b).length > 1 && upTo(a).length === upTo(b).length, name + ': same timepoints');
      upTo(a).forEach((r, i) => r.forEach((v, k) => assert.ok(Math.abs(v - upTo(b)[i][k]) < 1e-5, name + ': same curve')));
    }
  } finally { await tab.close(); }
}
module.exports = {openIn};
