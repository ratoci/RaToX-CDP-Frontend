// RTX Synfilt engine test. Usage: node library/tests/rtxsynfilt.js [--page]
// 1. The page's noise generator equals musl rand() (cdp-wasm's C library) after srand(seed).
// 2. With a desktop SYNFILT built from CDP8 dev/science/synfilt.c (set CDP_SYNFILT, or have synfilt on PATH or in
//    ~/cdpr8/_cdp/_cdprogs), render the same commands in CDP and in the engine with CDP's noise (glibc rand() for a
//    Linux build) and compare the signal before the tail sample by sample, at fixed Q values.
// 3. A Q curve gives the bandwidth of the fixed Q it passes through (measured in held sections).
// 4. Abrupt pitch changes: the coupled form gives no level spike; the direct form (CDP's) and CDP itself are measured.
// 5. --page: render in RTXSynfilt.html (Playwright) and check the WAV and the command the engine read.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {spawnSync} = require('node:child_process');
const ROOT = path.resolve(__dirname, '..', '..');

// The engine runs in the page; load it here with a stand-in for the page globals it touches.
global.window = global; global.CDP = {modules: {}, util: {cdpNumber: String}};
require(path.join(ROOT, 'library', 'defs', 'rtxsynfilt.js'));
const E = window.RTX_SYNFILT_ENGINE();

// glibc rand() (TYPE_3 additive feedback generator), the noise of a desktop Linux build of SYNFILT.
function glibcRand(seed) {
  const r = new Int32Array(34 + 1); let s = seed === 0 ? 1 : seed; r[0] = s;
  const out = [];
  const st = [s];
  for (let i = 1; i < 31; i++) { const hi = Math.trunc(st[i - 1] / 127773), lo = st[i - 1] % 127773; let w = 16807 * lo - 2836 * hi; if (w < 0) w += 2147483647; st.push(w); }
  for (let i = 31; i < 34; i++) st.push(st[i - 31]);
  const ring = st.map(v => v >>> 0); let k = 34;
  const next = () => { const v = (ring[k - 31] + ring[k - 3]) >>> 0; ring.push(v); k++; return v; };
  for (let i = 34; i < 344; i++) next();
  void r; void out;
  return () => (next() >>> 1) / 2147483647;
}

