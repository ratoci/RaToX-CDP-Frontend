// TANGENT render scenarios, shared by the four TANGENT pages.
// The page renders a chain: tangent (→ multichannel mixfile), newmix multichan (→ 8-channel WAV).
// `direct` makes the reference with the same two programs in cdp-wasm under Node. afterRender checks the command,
// that the shown mixfile is CDP's own file from the direct run, and the ZIP: the mixfile names the sound files in the ZIP,
// named after the loaded files (render-src.wav = the page's source in the test harness).
const assert = require('node:assert/strict');
let reference = null;

async function direct(cdp, inputs, argv) {
  const t = await cdp.run('tangent', argv, {inputs, outputs: ['/out.mmx']});
  if (!t.outputs['/out.mmx']) throw Error('tangent failed: ' + (t.stderr + t.stdout).slice(-200));
  reference = new TextDecoder().decode(t.outputs['/out.mmx']);
  const n = await cdp.run('newmix', ['multichan', '/out.mmx', '/out.wav'], {inputs: {...inputs, '/out.mmx': t.outputs['/out.mmx']}, collect: [{prefix: '/out', ext: 'wav'}]});
  return n.outputs['/out.wav'];
}

// Entries of a stored (uncompressed) ZIP.
function unzip(bytes) {
  const b = Buffer.from(bytes), out = {};
  for (let p = 0; b.readUInt32LE(p) === 0x04034b50;) {
    const size = b.readUInt32LE(p + 18), nlen = b.readUInt16LE(p + 26), name = b.toString('utf8', p + 30, p + 30 + nlen);
    out[name] = b.subarray(p + 30 + nlen, p + 30 + nlen + size); p += 30 + nlen + size;
  }
  return out;
}

async function afterRender(page, sc) {
  const lines = (await page.textContent('#command')).split('\n');
  assert.ok(lines[0].startsWith('tangent '), 'command lacks the tangent step');
  assert.equal(lines[1], 'newmix multichan /out.mmx /out.wav', 'command lacks the newmix step');
  const shown = await page.textContent('#textOut');
  assert.equal(shown, reference, 'shown mixfile differs from CDP’s mixfile in the direct run');
  const zip = unzip(await page.evaluate(async () => Array.from(new Uint8Array(await CDP.page.module('tangentMix').zip().blob.arrayBuffer()))));
  const names = Object.keys(zip);
  assert.deepEqual(names.filter(n => n.endsWith('.wav')).sort(), sc.zipWavs.slice().sort(), 'sound files in the ZIP');
  const mix = names.find(n => n.endsWith('.mmx'));
  assert.ok(mix && mix.startsWith('render-src-tangent-'), 'mixfile name in the ZIP: ' + mix);
  const text = zip[mix].toString('utf8'), body = text.split('\n').slice(1).filter(Boolean);
  assert.equal(text.split('\n')[0], '8');
  assert.equal(body.length, reference.split('\n').slice(1).filter(Boolean).length, 'mixfile line count');
  for (const l of body) assert.ok(sc.zipWavs.includes(l.split(' ')[0]), 'mixfile names a sound not in the ZIP: ' + l);
  // the same lines apart from the names
  assert.deepEqual(body.map(l => l.split(' ').slice(1).join(' ')), reference.split('\n').slice(1).filter(Boolean).map(l => l.split(' ').slice(1).join(' ')));
  if (sc.listFile) assert.equal(zip['render-src-tangent-list-sounds.txt'].toString('utf8'), sc.listFile, 'renamed sound list');
  assert.match(zip['README.txt'].toString('utf8'), /newmix multichan render-src-tangent-\w+\.mmx/);
}

// Every scenario uses mono-b.wav (1.5 s) and dur 3 s unless it says otherwise, so that the 8-channel results stay short.
module.exports = {scenarios: list => ({program: 'tangent', wav: 'mono-b.wav', dataPanel: true, direct, afterRender,
  list: list.map(sc => ({...sc, parameters: {dur: 3, ...sc.parameters}}))})};
