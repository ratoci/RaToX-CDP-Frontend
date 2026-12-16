// CRYSTAL ROTATE render scenarios. The page's event score (computed from crystal.c's formulas) is checked against
// the rendered audio, the 8-channel pair stepping against the channels that carry signal, and the sfedit zcut chain
// (a region of the source as the cycle) against a direct run of the same two programs.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const one = (v, extra = {}) => ({crystal: {verts: [v], env: [[0, 0], [0.005, 1], [0.1, 0]], src: 0, region: [0, 0.05], regions: [], ...extra}});
const VDAT1 = '0.5 0.2 0\n0 0\n0.005 1\n0.1 0\n';
const argv = (mode, dur = 4) => ['rotate', String(mode), '/in.wav', '/out.wav', '/vdat.txt', '0.1', '0.1', '1', '1', String(dur), '36', '72'];

// First sample above a threshold after time t (seconds), in any channel.
function onsets(page, times) {
  return page.evaluate(times => {
    const w = CDP.util.parseWave(CDP.page.result.bytes, true, true), peak = Math.max(...w.pcm.map(c => c.reduce((m, x) => Math.max(m, Math.abs(x)), 0)));
    return times.map(t => {
      for (let f = Math.round(t * w.rate); f < w.pcm[0].length; f++) if (w.pcm.some(c => Math.abs(c[f]) > peak * 0.01)) return f / w.rate;
      return null;
    });
  }, times);
}

async function directChain(region) {
  const {CDP} = await import(path.join(__dirname, '../../../node_modules/cdp-wasm/src/index.js'));
  const cdp = new CDP(), wav = fs.readFileSync(path.join(__dirname, '../wav/mono-a.wav'));
  const cut = await cdp.run('sfedit', ['zcut', '1', '/in.wav', '/cycle.wav', String(region[0]), String(region[1])], {inputs: {'/in.wav': wav}, collect: [{prefix: '/cycle', ext: 'wav'}]});
  const r = await cdp.run('crystal', ['rotate', '2', '/cycle.wav', '/out.wav', '/vdat.txt', '0.1', '0.1', '1', '1', '4', '36', '72'],
    {inputs: {'/cycle.wav': cut.outputs['/cycle.wav'], '/vdat.txt': new TextEncoder().encode(VDAT1)}, collect: [{prefix: '/out', ext: 'wav'}]});
  return r.outputs['/out.wav'];
}
// The data chunk, found by walking the RIFF chunks (a LIST chunk before it can contain the word "data").
function dataOf(bytes) {
  const b = Buffer.from(bytes);
  for (let p = 12; p + 8 <= b.length;) { const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4); if (id === 'data') return b.subarray(p + 8); p += 8 + size + (size & 1); }
  throw Error('no data chunk');
}