function nativeSynfilt() {
  const c = [process.env.CDP_SYNFILT, ...String(process.env.PATH).split(':').map(d => path.join(d, 'synfilt')), path.join(os.homedir(), 'cdpr8/_cdp/_cdprogs/synfilt')];
  return c.find(f => f && fs.existsSync(f));
}
function readWav(file) {
  const b = fs.readFileSync(file); let fmt, data;
  for (let p = 12; p + 8 <= b.length;) { const id = b.toString('latin1', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') fmt = b.subarray(p + 8, p + 8 + n); if (id === 'data') data = b.subarray(p + 8, p + 8 + n); p += 8 + n + (n & 1); }
  const format = fmt.readUInt16LE(0), chans = fmt.readUInt16LE(2), bits = fmt.readUInt16LE(14);
  const x = format === 3 ? new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))
    : Float32Array.from({length: data.length / 2}, (_, i) => data.readInt16LE(2 * i) / 32768);
  return {x, chans, bits};
}
function runCDP(bin, argv, tables) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rtxsynfilt-'));
  for (const [p, t] of Object.entries(tables)) fs.writeFileSync(path.join(dir, p.replace(/^\//, '')), t);
  const args = argv.slice(1).map(a => a === '/out.wav' ? '-fout.wav' : a.replace(/^\//, ''));
  const r = spawnSync(bin, ['synfilt', ...args], {cwd: dir, encoding: 'utf8', timeout: 120000});
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const w = readWav(path.join(dir, 'out.wav')); fs.rmSync(dir, {recursive: true}); return {...w, log: r.stdout};
}
// CDP restarts the generator with srand(seed) for each pass; the final pass uses the start of the sequence.
const render = (argv, tables, rtx = {}, noise) => E.render({...E.parse(argv, tables), tailMax: 30, ...rtx}, noise ? {noise} : {});
const db = v => 20 * Math.log10(v);
function residual(a, b, n0, n1) {
  let e = 0, s = 0; for (let i = n0; i < n1; i++) { e += (a[i] - b[i]) ** 2; s += b[i] ** 2; }
  return 10 * Math.log10(e / s);
}
// Fraction of the energy (one-sided, Hann window) within ±bw of frequency f, from the DFT bins near f and Parseval.
function bandEnergy(x, sr, t0, t1, f, bw) {
  const n0 = Math.round(t0 * sr), N = Math.round((t1 - t0) * sr), hann = i => .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let total = 0; for (let i = 0; i < N; i++) total += (x[n0 + i] * hann(i)) ** 2;
  let inside = 0;
  for (let k = Math.max(1, Math.ceil((f - bw) * N / sr)); k <= (f + bw) * N / sr; k++) {
    let re = 0, im = 0; const w = 2 * Math.PI * k / N;
    for (let i = 0; i < N; i++) { const v = x[n0 + i] * hann(i); re += v * Math.cos(w * i); im -= v * Math.sin(w * i); }
    inside += re * re + im * im;
  }
  return inside / (N * total / 2);
}
// Level after abrupt changes. Narrow-band noise has a strongly fluctuating envelope, so the level is the mean power
// over renders with different seeds, in 5 ms windows. Returns the largest level within 0.3 s after each change,
// relative to the larger of the two neighbouring held levels (mean over the second half of each section), in dB.
function overshoot(xs, sr, sections) {
  const w = Math.round(.005 * sr), power = t => { const n = Math.round(t * sr); let s = 0; for (const x of xs) for (let i = 0; i < w; i++) s += (x[n + i] || 0) ** 2; return s / w / xs.length; };
  const held = sections.map(([t0, t1]) => { let s = 0, k = 0; for (let t = (t0 + t1) / 2; t + .005 < t1; t += .005) { s += power(t); k++; } return s / k; });
  let worst = -Infinity;
  for (let k = 1; k < sections.length; k++) {
    const ref = Math.max(held[k - 1], held[k]);
    for (let t = sections[k][0]; t < sections[k][0] + .3 && t + .005 < sections[k][1]; t += .0025) worst = Math.max(worst, 10 * Math.log10(power(t) / ref));
  }
  return worst;
}

let failures = 0;
function check(name, fn) {
  try { const note = fn(); console.log('ok   ' + name + (note ? ' · ' + note : '')); }
  catch (e) { failures++; console.log('FAIL ' + name + '\n     ' + e.message.split('\n').join('\n     ')); }
}

check('noise generator equals musl rand() after srand(seed)', () => {
  for (const seed of [0, 1, 17, 32767]) {
    const r = E.muslRand(seed); let s = BigInt.asUintN(64, BigInt(seed) - 1n);
    for (let i = 0; i < 1000; i++) {
      s = BigInt.asUintN(64, 6364136223846793005n * s + 1n);
      assert.equal(r(), Number(s >> 33n) / 2147483647, 'seed ' + seed + ' value ' + i);
    }
  }
});

const pitch = (rows) => ({'/pitch.txt': rows.map(r => r.join(' ')).join('\n') + '\n'});
const bin = nativeSynfilt();
if (!bin) console.log('skip desktop SYNFILT comparison: no synfilt binary (set CDP_SYNFILT)');
else {
  console.log('desktop SYNFILT: ' + bin);
  // CDP runs the filter three or four times (level-analysis passes, then the render) and does not clear the filter
  // state between passes, so the comparison starts once the state left by the earlier pass has decayed below
  // -100 dB (skip, from r = exp(-w/2Q)) and fits one gain factor. CDP processes 262144-sample buffers. In the buffer
  // that holds the end of the data it can fade the signal (SYNFILT-006) and a one-buffer file gets a wrong start
  // fade and no end fade (SYNFILT-005), so each scenario is longer than one buffer and only the first buffer is compared.
  const BUF = 262144;
  const cases = [
    {name: 'mode 1, MIDI 60, Q 20', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '20', '1', '-6', '1'], tables: pitch([[0, 60], [7, 60]])},
    {name: 'mode 1, MIDI 57, Q 120, double filtering', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '120', '1', '-6', '5', '-d'], tables: pitch([[0, 57], [7, 57]])},
    {name: 'mode 1, gliding pitch 48 to 72, Q 60', changing: true, argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '60', '1', '-6', '3'], tables: pitch([[0, 48], [7, 72]])},
    {name: 'mode 1, stereo, 48 kHz, Q 2', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '48000', '2', '2', '1', '-6', '2'], tables: pitch([[0, 67], [4, 67]])},
    {name: 'mode 2, chord with level changes, Q 100', changing: true, argv: ['synfilt', '2', '/out.wav', '/bank.txt', '44100', '1', '100', '1', '-6', '4'], tables: {'/bank.txt': '0 60 1 64 .5 67 -6dB\n2 60 .2 64 1 67 -6dB\n4 60 .2 64 1 67 -20dB\n7 60 1 64 1 67 1\n'}},
    // SYNFILT-004: CDP's effective rolloff is +10^(R/20) dB per harmonic; the engine is given that value.
    {name: 'mode 1, 4 harmonics, rolloff -12 dB (CDP plays +0.25 dB per harmonic, SYNFILT-004)', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '80', '4', '-12', '1'], tables: pitch([[0, 50], [7, 50]]),
      engineRolloff: Math.pow(10, -12 / 20)}
  ];
  for (const c of cases) {
    check((c.changing ? 'close to CDP with changing values · ' : 'matches CDP at fixed values · ') + c.name, () => {
      const cdp = runCDP(bin, c.argv, c.tables);
      const spec = E.parse(c.argv, c.tables), chans = spec.chans, sr = spec.sr;
      const lowest = Math.min(...spec.lines.flatMap(([, p]) => p.map(([m]) => 440 * Math.pow(2, (m - 69) / 12))));
      const Q = spec.q[0][1], decay = 2 * Math.PI * lowest / sr / (2 * Q), skip = Math.ceil(11.5 / decay * (spec.double ? 1.6 : 1));
      const results = ['direct', 'coupled'].map(structure => {
        const r = E.render({...spec, ...(c.engineRolloff ? {rolloff: c.engineRolloff} : {}), tailMax: 30, structure}, {noise: glibcRand(spec.seed)});
        const n0 = skip * chans, n1 = Math.min(BUF, (r.body - Math.round(.015 * sr)) * chans);
        assert(n1 - n0 > .5 * sr * chans, 'scenario too short to compare after ' + (skip / sr).toFixed(2) + ' s');
        let ab = 0, bb = 0; for (let i = n0; i < n1; i++) { ab += r.samples[i] * cdp.x[i]; bb += r.samples[i] ** 2; }
        const gain = ab / bb, scaled = r.samples.map(v => v * gain);
        return [residual(scaled, cdp.x, n0, n1), db(gain)];
      });
      // Fixed values: the same samples to float precision. Changing values: CDP steps pitch and level every 128
      // samples, the engine interpolates per sample, so a small difference remains.
      const limit = c.changing ? -25 : -100;
      assert(results.every(v => v[0] < limit), 'residual (direct, coupled) ' + results.map(v => v[0].toFixed(1)).join(', ') + ' dB, expected below ' + limit + ' dB');
      return 'from ' + (skip / sr).toFixed(2) + ' s · residual direct ' + results[0][0].toFixed(1) + ' dB, coupled ' + results[1][0].toFixed(1) + ' dB · CDP level ' + results[1][1].toFixed(2) + ' dB';
    });
  }
  check('SYNFILT-004: with rolloff -96 dB CDP still plays the 2nd harmonic at the level of the 1st', () => {
    const argv = ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '200', '2', '-96', '1'], tables = pitch([[0, 48], [7, 48]]);
    const f = 440 * Math.pow(2, (48 - 69) / 12), ratio = x => 10 * Math.log10(bandEnergy(x, 44100, 2, 5, 2 * f, 10) / bandEnergy(x, 44100, 2, 5, f, 10));
    const cdp = ratio(runCDP(bin, argv, tables).x);
    const spec = E.parse(argv, tables), noise = () => glibcRand(1);
    const equal = ratio(E.render({...spec, rolloff: Math.pow(10, -96 / 20), tailMax: 5}, {noise: noise()}).samples);
    const rtx = ratio(E.render({...spec, tailMax: 5}, {noise: noise()}).samples);
    assert(Math.abs(cdp - equal) < 1 && rtx < -30, 'CDP ' + cdp.toFixed(1) + ', RTX at CDP\'s effective rolloff ' + equal.toFixed(1) + ', RTX ' + rtx.toFixed(1));
    return '2nd harmonic energy relative to the 1st: CDP ' + cdp.toFixed(1) + ' dB, RTX with CDP’s effective rolloff (+0.00002 dB) ' + equal.toFixed(1) + ' dB, RTX ' + rtx.toFixed(1) + ' dB';
  });
}

