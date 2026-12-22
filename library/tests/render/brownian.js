// BROWNIAN MOTION render scenarios.
// `direct` makes the reference with the same chain in cdp-wasm under Node: optional sfedit zcut, brownian motion, and
// the BROWNIAN-003 trim (partial frame at the end of the data chunk), written here independently of the page.
// afterRender checks the page's computed walk against the rendered file: the output ends exactly where the last event
// written ends (start frame + event length), so the event times, and in mode 2 the last pitch, must match CDP's.
const assert = require('node:assert/strict');

function trim(bytes) {
  const b = Buffer.from(bytes); let align = 0;
  for (let p = 12; p + 8 <= b.length;) {
    const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') align = b.readUInt16LE(p + 20);
    if (id === 'data') { const kept = size - size % align, out = Buffer.from(b.subarray(0, p + 8 + kept)); out.writeUInt32LE(kept, p + 4); out.writeUInt32LE(out.length - 8, 4); return {out, extra: size % align}; }
    p += 8 + size + (size & 1);
  }
  throw Error('no data chunk');
}
async function direct(cdp, inputs, argv, sc) {
  const files = {...inputs};
  if (sc.zcut) {
    const z = await cdp.run('sfedit', ['zcut', '1', '/in.wav', '/cycle.wav', ...sc.zcut.map(String)], {inputs: files, collect: [{prefix: '/cycle', ext: 'wav'}]});
    if (!z.outputs['/cycle.wav']) throw Error('zcut failed: ' + (z.stderr + z.stdout).slice(-200));
    files['/cycle.wav'] = z.outputs['/cycle.wav']; delete files['/in.wav'];
  }
  const r = await cdp.run('brownian', argv, {inputs: files, collect: [{prefix: '/out', ext: 'wav'}]});
  if (!r.outputs['/out.wav']) throw Error('brownian failed: ' + (r.stderr + r.stdout).slice(-300));
  const {out, extra} = trim(r.outputs['/out.wav']);
  if (sc.partial !== undefined) assert.equal(extra > 0, sc.partial, 'partial frame in CDP’s output (BROWNIAN-003)');
  return out;
}

async function afterRender(page, sc) {
  const r = await page.evaluate(() => {
    const w = CDP.util.parseWave(CDP.page.result.bytes, true, true), m = CDP.page.module('brownian').model, last = m.events.at(-1);
    return {frames: w.pcm[0].length, channels: w.pcm.length, rate: w.rate, n: m.events.length, why: m.end.why, last: {t: last.t, len: last.len, pos: last.pos}, off: m.events.filter(e => e.pos < 0).length, command: document.getElementById('command').textContent};
  });
  // CDP's last write ends at (start frame · N + left channel + length · N) samples; trimmed to whole frames (BROWNIAN-003).
  // A negative left channel (a position off a line, BROWNIAN-006) ends one frame earlier.
  const N = r.channels, expected = Math.floor((Math.round(r.last.t * r.rate) * N + (N > 1 ? Math.floor(r.last.pos) : 0) + r.last.len * N) / N);
  assert.equal(r.frames, expected, 'output frames: CDP ' + r.frames + ', computed walk ' + expected + ' (' + r.n + ' events)');
  if (sc.channels) assert.equal(r.channels, sc.channels, 'channels');
  if (sc.events !== undefined) assert.equal(r.n, sc.events, 'event count');
  if (sc.why) assert.equal(r.why, sc.why, 'end of the walk');
  if (sc.offLine) assert.ok(r.off > 0, 'events off the line (BROWNIAN-006)');
  if (sc.pairs) {
    // Events with 60 ms of silence around them: the two loudest channels must be the computed speaker pair.
    const bad = await page.evaluate(() => {
      const w = CDP.util.parseWave(CDP.page.result.bytes, true, true), ev = CDP.page.module('brownian').model.events, N = w.pcm.length, out = [];
      let checked = 0;
      ev.forEach((e, i) => {
        const prevEnd = i ? ev[i - 1].t + ev[i - 1].len / w.rate : -1, next = ev[i + 1]?.t ?? Infinity, end = e.t + e.len / w.rate;
        if (e.t - prevEnd < .06 || next - end < .06) return;
        const a = Math.round(e.t * w.rate), b = a + e.len, rms = w.pcm.map(c => { let s = 0; for (let f = a; f < b; f++) s += c[f] * c[f]; return s; });
        const left = ((Math.floor(e.pos) % N) + N) % N, frac = e.pos - Math.floor(e.pos), pair = [left, (left + 1) % N];
        const loud = rms.map((v, k) => [v, k]).sort((x, y) => y[0] - x[0]), top = frac < .1 || frac > .9 ? [loud[0][1]] : [loud[0][1], loud[1][1]];
        checked++; if (!top.every(k => pair.includes(k))) out.push(i + ': pair ' + pair + ', loudest ' + top);
      });
      return {checked, out};
    });
    assert.ok(bad.checked >= sc.pairs, 'only ' + bad.checked + ' isolated events');
    assert.deepEqual(bad.out, [], 'speaker pairs differ from the computed walk');
  }
  if (sc.zcut) assert.match(r.command, new RegExp('^sfedit zcut 1 /in\\.wav /cycle\\.wav ' + sc.zcut.join(' ') + '$', 'm'), 'zcut step in the command');
  if (sc.graphHeight) {
    const heights = () => page.evaluate(() => [...document.querySelectorAll('#mainlanes canvas.lane')].map(c => c.clientHeight).filter(Boolean));
    let hs = await heights();
    assert.ok(hs.length && hs.every(h => h === sc.graphHeight), 'lane heights after preset load: ' + hs);
    // Drag the first grip down by 60 px: every lane follows, and the preset keeps the new height.
    await page.locator('.lanegrip').first().scrollIntoViewIfNeeded();
    const box = await page.locator('.lanegrip').first().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 4); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + 64, {steps: 4}); await page.mouse.up();
    hs = await heights();
    assert.ok(hs.every(h => h === sc.graphHeight + 60), 'lane heights after drag: ' + hs);
    assert.equal(await page.evaluate(() => CDP.page.preset().automation.graphHeight), sc.graphHeight + 60, 'graphHeight in the preset');
    await page.locator('.lanegrip').first().dblclick();
    assert.equal(await page.evaluate(() => 'graphHeight' in CDP.page.preset().automation), false, 'double-click returns to the default height');
  }
  if (sc.gallery) {
    await page.locator('#brgallery > summary').click();
    await page.waitForFunction(() => document.querySelectorAll('#brthumbs button').length === 12, null, {timeout: 10000});
    await page.locator('#brthumbs button').nth(2).click();
    const seed = await page.evaluate(() => CDP.page.preset().parameters.seed);
    assert.equal(seed, sc.gallery, 'seed picked from the gallery');
  }
}