module.exports = {
  program: 'crystal', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'stereo: one vertex, onsets follow the computed score', mode: 2, duration: 4, preset: one([.5, .2, 0]), argv: argv(2), tables: {'/vdat.txt': VDAT1}, score: true, zcut: true},
    {name: 'mono, the default four-vertex crystal', mode: 1, duration: 4},
    {name: 'zoomed region snaps to rising zero crossings; zcut cuts exactly there', mode: 2, duration: 4, preset: one([.5, .2, 0]), snap: true},
    {name: 'mode 4: the pair steps clockwise; with 4 groups it starts at 5–7 (CRYSTAL-005)', mode: 4, duration: 4, preset: one([.5, .2, 0]), argv: argv(4), pairs: [[5, 7], [6, 8], [7, 1]]},
    {name: 'mode 8: the adjacent pair steps anticlockwise; with 4 groups it starts at 5–6 (CRYSTAL-005)', mode: 8, duration: 4, preset: one([.5, .2, 0]), pairs: [[5, 6], [4, 5], [3, 4]]},
    {name: 'mode 10 writes one stereo file per group', mode: 10, duration: 4, preset: one([.5, .2, 0]), numberedWavs: true, collectPrefix: '/out', fileCount: 4},
    {name: 'a vertex outside the unit sphere is refused', preset: one([.8, .8, 0]), problem: /outside the unit sphere/},
    {name: 'the envelope must end at 0', preset: {crystal: {verts: [[0, 0, 0]], env: [[0, 0], [0.1, 1]], src: 0, region: [0, .05], regions: []}}, problem: /first and last envelope values/},
    {name: 'a region shorter than 5 ms is refused', preset: one([0, 0, 0], {src: 1, region: [0.1, 0.102]}), problem: /at least 5 ms/},
    {name: 'one file per vertex needs as many files as vertices', preset: one([0, 0, 0], {src: 2}), problem: /one mono file per vertex/}
  ],
  async afterRender(page, sc) {
    if (sc.score) {
      // Predicted onset of each group from the page's own schedule, compared with the first audible sample.
      const sch = await page.evaluate(() => CDP.page.module('crystal').schedule.events.map(e => [e.k, e.on]));
      const predicted = sch.slice(0, 3).map(([, on]) => on);
      const measured = await onsets(page, sch.slice(0, 3).map(([k]) => k));
      predicted.forEach((p, i) => assert.ok(Math.abs(measured[i] - p) < 0.002, 'group ' + (i + 1) + ': onset ' + measured[i] + ', score ' + p));
    }
    if (sc.pairs) {
      const active = await page.evaluate(n => {
        const w = CDP.util.parseWave(CDP.page.result.bytes, true, true);
        if (w.channels !== 8) throw Error(w.channels + ' channels');
        return Array.from({length: n}, (_, k) => {
          const a = Math.round(k * w.rate), b = Math.round((k + 1) * w.rate);
          const e = w.pcm.map(c => { let s = 0; for (let f = a; f < b; f++) s += c[f] ** 2; return s; }), m = Math.max(...e);
          return e.flatMap((x, i) => x > m * 1e-4 ? [i + 1] : []);
        });
      }, sc.pairs.length);
      sc.pairs.forEach((p, k) => assert.deepEqual(active[k], [...p].sort((a, b) => a - b), 'group ' + (k + 1)));
      // The page's predicted pairs (event score and ring) must match the channels CDP used.
      const shown = await page.evaluate(n => Array.from({length: n}, (_, k) => CDP.page.module('crystal').pair(k)), sc.pairs.length);
      sc.pairs.forEach((p, k) => assert.deepEqual([shown[k].a, shown[k].b], p, 'predicted pair, group ' + (k + 1)));
    }
    if (sc.snap) {
      await page.evaluate(() => { const p = CDP.page.preset(); p.crystal.src = 1; p.crystal.region = [0.2, 0.23]; CDP.page.restore(p); });
      // Type rough times; the page snaps them to rising zero crossings. sfedit zcut must then keep exactly that span,
      // starting on a non-negative sample after a negative one.
      await page.fill('#cryregEnd', '0.2304'); await page.press('#cryregEnd', 'Tab');
      await page.fill('#cryregStart', '0.2011'); await page.press('#cryregStart', 'Tab');
      await page.click('#crymore');
      const r = await page.evaluate(() => CDP.page.preset().crystal.region);
      const wav = fs.readFileSync(path.join(__dirname, '../wav/mono-a.wav'));
      const {CDP} = await import(path.join(__dirname, '../../../node_modules/cdp-wasm/src/index.js'));
      const cut = await new CDP().run('sfedit', ['zcut', '1', '/in.wav', '/cycle.wav', String(r[0]), String(r[1])], {inputs: {'/in.wav': wav}, collect: [{prefix: '/cycle', ext: 'wav'}]});
      const data = dataOf(cut.outputs['/cycle.wav']), src = dataOf(wav), rate = 44100;
      const i0 = Math.floor(r[0] * rate), i1 = Math.floor(r[1] * rate);
      assert.equal(data.length / 2, i1 - i0, 'zcut kept ' + data.length / 2 + ' samples, page shows ' + (i1 - i0));
      assert.ok(src.readInt16LE(2 * i0) >= 0 && src.readInt16LE(2 * i0 - 2) < 0, 'start is not a rising crossing');
      assert.ok(src.readInt16LE(2 * i1) >= 0 && src.readInt16LE(2 * i1 - 2) < 0, 'end is not a rising crossing');
      assert.ok(data.equals(src.subarray(2 * i0, 2 * i1)), 'zcut output is not the shown span');
    }
    if (sc.zcut) {
      // The same vertex with a region of the source as the cycle: sfedit zcut, then crystal rotate.
      const region = [0.2, 0.23];
      await page.evaluate(region => { const p = CDP.page.preset(); p.crystal.src = 1; p.crystal.region = region; CDP.page.restore(p); }, region);
      assert.equal(await page.evaluate(() => CDP.page.problem()), '');
      await page.click('#render');
      await page.waitForFunction(() => /^(Rendered|Render failed)/.test(document.getElementById('status').textContent), null, {timeout: 60000});
      const text = await page.evaluate(() => document.getElementById('command').textContent);
      assert.match(text, /^sfedit zcut 1 \/in\.wav \/cycle\.wav 0\.2 0\.23\ncrystal rotate 2 \/cycle\.wav \/out\.wav \/vdat\.txt/);
      const pageOut = await page.evaluate(() => Array.from(CDP.page.result.bytes));
      const direct = await directChain(region);
      assert.ok(direct, 'direct chain wrote no output');
      assert.ok(dataOf(pageOut).equals(dataOf(direct)), 'page chain differs from the direct sfedit + crystal run');
    }
  }
};