// SYNFILT-005: the start fade continues from its last value in each pass, so the render starts at 2 to 3 times the
// level. SYNFILT-006: a file that fits in one 262144-sample buffer is treated as tail from its first sample, so the
// tail fade can fade the whole body away.
if (bin) check('SYNFILT-005 and SYNFILT-006 in CDP: a one-buffer file starts loud and is faded from the start', () => {
  const argv = ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '2', '1', '-6', '1'], x = runCDP(bin, argv, pitch([[0, 67], [1, 67]])).x;
  const rms = (t0, t1) => { let s = 0; const a = Math.round(t0 * 44100), b = Math.round(t1 * 44100); for (let i = a; i < b; i++) s += (x[i] || 0) ** 2; return Math.sqrt(s / (b - a)) + 1e-12; };
  const start = db(rms(0, .015) / rms(.015, .03)), body = db(rms(.4, .9) / rms(.02, .1));
  assert(start > 3 && body < -20, 'start ' + start.toFixed(1) + ', body ' + body.toFixed(1));
  const r = render(argv, pitch([[0, 67], [1, 67]])).samples, x2 = x; void x2;
  return 'CDP, 1 s at Q 2: first 15 ms ' + start.toFixed(1) + ' dB above the next 15 ms; 0.4–0.9 s ' + body.toFixed(1) + ' dB below 0.02–0.1 s; output ' + (x.length / 44100).toFixed(2) + ' s for 1 s of data. RTX: ' + (r.length / 44100).toFixed(2) + ' s';
});

