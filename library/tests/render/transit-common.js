// TRANSIT render scenarios, shared by the six TRANSIT pages.
// The page renders a chain: preparation steps (modify speed 2, filter lohi 1), transit (→ mixfile), newmix multichan.
// `direct` makes the reference with the same chain in cdp-wasm under Node, from the scenario's own list of
// preparation steps (written out by hand, not taken from the page). The TRANSIT-002 repair (missing input channel
// count) is applied here independently. afterRender checks that the page's command lists the same steps, that CDP's
// mixfile matches the page's preview, and any scenario-specific editor facts.
const assert = require('node:assert/strict');

const speed = (out, st) => ({prog: 'modify', argv: ['speed', '2', '/in.wav', out, String(st)], out});
const lohi = (from, out) => ({prog: 'filter', argv: ['lohi', '1', from, out, '-60', '1000', '1500'], out});

async function direct(cdp, inputs, argv, sc) {
  const files = {...inputs};
  for (const s of sc.prep || []) {
    const r = await cdp.run(s.prog, s.argv, {inputs: files, collect: [{prefix: s.out.slice(0, -4), ext: 'wav'}]});
    if (!r.outputs[s.out]) throw Error(s.prog + ' failed: ' + (r.stderr + r.stdout).slice(-200));
    files[s.out] = r.outputs[s.out];
  }
  const t = await cdp.run('transit', argv, {inputs: files, outputs: ['/out.mmx']});
  if (!t.outputs['/out.mmx']) throw Error('transit failed: ' + (t.stderr + t.stdout).slice(-200));
  let mmx = new TextDecoder().decode(t.outputs['/out.mmx']);
  const short = mmx.split('\n').filter(l => /^\S+ \S+ \d+:/.test(l)).length;
  if (sc.repaired !== undefined) assert.equal(short, sc.repaired, 'lines without a channel count (TRANSIT-002)');
  mmx = mmx.split('\n').map(l => /^\S+ \S+ \d+:/.test(l) ? l.replace(/^(\S+ \S+) /, '$1 1 ') : l).join('\n');
  const n = await cdp.run('newmix', ['multichan', '/out.mmx', '/out.wav'], {inputs: {...files, '/out.mmx': new TextEncoder().encode(mmx)}, collect: [{prefix: '/out', ext: 'wav'}]});
  return n.outputs['/out.wav'];
}

async function afterRender(page, sc) {
  const command = await page.evaluate(() => document.getElementById('command').textContent);
  const lines = command.split('\n');
  for (const s of sc.prep || []) assert.ok(lines.includes(s.prog + ' ' + s.argv.join(' ')), 'command lacks: ' + s.prog + ' ' + s.argv.join(' '));
  assert.ok(lines.includes('newmix multichan /out.mmx /out.wav'), 'command lacks the newmix step');
  assert.match(await page.textContent('#trmixMsg'), /identical to the preview|matches the preview/, 'CDP’s mixfile differs from the page preview');
  const summary = await page.textContent('#trsummary');
  if (sc.summary) assert.match(summary, sc.summary);
  if (sc.events !== undefined) assert.equal(await page.evaluate(() => CDP.page.module('transit').model.events.length), sc.events, 'event count');
}

// Every scenario uses mono-b.wav (1.5 s) and dur 3 s unless it says otherwise, so that the 8-channel results stay short.
// interactions: {scenario name: async page => …}, run after the render checks (functions cannot travel in a scenario).
module.exports = {speed, lohi, scenarios: (list, interactions = {}) => ({program: 'transit', wav: 'mono-b.wav', direct,
  afterRender: async (page, sc) => { await afterRender(page, sc); await interactions[sc.name]?.(page); },
  list: list.map(sc => ({...sc, parameters: {dur: 3, ...sc.parameters}}))})};
