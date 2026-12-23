// REPITCH GETPITCH · definition for cdp-lib
// CDP: repitch getpitch 1 infile outfile pfil [-tR] [-gM] [-sS] [-nH] [-lL] [-hT] [-a] [-z]
//      repitch getpitch 2 infile outfile bfil [-tR] [-gM] [-sS] [-nH] [-lL] [-hT] [-di] [-a]
// parstruct.c PITCH: "tgsnlh" (mode 1) and "tgsnlhd" (mode 2) with "az" / "a". Ranges tklib1.c case PITCH: t 0–6 (1),
// g 0 to the number of windows (2, BLIPLEN), s 0–1000 dB (80), n 1–8 (5), l and h 10 Hz to nyquist/8 (10, nyquist/8),
// d 0.00002–12 semitones (0.25, an eighth tone). outfile is an analysis file: a tone at the detected pitch.
(() => {
  const R = REPITCH, S = SPECTRAL;
  const top = (d, rate, c, a) => (a?.rate || rate) / 2 / 8;
  // The second output: the analysis file of a tone at the detected pitch (process-specific).
  CDP.modules.getpitchTone = ctx => {
    const tone = CDP.modules.analysisResult(ctx, {label: () => 'Tone at the detected pitch (outfile)', suffix: () => 'getpitch-tone'});
    return {
      mountResult: tone.mountResult,
      rendered(data) { const o = (data.outs || []).find(x => /^out\.(ana|pvx)$/.test(x.name)); if (o) tone.rendered({out: o.bytes}); },   // the status line stays with the pitch result
      get bytes() { return tone.bytes; }
    };
  };
  const el = CDP.util.el;
  const {surface, line, fmt, clamp} = CDP.util;

  // ---- MODULE: Spectrum and pitch trace (process-specific to REPITCH GETPITCH)
  // The loaded analysis file drawn as a spectrogram on a logarithmic frequency axis (Hz on the left, note names on the
  // right), with the pitch CDP finds drawn on top after a run: the binary pitch file (mode 1) or the breakpoint file
  // (mode 2). Faint lines at 2–8 × the pitch show where the harmonics CDP matched should lie. The -l and -h limits are
  // dashed lines that can be dragged. The spectrogram uses the amplitude and frequency CDP stored in each channel.
  // Display only: the command and the files are unchanged.
  CDP.modules.getpitchSpectrum = ctx => {
    let canvas, readout, topSel, harmonicsBox, image = null, imageKey = '', trace = null, drag = null, playing = null;
    const BOTTOM = 25, STRIP = 8, LEFT = 46, RIGHT = 34;
    const topHz = () => { const n = (ctx.source?.rate || 44100) / 2, v = topSel?.value || '4000'; return v === 'nyquist' ? n : Math.min(n, Number(v)); };
    // Conversion between time and frequency and the pixels of the view.
    const geometry = (w, h) => {
      const lo = Math.log(BOTTOM), hi = Math.log(topHz()), ph = h - STRIP - 2, pw = w - LEFT - RIGHT;
      return {ph, pw, y: hz => ph - (Math.log(hz) - lo) / (hi - lo) * ph, hz: y => Math.exp(lo + (ph - y) / ph * (hi - lo)), x: t => LEFT + t / (ctx.source?.d || 1) * pw};
    };
    // Byte position of the sample data in a RIFF file.
    function dataStart(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      for (let at = 12; at + 8 <= bytes.length;) { const n = v.getUint32(at + 4, true); if (v.getUint32(at) === 0x64617461) return at + 8; at += 8 + n + n % 2; }
      return -1;
    }
    // Raster: the loudest channel amplitude in each cell, at the channel's stored frequency; drawn in dB (70 dB range).
    function spectrogram(pw, ph) {
      const s = ctx.source, key = [s?.bytes?.length, s?.name, topHz(), pw, ph].join();
      if (!s || key === imageKey) return image;
      const view = new DataView(s.bytes.buffer, s.bytes.byteOffset, s.bytes.byteLength), start = dataStart(s.bytes);
      const W = Math.max(1, Math.min(Math.round(pw), s.frames)), H = Math.max(1, Math.round(ph)), cells = new Float32Array(W * H);
      const lo = Math.log(BOTTOM), hi = Math.log(topHz());
      let max = 0;
      for (let x = 0; x < W; x++) {
        const first = Math.floor(x * s.frames / W), last = Math.max(first, Math.floor((x + 1) * s.frames / W) - 1);
        for (let f = first; f <= last; f++) {
          const base = start + f * s.bins * 8;
          for (let i = 0; i < s.bins; i++) {
            const amp = view.getFloat32(base + i * 8, true), hz = Math.abs(view.getFloat32(base + i * 8 + 4, true));
            if (!(amp > 0) || !(hz >= BOTTOM) || !(hz <= topHz())) continue;
            const y = Math.round((hi - Math.log(hz)) / (hi - lo) * (H - 1)), k = y * W + x;
            if (amp > cells[k]) cells[k] = amp;
            if (amp > max) max = amp;
          }
        }
      }
      image = document.createElement('canvas'); image.width = W; image.height = H;
      const c = image.getContext('2d'), px = c.createImageData(W, H);
      for (let i = 0; i < cells.length; i++) {
        const v = max && cells[i] > 0 ? clamp(1 + Math.log10(cells[i] / max) / 3.5, 0, 1) : 0;
        px.data.set([23 + 150 * v, 46 + 170 * v, 49 + 130 * v, 255], i * 4);
      }
      c.putImageData(px, 0, 0); imageKey = key;
      return image;
    }
    const midi = hz => REPITCH.midiOf(hz), note = hz => REPITCH.noteName(midi(hz));
    function draw() {
      const g = canvas && surface(canvas); if (!g) return;
      const {ctx: c, w, h} = g, G = geometry(w, h);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace,monospace';
      const s = ctx.source;
      if (!s) { c.fillStyle = '#7f9b95'; c.fillText('Load an analysis file to see its spectrum.', LEFT + 8, 20); return; }
      const img = spectrogram(G.pw, G.ph);
      if (img) { c.imageSmoothingEnabled = false; c.drawImage(img, LEFT, 0, G.pw, G.ph); }
      // Hz axis (left) and note axis (right)
      c.fillStyle = '#9fb7b1'; c.textAlign = 'right';
      for (const hz of [30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000, 20000]) {
        if (hz > topHz()) break;
        const y = G.y(hz); line(c, LEFT - 4, y, LEFT, y, '#9fb7b1'); c.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), LEFT - 6, y + 4);
      }
      c.textAlign = 'left';
      for (let m = 24; m <= 132; m += 12) {
        const hz = REPITCH.hzOf(m); if (hz < BOTTOM || hz > topHz()) continue;
        const y = G.y(hz); line(c, w - RIGHT, y, w - RIGHT + 4, y, '#9fb7b1'); c.fillText(REPITCH.noteName(m), w - RIGHT + 6, y + 4);
      }
      c.save(); c.beginPath(); c.rect(LEFT, 0, G.pw, G.ph); c.clip();
      // -l and -h limits
      for (const [id, label] of [['l', '-l'], ['h', '-h']]) {
        const hz = ctx.state[id]; if (!(hz > 0)) continue;
        const y = G.y(hz); c.setLineDash([6, 4]); line(c, LEFT, y, LEFT + G.pw, y, '#5b8fd8', 1.5); c.setLineDash([]);
        c.fillStyle = '#9cc2f5'; c.fillText(label + ' ' + fmt(hz, 5) + ' Hz', LEFT + 6, y < 14 ? y + 12 : y - 4);
      }
      if (trace) {
        // Draws the pitch trace, or a multiple of it.
        const path = (mult, ink, width) => {
          c.strokeStyle = ink; c.lineWidth = width; c.beginPath(); let on = false;
          for (const [t, hz] of trace.points) { if (hz > 0) { const X = G.x(t), Y = G.y(hz * mult); if (on) c.lineTo(X, Y); else c.moveTo(X, Y); on = true; } else on = false; }
          c.stroke();
        };
        if (harmonicsBox.checked) for (let k = 2; k <= 8; k++) path(k, 'rgba(255,226,163,.35)', 1);
        path(1, '#1d1d1d', 4); path(1, '#ffb347', 2);
      }
      if (cursorT !== null) line(c, G.x(cursorT), 0, G.x(cursorT), G.ph, '#ffffff', 1);
      c.restore();
      // bottom strip: no pitch / no sound (mode 1)
      if (trace?.points && trace.kind === 'frq') for (const [t, hz] of trace.points) {
        if (hz > 0) continue;
        c.fillStyle = hz === REPITCH.NOT_SOUND ? '#41504f' : '#c2772e'; c.fillRect(G.x(t), h - STRIP, Math.max(1, G.pw / trace.points.length), STRIP);
      }
      line(c, LEFT, h - STRIP - 1, w - RIGHT, h - STRIP - 1, '#3f5555');
    }
    // Pitch found by CDP at time t.
    function valueAt(t) {
      if (!trace) return null;
      const p = trace.points; let lo = 0, hi = p.length - 1;
      if (!p.length) return null;
      if (trace.kind === 'frq') return p[clamp(Math.round(t * trace.rate), 0, p.length - 1)][1];
      if (t <= p[0][0]) return p[0][1]; if (t >= p[hi][0]) return p[hi][1];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m][0] > t) hi = m; else lo = m; }
      const [a, u] = p[lo], [b, v] = p[hi]; return u * Math.pow(v / u, (t - a) / (b - a));
    }
    // Pointer position as time and frequency.
    function pointer(e) {
      const b = canvas.getBoundingClientRect(), G = geometry(b.width, b.height), X = e.clientX - b.left, Y = e.clientY - b.top;
      return {G, X, Y, t: clamp((X - LEFT) / G.pw, 0, 1) * (ctx.source?.d || 0), hz: G.hz(Y)};
    }
    // Hover reads the cursor and CDP's pitch at that time.
    function hover(e) {
      if (!ctx.source) return;
      const {t, hz, Y, G} = pointer(e), p = valueAt(t);
      readout.textContent = fmt(t, 4) + ' s · cursor ' + (Y < G.ph ? fmt(hz, 5) + ' Hz (' + note(hz) + ')' : '—') +
        (trace ? ' · CDP pitch ' + (p > 0 ? fmt(p, 5) + ' Hz (' + note(p) + ')' : p === REPITCH.NOT_SOUND ? 'no sound (−2)' : 'no pitch (−1)') : '');
    }
    // Grabs the low or high search limit.
    function down(e) {
      if (!ctx.source || e.button !== 0) return;
      const {G, Y} = pointer(e);
      const near = ['l', 'h'].map(id => ({id, d: Math.abs(G.y(ctx.state[id]) - Y)})).sort((a, b) => a.d - b.d)[0];
      if (!(near.d <= 8)) return;
      drag = {id: near.id, pointer: e.pointerId}; canvas.setPointerCapture(e.pointerId); e.preventDefault();
    }
    // Writes the dragged limit into its field.
    function move(e) {
      if (drag?.pointer !== e.pointerId) return hover(e);
      const f = document.getElementById('f-' + drag.id), {hz} = pointer(e);
      f.value = clamp(Math.round(hz * 10) / 10, Number(f.min) || 10, Number(f.max) || Infinity); f.dispatchEvent(new Event('input'));
    }
    // Listening: the original (pvoc synth of the loaded analysis file) and the pitch, each with its own switch and level.
    // The pitch layer is CDP's tone outfile (resynthesised with pvoc synth after each run) or a sine following the trace.
    // Listening aids only: the CDP command and the files are unchanged.
    let wavs = {}, synthJob = null, toneBytes = null, cursorT = null;
    const layers = {};
    // Resynthesises an analysis file for listening and keeps the result.
    async function synth(key, bytes, ext) {
      if (wavs[key]) return wavs[key];
      const path = '/in.' + ext;
      synthJob = CDP.batch(['pvoc'], [['synth', path, '/out.wav']], {[path]: bytes});
      try { wavs[key] = (await synthJob.done)[0].bytes; } finally { synthJob = null; }
      return wavs[key];
    }
    // Stops playback.
    function stop() {
      if (playing) { playing.ac.close(); cancelAnimationFrame(playing.frame); playing = null; }
      cursorT = null; layers.play.textContent = 'Play'; draw();
    }
    // Plays the original and the found pitch together.
    async function play() {
      if (playing) return stop();
      const s = ctx.source; if (!s) return;
      const wantOrig = layers.origOn.checked, wantPitch = layers.pitchOn.checked && !!trace;
      if (!wantOrig && !wantPitch) { readout.textContent = 'Switch on the original, the pitch or both.'; return; }
      layers.play.disabled = true;
      try {
        const ac = new AudioContext(), t0 = ac.currentTime + .1, gains = {}, nodes = [];
        const gain = (key, slider) => { const g = ac.createGain(); g.gain.value = Number(slider.value); g.connect(ac.destination); gains[key] = g; return g; };
        let end = s.d;
        if (wantOrig) {
          readout.textContent = 'Resynthesising the analysis file with pvoc synth…';
          const buf = await ac.decodeAudioData((await synth('orig', s.bytes, s.ext)).slice().buffer);
          const n = ac.createBufferSource(); n.buffer = buf; n.connect(gain('orig', layers.origVol)); nodes.push(n); end = Math.max(end, buf.duration);
        }
        if (wantPitch && layers.pitchKind.value === 'tone' && toneBytes) {
          readout.textContent = 'Resynthesising CDP’s tone file with pvoc synth…';
          const buf = await ac.decodeAudioData((await synth('tone', toneBytes.bytes, toneBytes.ext)).slice().buffer);
          const n = ac.createBufferSource(); n.buffer = buf; n.connect(gain('pitch', layers.pitchVol)); nodes.push(n);
        } else if (wantPitch) {
          const o = ac.createOscillator(), env = ac.createGain(); o.type = 'sine'; env.gain.value = 0;
          for (const [t, hz] of trace.points) { if (hz > 0) { o.frequency.setValueAtTime(hz, t0 + t); env.gain.setValueAtTime(.5, t0 + t); } else env.gain.setValueAtTime(0, t0 + t); }
          env.gain.setValueAtTime(0, t0 + s.d); o.connect(env).connect(gain('pitch', layers.pitchVol)); nodes.push(o);
        }
        for (const n of nodes) { n.start(t0); if (n.stop) n.stop(t0 + end + .05); }
        playing = {ac, gains, frame: 0};
        const tick = () => { if (!playing || playing.ac !== ac) return; cursorT = ac.currentTime - t0; if (cursorT > end) return stop(); draw(); playing.frame = requestAnimationFrame(tick); };
        tick(); layers.play.textContent = 'Stop';
        readout.textContent = 'Playing' + (wantOrig ? ' the original' : '') + (wantOrig && wantPitch ? ' and' : '') + (wantPitch ? ' the pitch (' + (layers.pitchKind.value === 'tone' && toneBytes ? 'CDP tone file' : 'sine') + ')' : '') + '.';
      } catch (e) { if (!/cancelled/.test(e.message)) readout.textContent = 'Listening failed: ' + e.message; stop(); }
      finally { layers.play.disabled = false; }
    }
    // Builds the two-layer mixer.
    function mixer() {
      const vol = (id, v) => { const r = el('input', {type: 'range', id, min: 0, max: 1, step: .01, value: v, style: 'width:110px', 'aria-label': id === 'getpitchOrigVol' ? 'Original level' : 'Pitch level'}); r.oninput = () => { const g = playing?.gains[id === 'getpitchOrigVol' ? 'orig' : 'pitch']; if (g) g.gain.value = Number(r.value); }; return r; };
      layers.origOn = el('input', {type: 'checkbox', id: 'getpitchOrigOn', checked: true});
      layers.pitchOn = el('input', {type: 'checkbox', id: 'getpitchPitchOn', checked: true});
      layers.origVol = vol('getpitchOrigVol', .8); layers.pitchVol = vol('getpitchPitchVol', .35);
      layers.pitchKind = el('select', {id: 'getpitchPitchKind', 'aria-label': 'Pitch layer'}, new Option('CDP tone file (outfile, pvoc synth)', 'tone'), new Option('Sine at the pitch', 'sine'));
      layers.play = el('button', {type: 'button', id: 'getpitchPlay', text: 'Play', onclick: play});
      return el('div', {class: 'controls'}, el('strong', {text: 'Listen'}),
        el('label', {}, layers.origOn, ' Original (pvoc synth of the analysis file) '), layers.origVol,
        el('label', {}, layers.pitchOn, ' Pitch '), layers.pitchKind, layers.pitchVol, layers.play);
    }
    return {
      mountSource(holder) {
        canvas = el('canvas', {id: 'getpitchSpectrum', class: 'canvas', style: 'width:100%;height:300px;touch-action:none', 'aria-label': 'Spectrum of the analysis file with the pitch found by CDP'});
        readout = el('div', {class: 'subtle', role: 'status', text: 'Spectrum of the analysis file (amplitude of each channel at its frequency). After a run, the pitch CDP finds is drawn in orange. Drag the dashed lines to set -l and -h.'});
        topSel = el('select', {id: 'getpitchTop', 'aria-label': 'Highest frequency shown'}, ...[['1000', '1 kHz'], ['2000', '2 kHz'], ['4000', '4 kHz'], ['8000', '8 kHz'], ['nyquist', 'Nyquist']].map(([v, t]) => new Option('Show up to ' + t, v)));
        topSel.value = '4000'; topSel.onchange = draw;
        harmonicsBox = el('input', {type: 'checkbox', id: 'getpitchHarmonics', checked: true}); harmonicsBox.onchange = draw;
        canvas.onpointermove = move; canvas.onpointerdown = down; canvas.onlostpointercapture = () => { drag = null; draw(); };
        holder.append(el('div', {}, el('h3', {text: 'Spectrum and pitch found by CDP'}), canvas, readout,
          el('div', {class: 'controls'}, topSel, el('label', {}, harmonicsBox, ' Show harmonics 2–8 of the pitch'),
            el('span', {class: 'subtle', text: 'Bottom strip (mode 1): orange = no pitch (−1), dark = no sound (−2).'})), mixer(),
          el('p', {class: 'subtle', text: 'Listening only. The pitch layer follows the last run: CDP’s tone file (the outfile, resynthesised with pvoc synth) or a sine. Unpitched windows sound as noise in CDP’s tone file and as silence in the sine.'})));
        new ResizeObserver(draw).observe(canvas);
      },
      sourceLoaded() { stop(); synthJob?.cancel(); trace = null; toneBytes = null; wavs = {}; imageKey = ''; draw(); },
      update: draw, render: draw,
      // Reads the outputs of the mode: tone file, binary pitch file or breakpoint text.
      rendered(data) {
        stop(); trace = null; delete wavs.tone;
        const tone = (data.outs || []).find(o => /^out\.(ana|pvx)$/.test(o.name));
        toneBytes = tone ? {bytes: tone.bytes, ext: tone.name.split('.').pop()} : null;
        const frq = (data.outs || []).find(o => /\.frq$/.test(o.name)), txt = (data.outs || []).find(o => /\.txt$/.test(o.name));
        if (frq) {
          const p = REPITCH.parsePitchData(frq.bytes);
          trace = {kind: 'frq', rate: p.frameRate, points: Array.from(p.values, (v, i) => [i / p.frameRate, v])};
        } else if (txt) {
          const points = new TextDecoder().decode(txt.bytes).split('\n').map(l => l.trim().split(/\s+/).map(Number)).filter(r => r.length >= 2 && r.every(Number.isFinite));
          trace = {kind: 'brk', points};
        }
        draw();
      },
      get trace() { return trace; }
    };
  };
  R.process('repitchgetpitch', 'getpitch', {
    sourceFile: CDP.analysisSource.wav, modes: [{label: 'Binary pitch file (.frq)'}, {label: 'Breakpoint text file (time, Hz)'}],
    intro: 'Find the pitch of each analysis window. Mode 1 writes a binary pitch file for the other REPITCH processes; mode 2 writes a text file of time and frequency pairs. Load a mono WAV, or an analysis file from PVOC ANAL mode 1.',
    params: [
      S.number('t', 'Tuning range within which harmonics count as in tune', [0, 6], 1, 'semitones', {flag: '-t', native: 'R'}),
      S.integer('g', 'Adjacent pitched windows needed to register a pitch', [0, S.frames], 2, 'windows', {flag: '-g', native: 'M'}),
      S.number('s', 'Signal to noise ratio: quieter windows count as noise', [0, 1000], 80, 'dB', {flag: '-s', native: 'S'}),
      S.integer('n', 'How many of the 8 loudest peaks must be harmonics', [1, 8], 5, '', {flag: '-n', native: 'H'}),
      S.number('l', 'Lowest acceptable pitch', [10, top], 10, 'Hz', {flag: '-l', native: 'L', rangeText: '10 Hz to nyquist ÷ 8'}),
      S.number('h', 'Highest acceptable pitch', [10, top], top, 'Hz', {flag: '-h', native: 'T', rangeText: '10 Hz to nyquist ÷ 8'}),
      S.number('d', 'Pitch error accepted in data reduction', [.00002, 12], .25, 'semitones', {flag: '-d', native: 'i', modes: [2], note: 'default an eighth tone'}),
      S.toggle('a', '-a', 'Alternative pitch-finding algorithm (avoid with fewer than 2 harmonics)'),
      S.toggle('z', '-z', 'Keep unpitched windows as −1 (default: interpolate between pitched windows)', {modes: [1]})
    ],
    argv: ['@out', '@module:textResult', 't', 'g', 's', 'n', 'l', 'h', 'd', 'a', 'z'],
    outputPath: () => '/out.ana', outPattern: '^out\\.(ana|frq|txt)$',
    transformCommand: (cmd, ctx) => ctx.source?.ext === 'pvx' ? {...cmd, argv: cmd.argv.map(a => a === '/out.ana' ? '/out.pvx' : a)} : cmd,
    check: s => s.h <= s.l ? 'The highest pitch must be above the lowest (CDP: “Impossible pitch range”).' : '',
    resultTitle: 'Pitch analysis',
    modules: [{use: 'getpitchSpectrum'},
      {use: 'pitchResult', key: 'textResult', name: () => 'pitch', textModes: [2], textLabel: 'Breakpoint file written by CDP (time, Hz)',
        argument: c => c.mode === 1 ? '/out.frq' : '/out.txt'},
      {use: 'getpitchTone'}],
    notes: [{id: 'BLUR-002', text: 'The tone analysis file keeps the container of the input: .pvx in, .pvx out.'}]
  });
})();