check('Q curve: held sections have the bandwidth of the same fixed Q', () => {
  const argv = q => ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', q, '1', '-6', '1'];
  const tables = {...pitch([[0, 57], [2, 57]]), '/Q.txt': '0 5\n.6 5\n.9 200\n1.4 200\n'};
  const curve = render(argv('/Q.txt'), tables).samples, f = 220;
  const at = (x, t0, t1) => bandEnergy(x, 44100, t0, t1, f, 6);
  const q5 = render(argv('5'), tables).samples, q200 = render(argv('200'), tables).samples;
  const a = [at(curve, .1, .55), at(q5, .1, .55)], b = [at(curve, 1.0, 1.4), at(q200, 1.0, 1.4)];
  assert(Math.abs(db(a[0] / a[1])) < 1.5 && Math.abs(db(b[0] / b[1])) < 1.5, 'band energy curve/fixed: Q 5 ' + a.map(v => v.toFixed(3)) + ', Q 200 ' + b.map(v => v.toFixed(3)));
  assert(b[0] > 2 * a[0], 'Q 200 section narrower than Q 5 section');
  return 'energy within ±6 Hz: Q 5 section ' + a[0].toFixed(3) + ' (fixed ' + a[1].toFixed(3) + '), Q 200 section ' + b[0].toFixed(3) + ' (fixed ' + b[1].toFixed(3) + ')';
});

const jumpCases = [
  {name: 'pitch jumps (Q 200)', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '200', '1', '-6', '1'],
    tables: pitch([[0, 84], [1, 84], [1.0005, 48], [2, 48], [2.0005, 84], [3, 84], [3.0005, 52], [4, 52]]), sections: [[.2, 1], [1, 2], [2, 3], [3, 4]]},
  {name: 'pitch jumps, double filtering (Q 150)', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '150', '1', '-6', '1', '-d'],
    tables: pitch([[0, 84], [.6, 84], [.6005, 36], [1.4, 36], [1.4005, 84], [2, 84]]), sections: [[.1, .6], [.6, 1.4], [1.4, 2]]},
  {name: 'Q jumps 1000 to 2 to 1000 within 1 ms', argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '/Q.txt', '1', '-6', '1'],
    tables: {...pitch([[0, 72], [4, 72]]), '/Q.txt': '0 1000\n2 1000\n2.001 2\n3 2\n3.001 1000\n'}, sections: [[1, 2], [2, 3], [3, 4]]}];
