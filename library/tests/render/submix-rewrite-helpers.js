// Mixfile rewriting tests, keeping the existing constructor-page checks unchanged.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const H = require('./submix-mixfile-helpers');
const mono = '; comment\nmono-a.wav 0 1 1 L\n;mono-b.wav 0.1 1 1 C\nmono-b.wav 0.3 1 0.5 C\nmono-a.wav 0.9 1 0.7 R\nmono-b.wav 1.4 1 1 -0.5\n';
const stereo = 'mono-a.wav 0 1 -3dB L\nstereo.wav 0.5 2 0.8 L 0.6 R\nmono-b.wav 1 1 0.5 C\n';
const sounds = ['mono-a.wav', 'mono-b.wav', 'stereo.wav'];
// CDP's initrand48() seeds from time(NULL). Keep the engine and argv intact;
// give the browser worker and direct engine the same test-only clock so their
// random mixfiles can still be compared byte for byte, across second boundaries.
const fixedClock = 1700000000000;
async function prepareInputs(args) {
  const {page, scenario: s} = args;
  if (s.clock !== undefined) {
    const core = fs.readFileSync(path.join(__dirname, '../../cdp-lib/engines/core.js'), 'utf8');
    const clock = 'Date.now=()=>'+s.clock+';\n';
    await page.route('**/cdp-lib/engines/core.js', route => route.fulfill({
      contentType: 'text/javascript', body: core + '\nCDP_ENGINE.glue=' + JSON.stringify(clock) + '+CDP_ENGINE.glue;\n'
    }));
    // The page builds its worker source at mount, so reload before loading sounds.
    await page.reload();
    await page.waitForFunction(prefix => !!window.CDP?.page && window.CDP_ENGINE.glue.startsWith(prefix), clock);
    if (s.mode) await page.evaluate(mode => {
      const p = CDP.page.preset(); p.mode = mode; CDP.page.restore(p);
    }, s.mode);
  }
  const assets = await H.prepareInputs(args);
  if (s.replacement) await page.locator('#mqPool button[data-replacement="' + s.replacement + '"]').click();
  if (s.selectLines) await page.evaluate(lines => {
    const m = CDP.page.module('maquette'), active = m.doc.items.filter(i => i.kind === 'entry');
    m.select(lines.map(n => active[n-1].id));
  }, s.selectLines);
  return assets;
}
async function afterRender(page, s) {
  await H.afterRender(page, s);
  const info = await page.evaluate(() => {
    const m = CDP.page.module('maquette');
    return {levels: m.outputDoc.items.filter(i => i.kind === 'entry').map(i => i.entry.strips.map(st => st.level)),
      panPairs: m.outputDoc.items.filter(i => i.kind === 'entry').map(i => i.entry.strips.map(st => st.pan)),
      dropped: document.getElementById('mqDropped')?.textContent,
      warning: document.querySelector('.mq-output [role=status]')?.textContent};
  });
  if (s.levels) assert.deepEqual(info.levels, s.levels);
  if (s.panPairs) assert.deepEqual(info.panPairs, s.panPairs);
  if (s.dropped) for (const comment of s.dropped) assert.ok(info.dropped.includes(comment));
  if (s.warning) assert.ok(info.warning.includes(s.warning), info.warning);
}
async function directText(cdp, inputs, argv, s) {
  const now = Date.now;
  try {
    if (s.clock !== undefined) Date.now = () => s.clock;
    const r = await cdp.run('submix', argv, {inputs, outputs: [H.out]});
    assert.equal(r.exitCode, 0, r.stdout + '\n' + r.stderr);
    assert.ok(r.outputs[H.out], 'direct engine wrote a mixfile');
    return new TextDecoder().decode(r.outputs[H.out]);
  } finally { Date.now = now; }
}
const config = scenarios => H.config({prepareInputs, afterRender, directText, ...scenarios});
const sc = (name, mixfile, extra = {}) => ({name, mixfile, sounds, ...extra});
module.exports = {...H, config, prepareInputs, afterRender, directText, fixedClock, sc, mono, stereo, sounds};
