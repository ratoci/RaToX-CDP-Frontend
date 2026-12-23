// REPITCH pages · shared source, interface modules and settings (design: archive/working-papers/design-notes/repitch-design.md).
// Pitch data in CDP8 is a float WAV with one value per analysis window: Hz, or −1 (no pitch, NOT_PITCH) and −2 (no sound,
// NOT_SOUND) (include/globcon.h). A transposition file has the same layout with a frequency ratio per window. The header's
// sfif properties give "is a pitch file" or "is a transpos file", "arate" (windows per second, float) and the original
// sample rate. Ranges below come from CDP8 dev/cdp2k/tklib1.c (get_maxmode, set_param_ranges) and dev/repitch/ap_repitch.c.
(() => {
  const {el, download, surface, line, fmt, seconds, clamp} = CDP.util;
  const NOT_PITCH = -1, NOT_SOUND = -2;
  const shiftRange = [-96, 96];
  const midiOf = hz => 69 + 12 * Math.log2(hz / 440), hzOf = m => 440 * 2 ** ((m - 69) / 12);
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  // Note name with the deviation in cents.
  function noteName(m) {
    const r = Math.round(m), c = Math.round((m - r) * 100);
    return NAMES[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + '¢' : '');
  }

  // ---- CDP binary pitch and transposition files: read by the shared reader in defs/pitch-data.js
  function parsePitchData(bytes) {
    try { return CDP_PITCH_DATA.parse(bytes); }
    catch (e) { throw /non-finite/.test(e.message) ? e : Error('Choose a CDP binary pitch file (.frq), made by REPITCH GETPITCH or REPITCH GENERATE.'); }
  }
  // Number of pitched, unpitched and silent windows. −1 = no pitch, −2 = no sound.
  function counts(values, kind) {
    let pitched = 0, unpitched = 0, silent = 0;
    for (const v of values) if (kind === 'transpos' || v > 0) pitched++; else if (v === NOT_SOUND) silent++; else unpitched++;
    return {pitched, unpitched, silent};
  }
  // One line of text about a pitch file.
  function summary(s) {
    const c = counts(s.values, s.kind);
    return (s.kind === 'pitch' ? 'CDP pitch data' : 'CDP transposition data') + ' · ' + s.frames + ' windows · ' + seconds(s.d) + ' · ' +
      fmt(s.frameRate, 5) + ' windows/s · ' + s.rate + ' Hz source' + (s.kind === 'pitch' ? ' · ' + c.pitched + ' pitched, ' + c.unpitched + ' no pitch, ' + c.silent + ' no sound' : '');
  }
  const source = CDP.wavInput({
    label: 'Load pitch file', prompt: 'Load a binary pitch file (.frq) from REPITCH GETPITCH or GENERATE', accept: '.frq',
    parse(bytes) { const s = parsePitchData(bytes); if (s.kind !== 'pitch') throw Error('This is a transposition file. Load a pitch file (.frq).'); return s; },
    summary, path: () => '/in.frq'
  }, 'pitch');

  // ---- MODULE: Pitch view (REPITCH, process-specific to this family)
  // One pitch axis with note names for the input trace (grey), the rendered result (colour) and the controls that are
  // pitches. A transposition result is drawn applied to the input trace. Bottom strip: orange = no pitch (−1), dark = no
  // sound (−2). opts: {key, input(ctx) → pitch data to draw as input (default: the source), lines(ctx) → MIDI values
  // drawn as dashed lines (QUANTISE q-set), mean: curve id drawn as a pitch line (EXAG, INVERT, SMOOTH meanpch),
  // shift: {curve, mode → 'ratio'|'oct'|'st'} a transposition lane drawn applied to the input (TRANSPOSE[F] modes 1–3),
  // shiftField: fixed semitone field edited by dragging the input, bounds: [{id, label, colour}] for draggable MIDI limits,
  // previous: compare the previous successful render on the same input and relabel Render after success,
  // help}. Other modules call setResult(data) with parsed pitch data.
  CDP.modules.pitchView = (ctx, opts = {}) => {
    let canvas, readout, result = null, previous = null, view = null, playing = null, drag = null, renderedShift = null;
    const input = () => opts.input ? opts.input(ctx) : ctx.source;
    // The result as a pitch trace. A transposition result is applied to the input trace first.
    const resultTrace = (data = result) => {
      if (!data) return null;
      if (data.kind === 'pitch') return data;
      const s = input(); if (!s || s.kind !== 'pitch') return null;   // a transposition result, applied to the input trace
      return {...data, kind: 'pitch', values: data.values.map((r, i) => { const v = s.values[Math.min(i, s.frames - 1)]; return v > 0 ? v * r : v; })};
    };
    // Ratio of the shift being previewed at time t, or null when there is nothing to preview.
    const shiftAt = t => {
      if (opts.shiftField) {
        const semitones = ctx.state[opts.shiftField];
        return Number.isFinite(semitones) && semitones >= shiftRange[0] && semitones <= shiftRange[1] &&
          semitones !== 0 && semitones !== renderedShift ? 2 ** (semitones / 12) : null;
      }
      if (!opts.shift || !ctx.curves) return null;
      const m = opts.shift.mode(ctx.mode); if (!m) return null;
      const v = ctx.curves.valueAt(opts.shift.curve[m], t);
      return m === 'ratio' ? v : m === 'oct' ? 2 ** v : 2 ** (v / 12);
    };
    // Vertical range of the view, from all visible traces.
    function range() {
      if (drag) return drag.view;
      const vals = [];
      const s0 = input(), step = s0 ? Math.max(1, Math.floor(s0.frames / 2000)) : 1;
      for (const s of [s0, resultTrace(), resultTrace(previous)]) if (s) for (let i = 0; i < s.frames; i += step) if (s.values[i] > 0) vals.push(midiOf(s.values[i]));
      if (s0 && shiftAt(0) !== null) for (let i = 0; i < s0.frames; i += step) if (s0.values[i] > 0) vals.push(midiOf(s0.values[i] * shiftAt(i / s0.frameRate)));
      if (!vals.length) for (const m of opts.lines?.(ctx) || []) vals.push(m);   // the set lines are clipped to the trace's range
      if (!vals.length) return [48, 72];
      let lo = Infinity, hi = -Infinity; for (const v of vals) { if (v < lo) lo = v; if (v > hi) hi = v; }
      lo = Math.floor(lo) - 2; hi = Math.ceil(hi) + 2; if (hi - lo < 12) { const c = (lo + hi) / 2; lo = Math.floor(c - 6); hi = lo + 12; }
      return [lo, hi];
    }
    const duration = () => Math.max(input()?.d || 0, result?.d || 0, previous?.d || 0, ctx.curves && !ctx.source ? ctx.curves.duration : 0) || 1;
    function draw() {
      const g = canvas && surface(canvas); if (!g) return;
      const {ctx: c, w, h} = g, strip = 8, ph = h - strip - 2, D = duration();
      const [lo, hi] = view = range(), y = m => ph - (m - lo) / (hi - lo) * ph, x = t => t / D * w;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
      for (let m = Math.ceil(lo); m <= hi; m++) {
        const k = (m % 12 + 12) % 12, black = [1, 3, 6, 8, 10].includes(k);
        if (black && (hi - lo) <= 36) { c.fillStyle = '#1b3437'; c.fillRect(0, y(m + .5), w, y(m - .5) - y(m + .5)); }
        if (k === 0) line(c, 0, y(m), w, y(m), '#3c5a5c');
        if (k === 0 || (hi - lo <= 24 && !black)) { c.fillStyle = '#7f9b95'; c.fillText(noteName(m), 3, y(m) + 4); }
      }
      for (const m of (opts.lines?.(ctx) || []).filter(m => m >= lo && m <= hi)) { c.setLineDash([5, 4]); line(c, 0, y(m), w, y(m), '#5b8fd8'); c.setLineDash([]); }
      // Draws one trace. Unpitched windows interrupt the line.
      const trace = (s, ink, width, map = v => v, showStrip = true) => {
        if (!s) return; c.strokeStyle = ink; c.lineWidth = width; c.beginPath(); let on = false;
        const step = Math.max(1, Math.floor(s.frames / (w * 4)));   // a long file (REPITCH-001) is drawn from every step-th window
        for (let i = 0; i < s.frames; i += step) {
          const v = map(s.values[i], i / s.frameRate);
          if (v > 0) { const px = x(i / s.frameRate), py = y(midiOf(v)); if (on) c.lineTo(px, py); else c.moveTo(px, py); on = true; } else on = false;
        }
        c.stroke();
        if (!showStrip) return;
        for (let i = 0; i < s.frames; i += step) {
          const v = s.values[i]; if (v > 0) continue;
            c.fillStyle = v === NOT_SOUND ? '#41504f' : '#c2772e'; c.fillRect(x(i / s.frameRate), h - strip, Math.max(1, w * step / (D * s.frameRate)), strip);
        }
      };
      const s = input(), r = resultTrace();
      trace(s, r ? '#76908c' : '#c1d4b5', r ? 1 : 1.5);
      if (s && shiftAt(0) !== null) trace(s, opts.shiftField ? '#7fb6ff' : '#e0a040', 1.5, (v, t) => v > 0 ? v * shiftAt(t) : v);
      if (opts.mean && ctx.curves && ctx.module && opts.meanOn?.(ctx) !== false) {
        c.strokeStyle = '#7fb6ff'; c.lineWidth = 2; c.beginPath();
        for (let px = 0; px <= w; px += 2) { const m = ctx.curves.valueAt(opts.mean, px / w * D); if (px) c.lineTo(px, y(m)); else c.moveTo(px, y(m)); }
        c.stroke();
      }
      trace(resultTrace(previous), '#83755b', 1, undefined, false);
      trace(r, '#e0a040', 1.5);
      for (const bound of opts.bounds || []) {
        const value = ctx.state[bound.id];
        if (!Number.isFinite(value)) continue;
        const py = clamp(y(value), 8, ph - 8);
        c.setLineDash([6, 3]);
        line(c, 0, py, w, py, bound.colour, 2);
        c.setLineDash([]);
        c.fillStyle = bound.colour;
        c.textAlign = 'right';
        c.fillText(bound.label + ' ' + fmt(value, 4), w - 5, py < 16 ? py + 11 : py - 4);
        c.textAlign = 'left';
      }
      line(c, 0, h - strip - 1, w, h - strip - 1, '#3f5555');
    }
    // Starts a drag of a limit line or of the whole trace.
    function pitchDrag(e) {
      if (!view || !input() || e.button !== 0) return;
      const box = canvas.getBoundingClientRect(), y = e.clientY - box.top, height = box.height - 10;
      const [lo, hi] = view;
      const bound = (opts.bounds || []).map(b => ({id: b.id,
        distance: Math.abs(y - clamp(height * (hi - ctx.state[b.id]) / (hi - lo), 8, height - 8))
      })).sort((a, b) => a.distance - b.distance)[0];
      if (!opts.shiftField && !(bound?.distance <= 12)) return;
      drag = {id: opts.shiftField || bound.id, pointer: e.pointerId, view, y, height, start: ctx.state[opts.shiftField || bound.id]};
      canvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
    // Dragging writes the value into the parameter field.
    function movePitch(e) {
      if (!drag || drag.pointer !== e.pointerId) return false;
      const [lo, hi] = drag.view, y = e.clientY - canvas.getBoundingClientRect().top;
      const f = document.getElementById('f-' + drag.id);
      const value = opts.shiftField ? drag.start + (drag.y - y) * (hi - lo) / drag.height : hi - y * (hi - lo) / drag.height;
      f.value = clamp(Math.round(value * 100) / 100, Number(f.min), Number(f.max));
      f.dispatchEvent(new Event('input'));
      return true;
    }
    // Hover reads time, input pitch and result pitch.
    function hover(e) {
      if (!view) return; const b = canvas.getBoundingClientRect(), t = (e.clientX - b.left) / b.width * duration();
      const at = s => { if (!s) return null; const v = s.values[clamp(Math.floor(t * s.frameRate), 0, s.frames - 1)]; return v > 0 ? noteName(midiOf(v)) + ' (' + fmt(v, 5) + ' Hz)' : v === NOT_SOUND ? 'no sound' : 'no pitch'; };
      const a = at(input()), r = at(resultTrace());
      readout.textContent = fmt(t, 4) + ' s' + (a ? ' · input ' + a : '') + (r ? ' · result ' + r : '');
    }
    // Listening aid, not a CDP render: a sine at the trace's pitch, silent where the trace has no pitch.
    function play(s) {
      if (playing) { playing.close(); playing = null; return; }
      if (!s) return; if (s.d > 600) return;   // a listening aid for files up to 10 minutes
      const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + .05;
      o.type = 'triangle'; g.gain.value = 0;
      for (let i = 0; i < s.frames; i++) { const v = s.values[i], t = t0 + i / s.frameRate; if (v > 0) { o.frequency.setValueAtTime(v, t); g.gain.setValueAtTime(.15, t); } else g.gain.setValueAtTime(0, t); }
      g.gain.setValueAtTime(0, t0 + s.d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + s.d + .05);
      o.onended = () => { ac.close(); if (playing === ac) playing = null; }; playing = ac;
    }
    // opts.place 'result': a generator page has no source section, so the view goes with the result.
    const mount = holder => {
        canvas = el('canvas', {class: 'canvas', style: 'width:100%;height:220px', 'aria-label': 'Pitch trace: input in grey, result in colour'});
        readout = el('div', {class: 'subtle', text: opts.help || (opts.noInput ? 'The pitch file CDP writes. Bottom strip: orange = no pitch (−1), dark = no sound (−2).' : 'Grey: input pitch trace. Colour: the rendered result. Bottom strip: orange = no pitch (−1), dark = no sound (−2).')});
        canvas.onpointermove = e => { if (!movePitch(e)) hover(e); };
        if (opts.shiftField || opts.bounds) {
          canvas.style.touchAction = 'none';
          canvas.onpointerdown = pitchDrag;
          canvas.onlostpointercapture = () => { drag = null; draw(); };
        }
        const playIn = el('button', {text: 'Play input as tone', hidden: !!opts.noInput, onclick: () => play(input())});
        const playOut = el('button', {text: 'Play result as tone', onclick: () => play(resultTrace())});
        holder.append(el('div', {}, el('h3', {text: opts.title || 'Pitch trace'}), canvas, readout,
          el('div', {class: 'controls'}, playIn, playOut, el('span', {class: 'subtle', text: opts.previous ? 'Tones follow the pitch trace. The previous render is shown as a faint line.' : 'A sine at the traced pitch, for listening only.'}))));
        new ResizeObserver(draw).observe(canvas);
    };
    return {
      [opts.place === 'result' ? 'mountResult' : 'mountSource']: mount,
      update: draw, render: draw,
      sourceLoaded() {
        result = previous = drag = renderedShift = null;
        draw();
      },
      // Takes a new result; the previous one can stay visible for comparison.
      setResult(data) {
        if (opts.previous) previous = result;
        result = data;
        if (opts.shiftField) renderedShift = ctx.state[opts.shiftField];
        draw();
      },
      get previous() { return previous; },
      get view() { return view; }
    };
  };

  // ---- MODULE: Pitch data result (key 'textResult'). The binary file CDP writes, unchanged; drawn on the Pitch view.
  // opts: {name(mode) → file stem, textModes (modes that write a text file instead: the standard Text result shows them)}.
  CDP.modules.pitchResult = (ctx, opts = {}) => {
    let asset = null, info, save, binaryBox;
    const text = opts.textModes && CDP.modules.textResult(ctx, {modes: opts.textModes, label: opts.textLabel || 'Text file written by CDP', name: (opts.name?.(ctx.mode) || 'pitch') + '.txt'});
    const textMode = () => !!opts.textModes?.includes(ctx.mode);
    return {
      mountResult(holder) {
        info = el('p', {class: 'subtle', text: 'Render to see the pitch data CDP writes.'});
        save = el('button', {id: 'pitchSave', text: 'Download pitch file', disabled: true, onclick: () => download(asset.name, asset.data.bytes, 'application/octet-stream')});
        binaryBox = el('div', {}, el('h3', {text: 'Pitch data written by CDP'}), info, save); holder.append(binaryBox);
        if (text) { const t = el('div'); holder.append(t); text.mountResult(t); }
        this.update();
      },
      // Reads the binary file CDP wrote, describes it and offers the download.
      rendered(data) {
        if (textMode()) { const t = (data.outs || []).find(o => /\.txt$/.test(o.name)); return text.rendered(t ? {...data, out: t.bytes} : data); }
        const out = (data.outs || []).find(o => /\.(frq|trn)$/.test(o.name)) || {bytes: data.out};
        const parsed = parsePitchData(out.bytes), stem = (ctx.source?.name || 'generated').replace(/\.[^.]+$/, '');
        asset = {data: parsed, name: stem + '-' + (opts.name?.(ctx.mode) || 'repitch') + (parsed.kind === 'pitch' ? '.frq' : '.trn')};
        info.textContent = summary(parsed); save.disabled = false; save.textContent = 'Download ' + asset.name;
        ctx.module('pitchView')?.setResult(parsed);
        const c = counts(parsed.values, parsed.kind);
        return 'Rendered · ' + parsed.frames + ' windows' + (parsed.kind === 'pitch' ? ', ' + c.pitched + ' pitched' : ' of transposition data');
      },
      argument: () => opts.argument?.(ctx) ?? null,
      update() { if (binaryBox) binaryBox.hidden = textMode(); text?.update?.(); },
      hasData: () => textMode() ? text.hasData() : asset !== null,
      get bytes() { return textMode() ? undefined : asset?.data.bytes; }, get text() { return text?.text; }, files: () => text?.files?.() || []
    };
  };

  // ---- MODULE: Transposition file input (TRANSPOSE and TRANSPOSEF mode 4). The transposition file (input 2), and an
  // optional pitch file of the same sound, for display only.
  CDP.modules.transposfInputs = ctx => {
    let trn = null, ref = null, msgT, msgR, wrap;
    // A picker for a second pitch file.
    const load = (accept, onBytes, msg) => {
      const input = CDP.util.el('input', {type: 'file', accept});
      input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return;
        try { onBytes(parsePitchData(new Uint8Array(await f.arrayBuffer())), f.name); msg.textContent = f.name; ctx.markChanged(); ctx.update(); ctx.module('pitchView')?.setResult(ctx.mode === 4 ? trn : null); }
        catch (e) { msg.textContent = e.message; } };
      return input;
    };
    return {
      mount(holder) {
        const el = CDP.util.el;
        msgT = el('span', {role: 'status', text: 'Choose a file.'}); msgR = el('span', {role: 'status', class: 'subtle', text: 'Optional, for the display.'});
        const t = load('.trn,.frq', d => { if (d.kind !== 'transpos') throw Error('This is a pitch file. Load a transposition file (mode 2 of SMOOTH, QUANTISE and the other REPITCH processes).'); trn = d; }, msgT);
        const r = load('.frq', d => { if (d.kind !== 'pitch') throw Error('Load a pitch file (.frq) of the same sound.'); ref = d; }, msgR);
        wrap = el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Load transposition file (transpos)', t), msgT);
        holder.append(wrap, el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Load pitch file of the source', r), msgR));
      },
      update() { if (wrap) wrap.hidden = ctx.mode !== 4; },
      inputFiles() {
        const inputs = ctx.source ? {[CDP.analysisSource.path(ctx.source)]: ctx.source.bytes} : {};
        if (ctx.mode === 4 && trn) inputs['/transpos.trn'] = trn.bytes;
        return inputs;
      },
      earlyProblem: () => ctx.mode === 4 && !trn ? 'Load a transposition file before rendering.' : '',
      get reference() { return ref; }
    };
  };
  // ---- shared settings
  const frameMs = (d, r, c, s) => 1000 / (s?.frameRate || 44100 / 128);
  const outputModes = [{label: 'Pitch file out'}, {label: 'Transposition file out'}];
  const outName = (key, mode) => key + (mode === 2 ? '-transposition' : '');
  const midiRange = [0, 127];   // MIDIMIN–MIDIMAX (include/speccon.h)
  const process = (key, argv0, def) => CDP.process({
    key, title: 'REPITCH ' + argv0.toUpperCase(), processId: 'cdp.repitch.' + argv0, program: 'repitch', argv0, engine: ['repitch'],
    paths: {cdp: 'Spectral domain › REPITCH › ' + argv0.toUpperCase(), command: 'repitch ' + argv0}, manual: key,
    textResult: true, ...def});
  // The contour pages take the same pitch source and write the same native binary result.
  function contour(key, def, view = {}) {
    const isTransposition = def.isTransposition || (mode => mode === 2);
    process('repitch' + key, key, {
      sourceFile: source, modes: outputModes, dataPanel: true,
      timeline: {sourceClock: true, sectionTitle: 'Pitch-file timeline'},
      resultTitle: 'Pitch data result',
      outputPath: mode => isTransposition(mode) ? '/out.trn' : '/out.frq',
      outPattern: '^out\\.(frq|trn)$',
      ...def,
      modules: [
        {use: 'pitchView', ...view},
        {use: 'pitchResult', key: 'textResult', name: mode => outName(key, isTransposition(mode) ? 2 : 1)},
        ...(def.modules || [])
      ]
    });
  }
  window.REPITCH = {contour, shiftRange,NOT_PITCH, NOT_SOUND, midiOf, hzOf, noteName, parsePitchData, summary, source, frameMs, outputModes, outName, midiRange, process};
})();
