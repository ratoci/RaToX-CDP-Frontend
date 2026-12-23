// RTX MORPH WORKSPACE · RTX tool: prepares two sounds and morphs them, all on this page.
// Not a single CDP process. Every change to a sound is a CDP command (CDP.batch; reverb, a standalone engine, through the
// small worker below, so the shared library stays unchanged):
//   mix to mono        housekeep chans 4 in out
//   transpose (tape)   modify speed 2 in out semitones
//   transpose (spec.)  pvoc anal 1 in a.ana -c1024 -o3 · repitch transpose 3 a.ana b.ana semitones · pvoc synth b.ana out
//   cut                sfedit cut 1 in out start end -wsplice
//   silence at start   sfedit insil 1 in out 0 dur -w0
//   silence at end     silend silend 1 in out dur
//   reverb             reverb -c1 -f in out rgain mix rvbtime absorb lpfreq trtime
//   sample rate        housekeep respec 1 in out rate
//   morph              [modify loudness 1 in -fout 1 when the sample types differ] · pvoc anal 1 (both) ·
//                      morph morph 1-2 A.ana B.ana out.ana as ae fs fe expa expf -sstagger · pvoc synth
// Morph rules (interpolation curve, CDP's checks) as in defs/morphmorph.js (CDP8 dev/morph/morph.c).
// Analysis and display are own DSP: pitch detectors from wavetable/dsp.js (WT.trackPitch, WT.trackPartial, WT.trackManual,
// as in RTX Cycles+), STFT sonogram and the instant spectrum. The instant spectrum is drawn on one frequency axis for both
// sounds, so that RTX MORPH WORKSPACE+ can later add range handles (stretch/compress a band) to the same plot.
(() => {
  const $ = id => document.getElementById(id);
  const {el, parseWave, download, zipFiles} = CDP.util;
  const COL = ['#0b7a8f', '#c2581b', '#5a4a9a'], NAME = ['A', 'B', 'R'];
  const status = t => { $('status').textContent = t; };
  const st = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2);

  // ------------------------------------------------------------ one sound
  const S = [0, 1].map(i => ({i, name: '', bytes: null, w: null, track: null, f: 0, sel: null, cursor: 0, steps: [], sono: null, n: 0, busy: false}));
  const stem = s => s.name.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_') || NAME[s.i];
  const file = (s, n) => NAME[s.i] + '-' + stem(s) + (n ? '-' + n : '') + '.wav';   // script names: A-name.wav, A-name-1.wav …

  // Builds the panel of one sound: loading, sonogram, editing steps and undo.
  function panel(s) {
    const sec = $(s.i ? 'sndB' : 'sndA'), k = NAME[s.i];
    const input = el('input', {type: 'file', id: 'file' + k, accept: '.wav,.wave,audio/wav,.ana,.pvx', 'aria-label': 'WAV or analysis file for sound ' + k});
    input.onchange = async () => { const f = input.files[0]; input.value = ''; if (f) load(s, new Uint8Array(await f.arrayBuffer()), f.name); };
    const test = el('select', {id: 'test' + k, 'aria-label': 'Test sound ' + k}, new Option('Test sound…', ''),
      ...['bellae48.wav', 'vox01.wav', 'vox01-low.wav'].map(n => new Option(n, n)));
    test.onchange = async () => { const n = test.value; test.value = ''; if (n) load(s, new Uint8Array(await (await fetch('test-sounds/' + n)).arrayBuffer()), n); };
    const num = (id, value, min, max, step, label) => el('label', {}, label, el('input', {type: 'number', id: id + k, value, min, max, step}));
    const btn = (id, text, fn) => { const b = el('button', {type: 'button', id: id + k, text}); b.onclick = fn; return b; };
    sec.append(
      el('div', {class: 'head'}, el('h2', {}, el('span', {class: 'tag-' + k.toLowerCase(), text: 'Sound ' + k}))),
      el('div', {class: 'mw-row'}, el('label', {class: 'button'}, 'Choose WAV or .ana/.pvx', input), test,
        el('span', {class: 'readout', id: 'info' + k, text: 'none'})),
      el('canvas', {id: 'wave' + k, class: 'canvas wave'}),
      el('canvas', {id: 'sono' + k, class: 'canvas sono', tabindex: '0'}),
      el('div', {class: 'mw-row'},
        btn('playAll', 'Play all', () => play(s, false)), btn('playSel', 'Play selection', () => play(s, true)), btn('stop', 'Stop', stop),
        el('span', {class: 'readout', id: 'meas' + k}),
        el('label', {id: 'manualBox' + k, hidden: true}, 'Manual frequency', el('input', {type: 'number', id: 'manual' + k, value: 220, min: 20, max: 8000, step: .1}), 'Hz')),
      el('fieldset', {class: 'mw'}, el('legend', {text: 'Edit (CDP)'}),
        el('div', {class: 'mw-row'},
          btn('cut', 'Cut to selection', () => cut(s)),
          num('splice', 15, 0, 5000, 1, 'Splice (-w splice, 0–5000 ms) '),
          btn('silS', 'Add silence at start', () => silence(s, 'start')), btn('silE', 'Add silence at end', () => silence(s, 'end')),
          num('sil', .5, .001, 60, .1, 'Silence (s) ')),
        el('div', {class: 'mw-row'},
          btn('rvb', 'Add reverb', () => reverb(s)),
          num('rvbTime', 1.5, .01, 60, .1, 'Decay to −60 dB (rvbtime, above 0 s) '),
          num('rvbMix', .4, 0, .99, .05, 'Dry proportion (mix, 0 to below 1) '),
          num('rvbGain', .5, 0, 1, .05, 'Reverb level (rgain, 0–1) '),
          num('rvbTail', 1, 0, 60, .1, 'Tail (trtime, 0 s or more) ')),
        el('div', {class: 'mw-row'}, btn('undo', 'Undo last step', () => undo(s)), btn('dl', 'Download this sound', () => s.bytes && download(file(s, s.steps.length), s.bytes, 'audio/wav')))),
      el('ol', {class: 'hist', id: 'hist' + k}));
    $('manual' + k).onchange = () => analyse(s);
    const c = $('sono' + k);
    let down = null;
    c.onpointerdown = e => { if (!s.w) return; c.setPointerCapture(e.pointerId); down = {x: e.offsetX, t: tAt(s, c, e.offsetX)}; };
    c.onpointermove = e => { if (!down) return; if (Math.abs(e.offsetX - down.x) > 3) { const t = tAt(s, c, e.offsetX); s.sel = [Math.min(t, down.t), Math.max(t, down.t)]; draw(s); } };
    // A click sets the cursor; a drag leaves a selection. Both update the measured pitch and the spectrum.
    c.onpointerup = e => {
      if (!down) return;
      if (Math.abs(e.offsetX - down.x) <= 3) s.cursor = down.t; else s.cursor = s.sel[0];
      down = null; measure(s); draw(s); drawSpec();
    };
    c.ondblclick = () => { s.sel = null; measure(s); draw(s); };
    new ResizeObserver(() => draw(s)).observe(c);
  }
  const tAt = (s, c, x) => Math.max(0, Math.min(s.w.d, x / c.clientWidth * s.w.d));

  // ------------------------------------------------------------ standalone CDP engine (reverb): one run in a worker
  function standalone(name, argv, inPath, bytes) {
    const code = CDP_ENGINE.standalone[name] + `
self.onmessage = async ({data}) => {
  const said = [];
  try {
    const mod = await WebAssembly.compile(Uint8Array.from(atob(data.wasm), c => c.charCodeAt(0)));
    const e = await createCDPModule({noInitialRun: true, instantiateWasm: (i, done) => { done(new WebAssembly.Instance(mod, i), mod); return {}; },
      print: l => said.push(String(l)), printErr: l => said.push(String(l))});
    e.FS.writeFile(data.inPath, data.bytes);
    let code;
    try { code = e.callMain(data.argv.slice()); } catch (err) { if (typeof err?.status !== 'number') throw err; code = err.status; }
    if (code) throw Error(said.join('\\n') || 'CDP exit ' + code);
    const out = e.FS.readFile('/out.wav'); self.postMessage({out}, [out.buffer]);
  } catch (err) { self.postMessage({error: err.message}); }
};`;
    const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'})), worker = new Worker(url, {type: 'module'});
    return new Promise((resolve, reject) => {
      worker.onmessage = ({data}) => { worker.terminate(); URL.revokeObjectURL(url); data.error ? reject(Error(data.error)) : resolve(data.out); };
      worker.onerror = e => { worker.terminate(); reject(Error(e.message)); };
      worker.postMessage({wasm: CDP_ENGINE[name + '.wasm'], argv, inPath, bytes});
    });
  }

  // ------------------------------------------------------------ loading and CDP steps
  // An analysis file (.ana or .pvx) is resynthesised with pvoc synth for listening, display and editing. While the sound has
  // no edit steps and the other sound is an unedited analysis too, the morph uses the two analysis files as they are.
  async function load(s, bytes, name) {
    s.ana = null;
    const ext = (name.match(/\.(ana|pvx)$/i) || [])[1];
    if (ext) {
      status('Sound ' + NAME[s.i] + ': pvoc synth of ' + name + '…');
      const e = ext.toLowerCase();
      try { const wav = (await CDP.batch(['pvoc'], [['synth', '/in.' + e, '/out.wav']], {['/in.' + e]: bytes}).done)[0].bytes; s.ana = {bytes, name, ext: e}; bytes = wav; }
      catch (err) { status('Sound ' + NAME[s.i] + ': pvoc synth of ' + name + ' failed: ' + err.message); return; }
      status('Sound ' + NAME[s.i] + ': ' + name + ' resynthesised; the morph uses the analysis file itself while both sounds are unedited analyses.');
    }
    let w;
    try { w = parseWave(bytes); } catch (e) { status('Sound ' + NAME[s.i] + ': ' + e.message); return; }
    if (w.channels > 2) { status('Sound ' + NAME[s.i] + ': choose a mono or stereo WAV (PVOC ANAL needs mono; the page mixes stereo to mono).'); return; }
    s.name = name; s.steps = []; s.sel = null; s.cursor = 0; s.original = bytes;
    await set(s, bytes);
    if (w.channels === 2) await step(s, 'Mix to mono', [['housekeep', ['chans', '4', '{in}', '{out}']]]);
  }
  // Replaces the sound after an edit and clears what was computed from the old one.
  async function set(s, bytes) {
    s.bytes = bytes; s.w = parseWave(bytes, true);
    if (!s.sel) { let k = 0; for (let j = 1; j < s.w.high.length; j++) if (s.w.high[j] - s.w.low[j] > s.w.high[k] - s.w.low[k]) k = j; s.cursor = (k + .5) / s.w.high.length * s.w.d; }
    s.cursor = Math.min(s.cursor, s.w.d);
    if (s.sel) { s.sel = [Math.min(s.sel[0], s.w.d), Math.min(s.sel[1], s.w.d)]; if (s.sel[1] - s.sel[0] < .01) s.sel = null; }
    s.sono = null; s.spec = null;
    $('info' + NAME[s.i]).textContent = s.name + ' · ' + s.w.rate + ' Hz · ' + (s.w.type === 3 ? '32-bit float' : s.w.bits + '-bit') + ' · ' + s.w.channels + ' ch · ' + s.w.d.toFixed(3) + ' s';
    history(s); draw(s); await analyse(s); drawSpec(); summary();
  }
  // One step = one or more CDP runs; '{in}', '{out}' and '{tmp1}'… are replaced by file names. The step's command lines
  // are kept for the script; the sound before the step is kept for Undo.
  async function step(s, label, runs) {
    if (!s.bytes || s.busy) return;
    s.busy = true; status('Sound ' + NAME[s.i] + ': ' + label + '…');
    const n = s.steps.length, names = {in: file(s, n), out: file(s, n + 1)};
    const lines = [];
    try {
      let cur = s.bytes, inPath = '/in.wav', inName = names.in;
      for (const [k, [engine, argv]] of runs.entries()) {
        const toAna = argv.includes('{ana}'), outName = toAna ? NAME[s.i] + '-tmp' + (k + 1) + '.ana' : names.out;
        const real = argv.map(a => a === '{in}' ? inPath : a === '{out}' || a === '{ana}' ? '/out.wav' : a);
        cur = engine === 'reverb' ? await standalone('reverb', real, inPath, cur) : (await CDP.batch([engine], [real], {[inPath]: cur}).done)[0].bytes;
        lines.push(engine + ' ' + argv.map(a => a === '{in}' ? inName : a === '{out}' || a === '{ana}' ? outName : a).join(' '));
        inPath = toAna ? '/in.ana' : '/in.wav'; inName = outName;
      }
      s.steps.push({label, lines, before: s.bytes});
      await set(s, cur);
      status('Sound ' + NAME[s.i] + ': ' + label + ' done.');
    } catch (e) { status('Sound ' + NAME[s.i] + ': ' + label + ' failed: ' + e.message); }
    s.busy = false;
  }
  // Undoes the last step by restoring the saved bytes.
  async function undo(s) {
    const last = s.steps.pop(); if (!last) return;
    await set(s, last.before); status('Sound ' + NAME[s.i] + ': undid “' + last.label + '”.');
  }
  // Lists the source and the steps made so far.
  function history(s) {
    const k = NAME[s.i], list = $('hist' + k);
    list.replaceChildren(...(s.name ? [el('li', {text: 'Source: ' + s.name})] : []), ...s.steps.map(x => el('li', {text: x.label + ' · ' + x.lines.join(' · ')})));
    $('undo' + k).disabled = !s.steps.length;
    morphReady();
  }
  const val = (id, s) => +$(id + NAME[s.i]).value;
  const num = x => String(+(+x).toFixed(6));

  // Keeps the selection (SFEDIT CUT).
  function cut(s) {
    if (!s.sel) { status('Sound ' + NAME[s.i] + ': drag on the sonogram to select the part to keep.'); return; }
    const w = Math.max(0, Math.min(5000, val('splice', s)));
    if (w / 1000 * 2 > s.sel[1] - s.sel[0]) { status('The splice is applied at both ends: it must be at most half the selection.'); return; }
    const [a, b] = s.sel; s.sel = null; s.cursor = 0;
    return step(s, 'Cut ' + a.toFixed(3) + '–' + b.toFixed(3) + ' s', [['sfedit', ['cut', '1', '{in}', '{out}', num(a), num(b), '-w' + num(w)]]]);
  }
  // Adds silence at the start or the end.
  function silence(s, where) {
    const d = val('sil', s);
    if (!(d > 0)) { status('The silence must be longer than 0 s.'); return; }
    // sfedit insil at the very end of the sound (time = duration, -s) returns a file of twice the length plus the silence,
    // so the end uses SILEND SILEND mode 1, which appends silence.
    return where === 'start'
      ? step(s, 'Silence ' + num(d) + ' s at start', [['sfedit', ['insil', '1', '{in}', '{out}', '0', num(d), '-w0']]])
      : step(s, 'Silence ' + num(d) + ' s at end', [['silend', ['silend', '1', '{in}', '{out}', num(d)]]]);
  }
  // Adds reverberation with CDP's REVERB.
  function reverb(s) {
    const t = val('rvbTime', s), mix = val('rvbMix', s), g = val('rvbGain', s), tail = val('rvbTail', s);
    if (!(t > 0)) { status('Decay (rvbtime) must be above 0 s.'); return; }
    if (!(mix >= 0 && Math.fround(mix) < 1)) { status('Dry proportion (mix) must be 0 or more and below 1.'); return; }
    if (!(g >= 0 && g <= 1) || !(tail >= 0)) { status('Reverb level must be 0–1 and the tail 0 s or more.'); return; }
    return step(s, 'Reverb ' + num(t) + ' s', [['reverb', ['-c1', '-f', '{in}', '{out}', num(g), num(mix), num(t), '0.5', '0', num(tail)]]]);
  }
  // Transposes by varispeed (MODIFY SPEED) or in the spectrum, by the chosen method.
  function transpose(s, semis) {
    if (!s.bytes || !Number.isFinite(semis)) return;
    if (Math.abs(semis) < .005) { status('Sound ' + NAME[s.i] + ' is already within 0.005 semitones of the target.'); return; }
    const x = num(semis.toFixed(4));
    if ($('method').value === 'tape') return step(s, 'Tape transposition ' + st(semis) + ' st', [['modify', ['speed', '2', '{in}', '{out}', x]]]);
    return step(s, 'Spectral transposition ' + st(semis) + ' st', [
      ['pvoc', ['anal', '1', '{in}', '{ana}', '-c1024', '-o3']],
      ['repitch', ['transpose', '3', '{in}', '{ana}', x]],
      ['pvoc', ['synth', '{in}', '{out}']]]);
  }

  // ------------------------------------------------------------ analysis (own DSP)
  async function analyse(s) {
    if (!s.w) return;
    const kind = $('det').value, k = NAME[s.i], x = s.w.samples, sr = s.w.rate;
    $('manualBox' + k).hidden = kind !== 'manual';
    const opt = {fmin: +$('fmin').value || 50, fmax: +$('fmax').value || 1200};
    const n = ++s.n;
    $('meas' + k).textContent = 'analysing…';
    const track = kind === 'yin' ? await WT.trackPitch(x, sr, opt) : kind === 'partial' ? await WT.trackPartial(x, sr, opt) : WT.trackManual(x, sr, +$('manual' + k).value || 220, opt);
    if (n !== s.n) return;   // a newer analysis started meanwhile
    s.track = track; measure(s); draw(s); drawSpec();
  }
  // Median pitch of the selection.
  function measure(s) {
    if (!s.track) return;
    const {f0, hop} = s.track, [a, b] = s.sel || [0, s.w.d], v = [];
    for (let f = Math.floor(a / hop); f <= Math.min(f0.length - 1, Math.ceil(b / hop)); f++) if (f0[f] > 0) v.push(f0[f]);
    v.sort((p, q) => p - q);
    s.f = v.length ? v[v.length >> 1] : 0;
    $('meas' + NAME[s.i]).textContent = s.f ? 'Measured: ' + s.f.toFixed(2) + ' Hz (' + noteName(s.f) + ') over ' + (s.sel ? 'the selection' : 'the whole sound') + ', ' + v.length + ' frames' : 'No pitched frames' + (s.sel ? ' in the selection.' : '.');
    summary();
  }
  // Note name with the deviation in cents.
  function noteName(f) {
    const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m), c = Math.round((m - r) * 100);
    return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + ' ct' : '');
  }
  // Match line: both pitches, the interval and a warning when the sample rates differ.
  function summary() {
    const [a, b] = S, out = [];
    for (const s of S) out.push(NAME[s.i] + ': ' + (s.f ? s.f.toFixed(2) + ' Hz' : '—'));
    if (a.f && b.f) out.push('B − A = ' + st(12 * Math.log2(b.f / a.f)) + ' semitones');
    if (a.w && b.w && a.w.rate !== b.w.rate) out.push('Sample rates differ (' + a.w.rate + ' / ' + b.w.rate + ' Hz): MORPH needs the same rate.');
    $('match').replaceChildren(el('span', {text: out.join(' · ')}), ...(a.w && b.w && a.w.rate !== b.w.rate ? [' ', (() => {
      const btn = el('button', {type: 'button', id: 'resample', text: 'Resample B to ' + a.w.rate + ' Hz (housekeep respec 1)'});
      btn.onclick = () => step(b, 'Resample to ' + a.w.rate + ' Hz', [['housekeep', ['respec', '1', '{in}', '{out}', String(a.w.rate)]]]);
      return btn;
    })()] : []));
  }

  // ------------------------------------------------------------ drawing
  function fit(c) {
    const r = devicePixelRatio || 1, w = Math.max(1, c.clientWidth), h = Math.max(1, c.clientHeight);
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); return [g, w, h];
  }
  const viewTop = s => { const v = +$('view').value, nyq = s.w.rate / 2; return v ? Math.min(v, nyq) : nyq; };
  // STFT sonogram, 4096-point Hann window, at most 900 columns, logarithmic frequency axis from LO Hz to the view top,
  // kept as an image until the sound or the view changes.
  const LO = 40;
  // Computes the sonogram of a sound on a logarithmic frequency axis.
  function sonogram(s) {
    const x = s.w.samples, N = 4096, cols = Math.max(1, Math.min(900, Math.floor(x.length / 256))), top = viewTop(s);
    const rows = 300, img = new ImageData(cols, rows), binOf = r => LO * Math.pow(top / LO, r / (rows - 1)) / (s.w.rate / N);
    const re = new Float64Array(N), im = new Float64Array(N), win = Float64Array.from({length: N}, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
    for (let c = 0; c < cols; c++) {
      const centre = Math.round((c + .5) / cols * x.length);
      re.fill(0); im.fill(0);
      for (let i = 0; i < N; i++) { const j = centre - N / 2 + i; re[i] = j >= 0 && j < x.length ? x[j] * win[i] : 0; }
      WT.fft(re, im, false);
      const mag = new Float64Array(N / 2); for (let k = 0; k < N / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
      for (let r = 0; r < rows; r++) {
        const b = binOf(r), k0 = Math.floor(b), k1 = Math.min(N / 2 - 1, Math.max(k0 + 1, Math.floor(binOf(r + 1))));
        let m = 0; for (let k = k0; k <= k1; k++) m = Math.max(m, mag[k] || 0);
        const db = 20 * Math.log10(m / (N / 4) + 1e-9), v = Math.max(0, Math.min(1, (db + 90) / 90));
        const p = ((rows - 1 - r) * cols + c) * 4;
        img.data[p] = 255 * Math.min(1, v * 1.6); img.data[p + 1] = 255 * Math.max(0, v * 1.5 - .4); img.data[p + 2] = 90 * (1 - v) + 120 * Math.max(0, v - .7); img.data[p + 3] = 255;
      }
    }
    const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows; cv.getContext('2d').putImageData(img, 0, 0);
    return {cv, top};
  }
  function draw(s) {
    const k = NAME[s.i], [g, w, h] = fit($('sono' + k)), [gw, ww, hw] = fit($('wave' + k));
    g.fillStyle = '#172e31'; g.fillRect(0, 0, w, h); gw.fillStyle = '#172e31'; gw.fillRect(0, 0, ww, hw);
    if (!s.w) return;
    gw.strokeStyle = COL[s.i]; gw.beginPath();
    for (let i = 0; i < s.w.low.length; i++) { const X = i / s.w.low.length * ww; gw.moveTo(X, hw / 2 - s.w.high[i] * hw / 2); gw.lineTo(X, hw / 2 - s.w.low[i] * hw / 2 + .5); }
    gw.stroke();
    if (!s.sono || s.sono.view !== $('view').value) s.sono = {...sonogram(s), view: $('view').value};
    g.imageSmoothingEnabled = true; g.drawImage(s.sono.cv, 0, 0, w, h);
    const X = t => t / s.w.d * w, Y = f => h - Math.log(f / LO) / Math.log(s.sono.top / LO) * h;
    if (s.track) {   // detected frequency trace
      const {f0, hop} = s.track; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); let pen = false;
      for (let f = 0; f < f0.length; f++) { if (f0[f] > 0) { const p = [X(f * hop), Y(f0[f])]; pen ? g.lineTo(...p) : g.moveTo(...p); pen = true; } else pen = false; }
      g.stroke();
      if (s.f) { g.setLineDash([4, 4]); g.strokeStyle = COL[s.i]; g.beginPath(); g.moveTo(0, Y(s.f)); g.lineTo(w, Y(s.f)); g.stroke(); g.setLineDash([]); }
    }
    for (const gg of [g, gw]) {
      const H = gg === g ? h : hw;
      if (s.sel) { gg.fillStyle = 'rgba(255,255,255,.18)'; gg.fillRect(X(s.sel[0]), 0, X(s.sel[1]) - X(s.sel[0]), H); }
      gg.strokeStyle = '#ffe066'; gg.lineWidth = 1; gg.beginPath(); gg.moveTo(X(s.cursor), 0); gg.lineTo(X(s.cursor), H); gg.stroke();
    }
    g.fillStyle = '#cfe'; g.font = '11px ui-monospace,monospace';
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) if (f < s.sono.top * .9) g.fillText(f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz', 4, Y(f) - 2);
    g.fillText(s.cursor.toFixed(3) + ' s' + (s.sel ? ' · selection ' + s.sel[0].toFixed(3) + '–' + s.sel[1].toFixed(3) + ' s' : ''), 4, 12);
  }
  // Magnitude spectrum (dB) at the cursor, 8192-point Hann window.
  function spectrumAt(s) {
    const N = 8192, x = s.w.samples, c = Math.round(s.cursor * s.w.rate), re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) { const j = c - N / 2 + i; re[i] = j >= 0 && j < x.length ? x[j] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)) : 0; }
    WT.fft(re, im, false);
    return Float32Array.from({length: N / 2}, (_, k) => 20 * Math.log10(Math.hypot(re[k], im[k]) / (N / 4) + 1e-9));
  }
  // Draws the spectra of both sounds at their cursors.
  function drawSpec() {
    const c = $('spec'), [g, w, h] = fit(c);
    g.fillStyle = '#fffef7'; g.fillRect(0, 0, w, h);
    const live = S.filter(s => s.w); if (!live.length) return;
    const lo = 20, hi = Math.max(...live.map(s => s.w.rate / 2)), L = 34, B = 18, PW = w - L - 6, PH = h - B - 6;
    const X = f => L + Math.log(f / lo) / Math.log(hi / lo) * PW, Y = db => 6 + (-db / 100) * PH;
    g.font = '11px ui-monospace,monospace'; g.fillStyle = '#555'; g.strokeStyle = '#ddd'; g.lineWidth = 1;
    for (const f of [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) if (f <= hi) { g.beginPath(); g.moveTo(X(f), 6); g.lineTo(X(f), 6 + PH); g.stroke(); g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), X(f) - 8, h - 4); }
    for (let db = 0; db >= -100; db -= 20) { g.beginPath(); g.moveTo(L, Y(db)); g.lineTo(L + PW, Y(db)); g.stroke(); g.fillText(String(db), 2, Y(db) + 4); }
    const info = [];
    for (const s of live) {
      if (!s.spec || s.spec.at !== s.cursor || s.spec.bytes !== s.bytes) s.spec = {at: s.cursor, bytes: s.bytes, db: spectrumAt(s)};
      const db = s.spec.db, bin = s.w.rate / 8192;
      g.strokeStyle = COL[s.i]; g.lineWidth = 1.2; g.beginPath();
      for (let k = 1; k < db.length; k++) { const f = k * bin; if (f < lo) continue; const p = [X(f), Y(Math.max(-100, db[k]))]; k === 1 || f - bin < lo ? g.moveTo(...p) : g.lineTo(...p); }
      g.stroke();
      if (s.f) {
        g.setLineDash([5, 4]);
        for (let m = 1; m <= 12 && s.f * m <= hi; m++) { g.globalAlpha = m === 1 ? 1 : .35; g.beginPath(); g.moveTo(X(s.f * m), 6); g.lineTo(X(s.f * m), 6 + PH); g.stroke(); }
        g.setLineDash([]); g.globalAlpha = 1;
      }
      info.push(NAME[s.i] + ' at ' + s.cursor.toFixed(3) + ' s' + (s.f ? ', measured ' + s.f.toFixed(2) + ' Hz' : ''));
    }
    $('specInfo').textContent = info.join(' · ') + '. Dashed lines: measured frequency (bold) and its multiples.';
  }
  // Shows frequency and note under the pointer.
  $('spec').onpointermove = e => {
    const live = S.filter(s => s.w); if (!live.length) return;
    const w = $('spec').clientWidth, hi = Math.max(...live.map(s => s.w.rate / 2)), f = 20 * Math.pow(hi / 20, (e.offsetX - 34) / (w - 40));
    $('spec').title = f > 20 ? f.toFixed(1) + ' Hz (' + noteName(f) + ')' : '';
  };

  // ------------------------------------------------------------ listening
  let ctx = null, src = null, playing = null;
  // Plays a sound or its selection.
  function play(s, sel) {
    if (!s.w) return; stop();
    ctx = ctx || new AudioContext();
    const buf = ctx.createBuffer(1, s.w.samples.length, s.w.rate); buf.copyToChannel(s.w.samples, 0);
    const [a, b] = sel && s.sel ? s.sel : [0, s.w.d];
    src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(0, a, b - a);
    playing = {s, a, t0: ctx.currentTime}; src.onended = () => { playing = null; };
    const tick = () => { if (!playing || playing.s !== s) return; s.cursor = Math.min(b, a + ctx.currentTime - playing.t0); draw(s); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  function stop() { if (src) { try { src.stop(); } catch (_) {} } src = null; if (playing) { const s = playing.s; playing = null; drawSpec(); draw(s); } }

  // ------------------------------------------------------------ morph map (state M), CDP's rules for MORPH MORPH
  const M = {mode: 1, as: 0, ae: 1, fs: 0, fe: 1, expa: 1, expf: 1, stagger: 0, set: false};   // set: the map was edited
  const COS = Array.from({length: 513}, (_, n) => n === 512 ? 1 : Math.min(1, Math.max(0, 1 - (Math.cos(n * Math.PI / 512) + 1) / 2)));
  const timeWarp = (r, e) => Math.pow(Math.min(r * 2, 1), e) / 2;
  // The cosine interpolation of CDP's MORPH, with its exponent warp.
  function warpedCos(r, e) {
    if (r < .5) r = timeWarp(r, e); else if (r > .5) r = 1 - timeWarp(1 - r, e);
    const di = r * 512, i = Math.floor(di);
    return COS[i] + (COS[Math.min(i + 1, 512)] - COS[i]) * (di - i);
  }
  const shape = (mode, r, e) => mode === 1 ? Math.pow(r, e) : warpedCos(r, e);
  const ratio = (t, s0, e0, exp) => t <= s0 ? 0 : t >= e0 ? 1 : shape(M.mode, (t - s0) / (e0 - s0), exp);
  const lastEnd = () => Math.min(S[0].w.d, S[1].w.d + M.stagger);
  const FIELDS = {as: 'mAs', ae: 'mAe', fs: 'mFs', fe: 'mFe', expa: 'mExpa', expf: 'mExpf', stagger: 'mStagger'};
  // Checks the morph map, with CDP's error texts.
  function morphCheck() {
    if (!S[0].w || !S[1].w) return 'Load both sounds.';
    if (S[0].w.rate !== S[1].w.rate) return 'The sample rates differ: resample B first (Match section).';
    if (M.stagger >= S[0].w.d) return 'Stagger must be shorter than sound A.';
    if (M.as < M.stagger || M.fs < M.stagger) return 'CDP: “start of amp or frq interpolation is set before entry of 2nd soundfile.”';
    if (M.ae > lastEnd() + 1e-9 || M.fe > lastEnd() + 1e-9) return 'CDP: “end of amp or frq interpolation is beyond end of one of soundfiles.”';
    if (M.ae <= M.as) return 'CDP: “amp interpolation starttime is after (or equal to) its endtime.”';
    if (M.fe <= M.fs) return 'CDP: “frq interpolation starttime is after (or equal to) its endtime.”';
    if (!(M.expa >= .02 && M.expa <= 50 && M.expf >= .02 && M.expf <= 50)) return 'The exponents must be 0.02–50.';
    return '';
  }
  // Enables the render and keeps the morph times inside the overlap.
  function morphReady() {
    const ready = S[0].w && S[1].w;
    if (ready && !M.set) {   // until the map is edited, the morph covers the whole overlap of the two sounds
      const e = lastEnd(); Object.assign(M, {as: M.stagger, fs: M.stagger, ae: e, fe: e});
    }
    if (ready) { const e = lastEnd(); for (const k of ['ae', 'fe']) if (M[k] > e) M[k] = e; }
    syncFields(); drawMap();
    if (R.bytes) { R.stale = true; showResult(); }
  }
  function syncFields() { for (const [k, id] of Object.entries(FIELDS)) $(id).value = +M[k].toFixed(4); $('mMode').value = String(M.mode); const p = morphCheck(); $('render').disabled = !!p; $('render').title = p; }
  // Changes the morph map; linked mode moves amplitude and frequency together.
  function setM(changes) {
    if ($('mLink').checked) { if ('as' in changes) changes.fs = changes.as; if ('ae' in changes) changes.ae = changes.fe = changes.ae; if ('fs' in changes) changes.as = changes.fs; if ('fe' in changes) changes.ae = changes.fe; }
    Object.assign(M, changes); M.set = true; syncFields(); drawMap();
    const p = morphCheck(); if (p && S[0].w && S[1].w) status('Morph: ' + p);
  }
  // Map: sound A row, sound B row (drag to move = stagger), amplitude and frequency rows with start/end handles.
  const ROWS = {a: [6, 30], b: [42, 30], amp: [88, 60], frq: [160, 60]};
  let mapDrag = null;
  function mapGeom() { const c = $('map'), w = c.clientWidth, T = Math.max(S[0].w.d, M.stagger + S[1].w.d) * 1.02, L = 90; return {w, T, L, X: t => L + t / T * (w - L - 8), Tof: x => (x - L) / (w - L - 8) * T}; }
  // Draws the morph map: both sounds in time and the two transitions.
  function drawMap() {
    const [g, w, h] = fit($('map')); g.fillStyle = '#fffef7'; g.fillRect(0, 0, w, h);
    g.font = '11px ui-monospace,monospace';
    if (!S[0].w || !S[1].w) { g.fillStyle = '#777'; g.fillText('Load both sounds to set the morph.', 10, 20); return; }
    const {X} = mapGeom(), lab = (t, y) => { g.fillStyle = '#333'; g.fillText(t, 4, y); };
    // One sound as a waveform bar.
    const bar = (s, t0, [y, hh]) => {
      g.fillStyle = '#172e31'; g.fillRect(X(t0), y, X(t0 + s.w.d) - X(t0), hh); g.strokeStyle = COL[s.i]; g.beginPath();
      for (let i = 0; i < s.w.low.length; i++) { const x = X(t0 + i / s.w.low.length * s.w.d); g.moveTo(x, y + hh / 2 - s.w.high[i] * hh / 2); g.lineTo(x, y + hh / 2 - s.w.low[i] * hh / 2 + .5); }
      g.stroke();
    };
    lab('A (infile)', ROWS.a[0] + 18); bar(S[0], 0, ROWS.a);
    lab('B (infile2)', ROWS.b[0] + 18); bar(S[1], M.stagger, ROWS.b);
    for (const [row, s0, e0, exp, name] of [['amp', M.as, M.ae, M.expa, 'amplitude'], ['frq', M.fs, M.fe, M.expf, 'frequency']]) {
      const [y, hh] = ROWS[row], Y = r => y + hh - r * hh, end = lastEnd();
      lab(name, y + 12); g.fillStyle = '#999'; g.fillText('B', X(0) - 12, y + 9); g.fillText('A', X(0) - 12, y + hh);
      g.strokeStyle = '#ddd'; g.strokeRect(X(0), y, X(end) - X(0), hh);
      g.strokeStyle = row === 'amp' ? '#333' : '#5a4a9a'; g.lineWidth = 1.6; g.beginPath();
      for (let k = 0; k <= 200; k++) { const t = M.stagger + (end - M.stagger) * k / 200, p = [X(t), Y(ratio(t, s0, e0, exp))]; k ? g.lineTo(...p) : g.moveTo(...p); }
      g.stroke(); g.lineWidth = 1;
      for (const [t, r] of [[s0, 0], [e0, 1]]) { g.fillStyle = row === 'amp' ? '#333' : '#5a4a9a'; g.fillRect(X(t) - 5, Y(r) - 5, 10, 10); }
    }
  }
  // Pointer on the morph map.
  function initMap() {
    const c = $('map');
    // Grabs a transition end, or sound B to change the stagger.
    c.onpointerdown = e => {
      if (!S[0].w || !S[1].w) return;
      const {X, Tof} = mapGeom(), x = e.offsetX, y = e.offsetY;
      for (const [row, a, b] of [['amp', 'as', 'ae'], ['frq', 'fs', 'fe']]) {
        const [y0, hh] = ROWS[row];
        if (y >= y0 - 8 && y <= y0 + hh + 8) for (const k of [a, b]) if (Math.abs(X(M[k]) - x) < 8) { mapDrag = {k}; break; }
      }
      if (!mapDrag && y >= ROWS.b[0] && y <= ROWS.b[0] + ROWS.b[1]) mapDrag = {k: 'stagger', grab: Tof(x) - M.stagger};
      if (mapDrag) c.setPointerCapture(e.pointerId);
    };
    // Moves what was grabbed; moving sound B moves the transitions with it.
    c.onpointermove = e => {
      if (!mapDrag) return;
      const {Tof} = mapGeom(), t = Math.max(0, Tof(e.offsetX)), k = mapDrag.k;
      if (k === 'stagger') {
        const st = Math.max(0, Math.min(S[0].w.d - .05, t - mapDrag.grab)), d = st - M.stagger;
        setM({stagger: st, as: Math.max(st, M.as + d), fs: Math.max(st, M.fs + d), ae: M.ae + d, fe: M.fe + d}); morphReady();
      } else {
        const lo = k[1] === 's' ? M.stagger : M[k[0] + 's'] + .01, hi = k[1] === 's' ? M[k[0] + 'e'] - .01 : lastEnd();
        setM({[k]: Math.max(lo, Math.min(hi, t))});
      }
    };
    c.onpointerup = c.onpointercancel = () => { mapDrag = null; };
    new ResizeObserver(drawMap).observe(c);
    for (const [k, id] of Object.entries(FIELDS)) $(id).onchange = () => { setM({[k]: +$(id).value}); if (k === 'stagger') morphReady(); };
    $('mMode').onchange = () => setM({mode: +$('mMode').value});
    $('render').onclick = renderMorph;
    syncFields(); drawMap();
  }

  // ------------------------------------------------------------ render and result (all CDP)
  const R = {i: 2, name: 'morph.wav', bytes: null, w: null, track: null, f: 0, sel: null, cursor: 0, steps: [], sono: null, cmds: null, stale: false};
  // Builds the result panel.
  function resultPanel() {
    const k = 'R', btn = (id, text, fn) => { const b = el('button', {type: 'button', id, text}); b.onclick = fn; return b; };
    $('sndR').append(el('div', {class: 'head'}, el('h2', {text: 'Result'})),
      el('div', {class: 'readout', id: 'infoR', text: 'Render the morph to hear it here.'}),
      el('canvas', {id: 'waveR', class: 'canvas wave'}), el('canvas', {id: 'sonoR', class: 'canvas sono'}),
      el('div', {class: 'mw-row'}, btn('playR', 'Play', () => play(R, false)), btn('stopR', 'Stop', stop),
        btn('dlR', 'Download result WAV', () => R.bytes && download(resultName(), R.bytes, 'audio/wav'))),
      el('ol', {class: 'hist', id: 'cmdR'}));
    $('sonoR').onclick = e => { if (R.w) { R.cursor = tAt(R, $('sonoR'), e.offsetX); draw(R); } };
    new ResizeObserver(() => draw(R)).observe($('sonoR'));
    showResult();
  }
  const resultName = () => 'rtx_morph.wav';
  // Shows the result and marks it as old when the sounds or the map have changed.
  function showResult() {
    for (const id of ['playR', 'stopR', 'dlR', 'zip', 'script']) $(id).disabled = id === 'script' ? !(S[0].bytes || S[1].bytes) : !R.bytes;
    $('infoR').textContent = R.w ? resultName() + ' · ' + R.w.rate + ' Hz · ' + R.w.d.toFixed(3) + ' s' + (R.stale ? ' · the sounds or the map changed after this render: render again' : '') : 'Render the morph to hear it here.';
    $('cmdR').replaceChildren(...(R.cmds || []).map(t => el('li', {text: t})));
    draw(R);
  }
  // Renders the morph: analysis of both sounds, MORPH, resynthesis.
  async function renderMorph() {
    const p = morphCheck(); if (p) { status('Morph: ' + p); return; }
    $('render').disabled = true;
    const [A, B] = S, flags = ['-c' + $('mPoints').value, '-o' + $('mOverlap').value], n = x => num(x);
    const src = [A, B].map(s => ({bytes: s.bytes, name: outName(s)})), cmds = [];
    const direct = [A, B].every(s => s.ana && !s.steps.length);
    try {
      if (direct) {
        status('Morph: morph morph on the two analysis files…');
        const args = [String(M.mode), '/a.' + A.ana.ext, '/b.' + B.ana.ext, '/out.wav', n(M.as), n(M.ae), n(M.fs), n(M.fe), n(M.expa), n(M.expf), '-s' + n(M.stagger)];
        const ana = (await CDP.batch(['morph'], [['morph', ...args]], {[args[1]]: A.ana.bytes, [args[2]]: B.ana.bytes}).done)[0].bytes;
        cmds.push('morph morph ' + args.map(a => a === args[1] ? A.ana.name : a === args[2] ? B.ana.name : a === args[3] ? 'morph.ana' : a).join(' '));
        const wav = (await CDP.batch(['pvoc'], [['synth', '/a.ana', '/out.wav']], {'/a.ana': ana}).done)[0].bytes;
        cmds.push('pvoc synth morph.ana ' + resultName());
        Object.assign(R, {bytes: wav, w: parseWave(wav, true), sono: null, cursor: 0, cmds, stale: false});
        showResult(); status('Morph rendered from the two analysis files: ' + R.w.d.toFixed(3) + ' s.'); syncFields(); return;
      }
      // CDP refuses two analyses of different original sample types: integer sounds are then copied as float with
      // modify loudness 1 at gain 1 and the -f output prefix (the samples stay the same).
      const type = w => w.type + ':' + w.bits;
      if (type(A.w) !== type(B.w)) for (const [i, s] of [A, B].entries()) if (s.w.type !== 3) {
        status('Morph: float copy of sound ' + NAME[i] + ' (modify loudness 1)…');
        src[i].bytes = (await CDP.batch(['modify'], [['loudness', '1', '/in.wav', '-f/out.wav', '1']], {'/in.wav': s.bytes}).done)[0].bytes;
        const f = NAME[i] + '-float.wav'; cmds.push('modify loudness 1 ' + src[i].name + ' -f' + f + ' 1'); src[i].name = f;
      }
      status('Morph: pvoc anal 1 on both sounds…');
      const anas = await CDP.batch(['pvoc'], [['anal', '1', '/s1.wav', '/out.wav', ...flags], ['anal', '1', '/s2.wav', '/out.wav', ...flags]],
        {'/s1.wav': src[0].bytes, '/s2.wav': src[1].bytes}).done;
      cmds.push('pvoc anal 1 ' + src[0].name + ' A.ana ' + flags.join(' '), 'pvoc anal 1 ' + src[1].name + ' B.ana ' + flags.join(' '));
      status('Morph: morph morph…');
      const args = [String(M.mode), '/a.ana', '/b.ana', '/out.wav', n(M.as), n(M.ae), n(M.fs), n(M.fe), n(M.expa), n(M.expf), '-s' + n(M.stagger)];
      const ana = (await CDP.batch(['morph'], [['morph', ...args]], {'/a.ana': anas[0].bytes, '/b.ana': anas[1].bytes}).done)[0].bytes;
      cmds.push('morph morph ' + args.map(a => a === '/a.ana' ? 'A.ana' : a === '/b.ana' ? 'B.ana' : a === '/out.wav' ? 'morph.ana' : a).join(' '));
      status('Morph: pvoc synth…');
      const wav = (await CDP.batch(['pvoc'], [['synth', '/a.ana', '/out.wav']], {'/a.ana': ana}).done)[0].bytes;
      cmds.push('pvoc synth morph.ana ' + resultName());
      Object.assign(R, {bytes: wav, w: parseWave(wav, true), sono: null, cursor: 0, cmds, stale: false});
      showResult(); status('Morph rendered: ' + R.w.d.toFixed(3) + ' s.');
    } catch (e) { status('Morph failed: ' + e.message); }
    syncFields();
  }

  // ------------------------------------------------------------ script and downloads
  const outName = s => file(s, s.steps.length);
  // The complete list of CDP commands as a shell script.
  function script() {
    const q = t => "'" + t.replace(/'/g, "'\\''") + "'";
    const lines = ['#!/bin/sh', '# RTX MORPH WORKSPACE · the CDP commands of this page, in order.',
      '# Run it in a folder that holds the source files, with the CDP programs on the PATH.', '# made ' + new Date().toISOString().slice(0, 10), 'set -e', ''];
    for (const s of S) {
      if (!s.name) continue;
      lines.push('# Sound ' + NAME[s.i], s.ana ? 'pvoc synth ' + q(s.ana.name) + ' ' + file(s, 0) : 'cp ' + q(s.name) + ' ' + file(s, 0));
      for (const x of s.steps) lines.push(...x.lines);
      lines.push('');
    }
    if (R.cmds && !R.stale) lines.push('# Morph', ...R.cmds, '');
    else lines.push('# Morph: render it on the page to add its commands here.');
    return lines.join('\n') + '\n';
  }
  $('zip').onclick = () => download('morph-workspace.zip', zipFiles({[outName(S[0])]: S[0].bytes, [outName(S[1])]: S[1].bytes, [resultName()]: R.bytes, 'morph.sh': new TextEncoder().encode(script())}), 'application/zip');
  $('script').onclick = () => download('morph.sh', script(), 'text/plain');

  // ------------------------------------------------------------ start
  S.forEach(panel); resultPanel(); initMap();
  const semis = (from, to) => 12 * Math.log2(to / from);
  const need = (...xs) => xs.every(s => s.w && s.f) || (status('Load both sounds and get a measured frequency for each first.'), false);
  $('bToA').onclick = () => need(S[0], S[1]) && transpose(S[1], semis(S[1].f, S[0].f));
  $('aToB').onclick = () => need(S[0], S[1]) && transpose(S[0], semis(S[0].f, S[1].f));
  // Transposes both sounds to the target pitch.
  $('both').onclick = async () => {
    const t = +$('target').value; if (!(t > 0)) return;
    for (const s of S) if (s.w && s.f) await transpose(s, semis(s.f, t));
  };
  for (const id of ['det', 'fmin', 'fmax']) $(id).onchange = () => S.forEach(analyse);
  $('view').onchange = () => [...S, R].forEach(draw);
  window.MorphWorkspace = {S, R, script, morph: () => M};   // for tests
})();