const SEEDS = Array.from({length: 24}, (_, i) => String(i + 1));
const withSeed = (argv, seed) => argv.map((a, i) => i === 9 ? seed : a);
// Normalise each render to its first held section, so the seeds weigh alike and CDP's normalisation drops out.
function levelled(x, sr, [t0, t1]) { let s = 0; const a = Math.round(t0 * sr), b = Math.round(t1 * sr); for (let i = a; i < b; i++) s += x[i] ** 2; const g = 1 / Math.sqrt(s / (b - a)); return x.map(v => v * g); }
for (const c of jumpCases) check('abrupt changes, no level spike in the coupled form · ' + c.name, () => {
  const set = fn => SEEDS.map(seed => levelled(fn(withSeed(c.argv, seed)), 44100, c.sections[0]));
  const s = [overshoot(set(a => render(a, c.tables).samples), 44100, c.sections), overshoot(set(a => render(a, c.tables, {structure: 'direct'}).samples), 44100, c.sections)];
  let note = 'largest level within 0.3 s of a change, above the louder held level (mean of ' + SEEDS.length + ' seeds): coupled ' + s[0].toFixed(1) + ' dB, direct ' + s[1].toFixed(1) + ' dB';
  if (bin) note += ', CDP ' + overshoot(set(a => runCDP(bin, a, c.tables).x), 44100, c.sections).toFixed(1) + ' dB';
  assert(s[0] < 2, note);
  return note;
});

check('fixed gain + limiter keeps peaks at or below 0.98', () => {
  const argv = ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '2', '100', '3', '-3', '1', '-d'];
  const r = render(argv, pitch([[0, 50], [1, 62]]), {level: 'limit', gainDb: 48});
  let peak = 0; for (const v of r.samples) peak = Math.max(peak, Math.abs(v));
  assert(peak <= .98 + 1e-6 && r.limited > 0, 'peak ' + peak);
  return 'peak ' + peak.toFixed(4) + ', limiter active on ' + r.limited + ' frames';
});

check('high harmonics above 0.48 × sample rate are muted, not an error', () => {
  const r = render(['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '30', '40', '-1', '1'], pitch([[0, 84], [.3, 84]]));
  assert(r.samples.every(Number.isFinite) && r.filters === 40);
});

check('tail: stops below -96 dB, or fades at the maximum', () => {
  const tables = pitch([[0, 40], [.3, 40]]);
  const long = render(['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '10000', '1', '-6', '1'], tables, {tailMax: 2});
  assert(long.tailCut && long.frames === long.body + 2 * 44100 && Math.abs(long.samples.at(-1)) < 1e-6, 'cut tail');
  const short = render(['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '5', '1', '-6', '1'], tables, {tailMax: 2});
  assert(!short.tailCut && short.frames < short.body + 44100, 'short tail ' + (short.frames - short.body));
  return 'Q 5 tail ' + ((short.frames - short.body) / 44100).toFixed(3) + ' s';
});

(async () => {
  if (process.argv.includes('--page')) {
    const {chromium} = require('playwright');
    const browser = await chromium.launch(), ctx = await browser.newContext();
    await ctx.route('http://localhost:8765/**', route => {
      const file = path.join(ROOT, 'library', new URL(route.request().url()).pathname.slice(1));
      if (!fs.existsSync(file)) return route.fulfill({status: 404, body: 'missing'});
      route.fulfill({body: fs.readFileSync(file), contentType: file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript'});
    });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [name, setup] of [['mode 1 default', null], ['mode 2 bank, double, fixed gain', async () => {
      await page.selectOption('#mode', '2'); await page.check('#f-double'); await page.selectOption('#f-level', '1');
    }]]) {
      await page.goto('http://localhost:8765/RTXSynfilt.html');
      await page.waitForFunction(() => window.CDP?.page);
      if (setup) await setup();
      await page.click('#render');
      await page.waitForFunction(() => /Rendered|failed/.test(document.querySelector('#status').textContent), null, {timeout: 60000});
      const status = await page.textContent('#status'), command = await page.textContent('#command');
      const info = await page.evaluate(() => ({d: CDP.page.result?.d, ch: CDP.page.result?.channels, title: document.title}));
      check('page · ' + name, () => {
        assert.deepEqual(errors, []);
        assert.match(status, /^Rendered · /, status);
        assert.match(command, /^RTX Synfilt · rendered in the page/);
        assert(info.d > .5, 'duration ' + info.d);
        assert.equal(info.title, 'RTX SYNFILT · CDP Toolbox');
        return status;
      });
    }
    await browser.close();
  }
  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