const P = (o = {}) => ({dur: 3, ...o});
module.exports = {
  program: 'brownian', wav: 'cycle-100.wav', direct, afterRender,
  list: [
    {name: 'mode 1, 8 channels in a circle: the computed walk ends where CDP’s output ends', mode: 1, duration: 3, automation: {tick: {value: .1}}, parameters: P(), channels: 8,
      argv: ['motion', '1', '/in.wav', '/out.wav', '8', '3', '0.02', '0.5', '48', '72', '60', '1', '0.5', '0.0625', '0.1', '1', '-a0', '-m0', '-s1', '-d1']},
    {name: 'mode 1, large steps, seed 7, speakers in a line (-l)', mode: 1, duration: 3, automation: {tick: {value: .1}}, parameters: P({seed: 7, linear: true, chans: 6}),
      automation: {step: {value: 6}, sstep: {value: 1}}, channels: 6, offLine: true},
    {name: 'mode 1, isolated events: each one sounds on its computed speaker pair', mode: 1, duration: 4, automation: {tick: {value: .25}, dec: {value: .03}, sstep: {value: 1}}, parameters: P({seed: 9, dur: 4}), channels: 8, pairs: 5},
    {name: 'mode 1, mono output', mode: 1, duration: 2, automation: {tick: {value: .1}}, parameters: P({chans: 1}), channels: 1},
    {name: 'level walk with a floor: arange 6 dB, minamp 18 dB', mode: 1, duration: 3, parameters: P({seed: 3}), automation: {tick: {value: .1}, arange: {value: 6}, minamp: {value: 18}}, channels: 8},
    {name: 'without minamp the stream stops at −96 dB', mode: 1, duration: 20, parameters: P({seed: 5, chans: 4}), automation: {tick: {value: .05}, arange: {value: 40}, dec: {value: .05}}, why: 'silent'},
    {name: 'pitch corridor as curves (plo and phi move)', mode: 1, duration: 3, automation: {tick: {value: .1}}, parameters: P({seed: 11, chans: 4}),
      automation: {plo: {curve: true, points: [[0, 50], [3, 70]]}, phi: {curve: true, points: [[0, 74], [3, 90]]}, step: {value: 3}}},
    {name: 'mode 1, a region of a longer file as the cycle (sfedit zcut)', mode: 1, duration: 3, wav: 'mono-a.wav', automation: {tick: {value: .1}}, parameters: P({chans: 4}),
      preset: {brownian: {src: 1, region: [0.5, 0.51], display: 'Time'}}, zcut: [0.5, 0.51]},
    {name: 'mode 2, the whole source transposed, stereo (line forced)', mode: 2, duration: 3, wav: 'mono-b.wav', automation: {tick: {value: .3}}, parameters: P({chans: 2}), channels: 2},
    {name: 'curve lanes: height from the preset, drag the grip, double-click resets', mode: 1, duration: 2, automation: {tick: {value: .1}}, parameters: P({chans: 4}), timeline: {graphHeight: 220}, graphHeight: 220},
    {name: 'seed gallery: a thumbnail sets the seed', mode: 1, duration: 2, automation: {tick: {value: .1}}, parameters: P({seed: 20, chans: 4}), gallery: 17},
    {name: 'a pitch range narrower than step is refused (BROWNIAN-001)', mode: 1, duration: 3, parameters: P({pstart: 60}), automation: {plo: {value: 60}, phi: {value: 61}, step: {value: 2}}, problem: /range too narrow/},
    {name: 'pstart outside plo–phi is refused', mode: 1, duration: 3, parameters: P({pstart: 80}), problem: /pstart/},
    {name: 'mode 2: a plo curve below its start is refused (BROWNIAN-004)', mode: 2, duration: 3, wav: 'mono-b.wav', automation: {tick: {value: .1}}, parameters: P(),
      automation: {plo: {curve: true, points: [[0, 50], [3, 40]]}}, problem: /sizes its event buffer from that value/},
    {name: 'dur shorter than the source is refused', mode: 2, duration: 1, wav: 'mono-b.wav', parameters: P({dur: 1}), problem: /at least the length of the source/}
  ]
};
