// SHRINK · definition for cdp-lib
// CDP: shrink shrink 1-3 infile outfile shrinkage gap contract dur spl [-ssmall] [-mmin] [-rrnd] [-n] [-i]
//      shrink shrink 4   infile outfile time shrinkage gap contract dur spl [-ssmall] [-mmin] [-rrnd] [-n] [-i]
//      shrink shrink 5   infile generic shrinkage wsiz contract aft spl [-ssmall] [-mmin] [-rrnd] [-llen] [-ggate] [-qskew] [-n] [-i] [-e] [-o]
//      shrink shrink 6   infile generic peaktimes shrinkage wsiz contract aft spl [-ssmall] [-mmin] [-rrnd] [-llen] [-ggate] [-n] [-i] [-e] [-o]
// Modes 5 and 6 write one WAV per event plus a mixfile; the page lists them and builds a full mix from the mixfile.
// This file adds two SHRINK modules (source marks, result files) and the worker job that builds the mix.
(function () {
  const {$, clamp, line, el, seconds} = CDP.util;
  const numbers = () => ($('list')?.value || '').trim().split(/\s+/).filter(Boolean).map(Number);

  // Mode 4: click or drag on the waveform sets the shrink centre. Mode 6: click places a peak, drag moves it.
  CDP.modules.shrinkMarks = function (ctx) {
    let peakIndex = -1, peakDrag = null;
    const changed = () => { ctx.markChanged(); ctx.update(); ctx.redrawSource(); render(); };
    function render() {
      $('peakPanel').hidden = ctx.mode !== 6;
      $('peakDelete').disabled = peakIndex < 0 || peakIndex >= numbers().length;
    }
    function writePeaks(times) { $('list').value = times.map(t => Number(t.toFixed(10))).join(' '); changed(); }
    function mountSource(holder) {
      holder.append(el('div', {id: 'peakPanel', hidden: true, html: '<label>Peak positions (peaktimes, 0–source duration in seconds, ascending) <input id="list"></label> <button id="peakDelete">Delete selected peak</button> <button id="clearList">Clear all peaks</button>'}));
      $('list').oninput = () => { peakIndex = -1; changed(); };
      $('clearList').onclick = () => { $('list').value = ''; $('list').oninput(); };
      $('peakDelete').onclick = () => { const times = numbers(); if (peakIndex < 0) return; times.splice(peakIndex, 1); peakIndex = -1; writePeaks(times); };
    }
    const pointerTime = e => { const b = $('source').getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 1) * ctx.source.d; };
    function pointerDown(e) {
      const source = ctx.source; if (!source || e.button !== 0 || ![4, 6].includes(ctx.mode)) return false;
      const t = Math.round(pointerTime(e) * source.rate) / source.rate;
      if (ctx.mode === 4) { ctx.state.point = t; ctx.touch('point'); ctx.markChanged(); ctx.sync(); }
      else {
        const times = numbers(), tolerance = 7 * source.d / $('source').getBoundingClientRect().width;
        if (times.some((v, i) => !Number.isFinite(v) || v < 0 || v > source.d || (i && v <= times[i - 1]))) return true;
        let distance = tolerance; peakIndex = -1;
        times.forEach((v, i) => { if (Math.abs(v - t) <= distance) { distance = Math.abs(v - t); peakIndex = i; } });
        if (peakIndex < 0) { times.push(t); times.sort((a, b) => a - b); peakIndex = times.indexOf(t); }
        writePeaks(times);
      }
      peakDrag = e.pointerId; $('source').setPointerCapture(e.pointerId); return true;
    }
    function pointerMove(e) {
      const source = ctx.source; if (peakDrag !== e.pointerId || !source) return false;
      const frame = Math.round(pointerTime(e) * source.rate);
      if (ctx.mode === 4) { ctx.state.point = frame / source.rate; ctx.markChanged(); ctx.sync(); }
      if (ctx.mode === 6) {
        const times = numbers(), i = peakIndex;
        if (i < 0 || i >= times.length) return true;
        const lo = i ? Math.floor(times[i - 1] * source.rate + 1e-7) + 1 : 0;
        const hi = i + 1 < times.length ? Math.ceil(times[i + 1] * source.rate - 1e-7) - 1 : source.samples.length - 1;
        if (lo <= hi) { times[i] = clamp(frame, lo, hi) / source.rate; writePeaks(times); }
      }
      return true;
    }
    function pointerLost() { if (peakDrag === null) return false; peakDrag = null; return true; }
    function drawSource(box) {
      if (ctx.mode !== 4 && ctx.mode !== 6) return;
      const {ctx: c, w, h} = box, d = ctx.source.d, times = ctx.mode === 4 ? [ctx.state.point] : numbers();
      times.forEach((t, i) => { if (Number.isFinite(t)) { const x = t / d * w; line(c, x, 0, x, h, ctx.mode === 4 || i === peakIndex ? '#ffd269' : '#ffad85', 2); } });
    }
    // A new WAV clears the peaks.
    function sourceLoaded(had) { if (had) { $('list').value = ''; peakIndex = -1; changed(); } }
    function argument(tables) { tables['/data.txt'] = numbers().join('\n') + '\n'; return '/data.txt'; }
    function save() { return {list: $('list').value}; }
    function restore(p) { $('list').value = p.list ?? ''; }
    return {mountSource, render, update: render, pointerDown, pointerMove, pointerLost, drawSource, sourceLoaded, argument, save, restore};
  };

  // Result files: the full mix (modes 5–6) first, then the event WAVs, then the mixfile and timing data.
  CDP.modules.shrinkFiles = function (ctx) {
    let files = {}, base = '';
    function mountResult(holder) {
      holder.append(el('div', {id: 'filesPanel', hidden: true, html: '<label>Result file <select id="files"></select></label> <button id="bundle">Download all as ZIP</button><pre id="sidecar"></pre>'}));
      $('files').onchange = choose;
      $('bundle').onclick = () => { const a = el('a', {href: URL.createObjectURL(zip(files)), download: base + '-shrink.zip'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    }
    function choose() {
      const name = $('files').value, bytes = files[name], wav = /\.wav$/i.test(name);
      $('sidecar').textContent = wav ? '' : new TextDecoder().decode(bytes);
      ctx.showResult(bytes, {wav, filename: name === 'out.wav' ? base + '-shrink.wav' : name, downloadText: wav ? 'Download WAV' : 'Download mixfile'});
    }
    function rendered(data, source) {
      const names = data.outs.map(o => o.name);
      if (!names.length || !names[0].endsWith('.wav')) throw Error('CDP returned no audio segments.');
      files = Object.fromEntries(data.outs.map(o => [o.name, o.bytes])); base = source.name.replace(/\.wav$/i, '');
      $('files').replaceChildren(...names.map(n => new Option(n.endsWith('.wav') ? n : (/^\S+\.wav\s/i.test(new TextDecoder().decode(files[n])) ? n + ' (CDP mixfile)' : n + ' (timing data)'), n)));
      $('files').value = names[0]; $('filesPanel').hidden = names.length === 1; choose();
      const first = CDP.util.parseWave(files[names[0]], true);
      return 'Rendered · ' + names.filter(n => n.endsWith('.wav')).length + ' WAV · ' + first.channels + ' ch · ' + first.rate + ' Hz' + (data.mixError ? ' · Full mix unavailable: ' + data.mixError : '');
    }
    return {mountResult, rendered};
  };
  function zip(files) {
    const parts = [], directory = []; let offset = 0;
    const header = n => { const b = new Uint8Array(n), v = new DataView(b.buffer); return {b, u16: (i, x) => v.setUint16(i, x, true), u32: (i, x) => v.setUint32(i, x, true)}; };
    for (const [name, data] of Object.entries(files)) {
      const filename = new TextEncoder().encode(name); let crc = -1;
      for (const byte of data) { crc ^= byte; for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
      crc = (~crc) >>> 0;
      const h = header(30); h.u32(0, 0x04034b50); h.u16(4, 20); h.u32(14, crc); h.u32(18, data.length); h.u32(22, data.length); h.u16(26, filename.length); parts.push(h.b, filename, data);
      const d = header(46); d.u32(0, 0x02014b50); d.u16(4, 20); d.u16(6, 20); d.u32(16, crc); d.u32(20, data.length); d.u32(24, data.length); d.u16(28, filename.length); d.u32(42, offset); directory.push(d.b, filename);
      offset += 30 + filename.length + data.length;
    }
    const end = header(22), count = Object.keys(files).length;
    end.u32(0, 0x06054b50); end.u16(8, count); end.u16(10, count); end.u32(12, directory.reduce((s, b) => s + b.length, 0)); end.u32(16, offset);
    return new Blob([...parts, ...directory, end.b]);
  }

  const modeIntro = m => m < 4 ? 'Each repetition shortens the source.' : m === 4 ? 'Click or drag on the waveform to set the shrink centre.' : m === 5 ? 'CDP detects peaks using the envelope window and gate. Each retained event becomes a WAV.' : 'Click to place a peak. Drag a marker to refine it, or edit its time below.';
  const def = {
    key: 'shrink', program: 'shrink', argv0: 'shrink', title: 'SHRINK', processId: 'cdp.shrink.shrink',
    paths: {cdp: 'Time domain › EXTEND › SHRINK', soundshaper: 'Soundfile › REVERB/DELAY › SHRINK (1–4) / SHRINK around PEAKS (5–6)', command: 'shrink shrink'},
    manual: 'shrink', engine: ['shrink'], refreshInitials: true,
    outputPath: m => m >= 5 ? 'out.wav' : '/out.wav',
    intro: modeIntro,
    modes: [{label: 'Trim end'}, {label: 'Trim both ends'}, {label: 'Trim start'}, {label: 'Around source point'}, {label: 'Detected peaks'}, {label: 'Specified peaks'}],
    params: [
      {id: 'point', native: 'time', type: 'number', desc: 'Shrink centre', range: [0, d => d], rangeText: '0–source duration in s', init: d => d / 2, modes: [4]},
      {id: 'shrink', native: 'shrinkage', type: 'number', desc: 'Length factor', range: [0, 1], init: .9},
      {id: 'gap', native: 'gap', type: 'number', desc: 'Initial onset spacing', range: [d => d, 60], rangeText: 'source duration–60 s', init: d => Math.min(60, 2 * d), modes: [1, 2, 3, 4]},
      {id: 'window', native: 'wsiz', type: 'number', desc: 'Envelope window', unit: 'ms', range: [1, 128], init: 50, modes: [5, 6]},
      {id: 'contract', native: 'contract', type: 'number', desc: 'Onset spacing factor', range: [0, 1], rangeText: 'shrinkage–1', init: 1},
      {id: 'dur', native: 'dur', type: 'number', desc: 'Minimum output duration', range: [d => 2 * d, 32767], rangeText: 'twice source duration–32767 s', init: d => Math.min(32767, d * 8), modes: [1, 2, 3, 4], common: 'duration'},
      {id: 'after', native: 'aft', type: 'number', desc: 'Begin shortening', range: [0, d => d], rangeText: '0 s to before source end', init: 0, modes: [5, 6]},
      {id: 'splice', native: 'spl', type: 'number', desc: 'Splice length', unit: 'ms', range: [2, 50], init: 5, common: 'splice'},
      {id: 'small', native: 'small', flag: '-s', type: 'number', desc: 'Minimum sound length', range: [0, (d, r, ch) => d * r * ch], rangeText: '0 = automatic, otherwise >2 splices in s', init: 0},
      {id: 'min', native: 'min', flag: '-m', type: 'number', desc: 'Minimum onset spacing', range: [0, 32767], rangeText: '0–32767 s, 0 = automatic', init: 0},
      {id: 'rnd', native: 'rnd', flag: '-r', type: 'number', desc: 'Timing randomisation', range: [0, 1], init: 0},
      {id: 'gate', native: 'gate', flag: '-g', type: 'number', desc: 'Relative peak threshold', range: [0, 1], init: 0, modes: [5, 6]},
      {id: 'len', native: 'len', flag: '-l', type: 'number', desc: 'Minimum length for even squeeze', range: [0, d => d], rangeText: '0–source duration in s', init: 0, modes: [5, 6]},
      {id: 'skew', native: 'skew', flag: '-q', type: 'number', desc: 'Envelope centre', range: [0, 1], rangeText: '0–1, 0 = off', init: .25, modes: [5]},
      {id: 'norm', flag: '-n', type: 'switch', desc: 'Equalise event levels'},
      {id: 'inverse', flag: '-i', type: 'switch', desc: 'Reverse each event'},
      {id: 'even', flag: '-e', type: 'switch', desc: 'Even squeeze', modes: [5, 6]},
      {id: 'omit', flag: '-o', type: 'switch', desc: 'Omit quiet events at final tempo', modes: [5, 6]}
    ],
    modules: [{use: 'shrinkMarks'}, {use: 'shrinkFiles'}],
    argv: m => [...(m === 4 ? ['point'] : m === 6 ? ['@module:shrinkMarks'] : []), 'shrink', m < 5 ? 'gap' : 'window', 'contract', m < 5 ? 'dur' : 'after', 'splice',
      'small', 'min', 'rnd', ...(m >= 5 ? ['len', 'gate'] : []), ...(m === 5 ? ['skew'] : []), 'norm', 'inverse', ...(m >= 5 ? ['even', 'omit'] : [])],
    check: (s, c) => {
      const d = c.source.d, r = c.source.rate, m = c.mode;
      if (s.contract < s.shrink) return 'Onset spacing factor must be at least the length factor.';
      if (m < 5 && s.min >= s.gap) return 'Minimum onset spacing must be less than the initial spacing.';
      if (m >= 5 && s.after >= d) return 'Begin shortening before the source ends.';
      if (s.small >= d * r * (c.source.channels || 1)) return 'Minimum sound length exceeds the native limit.';
      if (s.small > 0 && Math.round(s.small * r) <= 2 * Math.round(s.splice * r / 1000)) return 'Minimum sound length must exceed two splices.';
      if (m === 6) { const peaks = numbers(); if (!peaks.length || peaks.some((v, i) => !Number.isFinite(v) || v < 0 || v > d || (i && v <= peaks[i - 1]))) return 'Place at least one peak. Times must increase within the source.'; }
      return '';
    },
    // The render collects every file SHRINK writes and, in modes 5–6, mixes the events by the mixfile.
    workerCode: function (CUSTOM) {
      // SHRINK writes four columns: segment filename, onset seconds, channel count and gain.
      function assembleShrinkMix(files) {
        const decoder = new TextDecoder();
        const score = Object.keys(files).filter(name => !name.endsWith('.wav')).map(name => decoder.decode(files[name]).trim()).find(text => /^\S+\.wav\s/i.test(text));
        if (!score) throw Error('Missing SHRINK mixfile.');
        let rate = 0, channels = 0, frames = 0;
        const events = score.split(/\r?\n/).filter(row => row.trim()).map(row => {
          const [name, time, count, level] = row.trim().split(/\s+/);
          const onset = Number(time), gain = Number(level);
          if (!files[name] || !Number.isFinite(onset) || onset < 0 || !Number.isFinite(gain)) throw Error('Invalid mix row: ' + row);
          const wave = parseWave(files[name], true, true);
          if (Number(count) !== wave.channels || (rate && (rate !== wave.rate || channels !== wave.channels))) throw Error('Inconsistent format in ' + name);
          rate = wave.rate; channels = wave.channels;
          const start = Math.round(onset * rate);
          frames = Math.max(frames, start + wave.samples.length);
          return {start, gain, pcm: wave.pcm};
        });
        const size = frames * channels * 4;
        if (size > 0xffffffff - 48) throw Error('Full mix exceeds the WAV file size limit.');
        const bytes = new Uint8Array(56 + size), header = new DataView(bytes.buffer);
        const tag = (at, text) => { for (let i = 0; i < text.length; i++) bytes[at + i] = text.charCodeAt(i); };
        tag(0, 'RIFF'); header.setUint32(4, bytes.length - 8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
        header.setUint32(16, 16, true); header.setUint16(20, 3, true); header.setUint16(22, channels, true);
        header.setUint32(24, rate, true); header.setUint32(28, rate * channels * 4, true);
        header.setUint16(32, channels * 4, true); header.setUint16(34, 32, true);
        tag(36, 'fact'); header.setUint32(40, 4, true); header.setUint32(44, frames, true);
        tag(48, 'data'); header.setUint32(52, size, true);
        const mix = new Float32Array(bytes.buffer, 56);
        for (const {start, gain, pcm} of events) for (let c = 0; c < channels; c++) { let dst = start * channels + c; for (const sample of pcm[c]) { mix[dst] += sample * gain; dst += channels; } }
        return bytes;
      }
      CUSTOM.shrink = async (data, run) => {
        const outs = await run(data.argv, data.inputs, data.tables, /^out/), files = Object.fromEntries(outs.map(o => [o.name, o.bytes]));
        let mixError = '';
        if (Number(data.argv[1]) >= 5) { try { files['Full mix.wav'] = assembleShrinkMix(files); } catch (error) { mixError = error.message; } }
        const names = Object.keys(files).sort((a, b) => Number(b === 'Full mix.wav') - Number(a === 'Full mix.wav') || Number(!a.endsWith('.wav')) - Number(!b.endsWith('.wav')) || a.localeCompare(b, undefined, {numeric: true}));
        return {outs: names.map(name => ({name, bytes: files[name]})), mixError};
      };
    }
  };
  // Every render goes through the SHRINK job (all output files, plus the mix).
  def.modules.push({use: 'shrinkJob'});
  CDP.modules.shrinkJob = function (ctx) {
    return {renderJob: () => { const {argv, tables} = CDP.page.command(); return {message: {custom: 'shrink', argv, tables, inputs: {'/in.wav': ctx.source.bytes}}, commandText: 'shrink ' + argv.join(' '), tables}; }};
  };
  // Presets from the earlier SHRINK editor ({process: 'shrink', settings, marks}) and presets with a flag string.
  def.importPreset = function (p, c, current) {
    const opts = {s: 'small', m: 'min', r: 'rnd', l: 'len', g: 'gate', q: 'skew', n: 'norm', i: 'inverse', e: 'even', o: 'omit'};
    const initial = () => Object.fromEntries(def.params.map(q => [q.id, q.type === 'switch' ? false : typeof q.init === 'function' ? q.init(c.d, c.rate) : q.init]));
    if (p?.process === 'shrink' && p.settings) {
      if (!c.source) throw Error('Load the source WAV before recalling this preset.');
      const m = p.mode, values = p.settings[m] || {};
      if (!Number.isInteger(m) || m < 1 || m > 6 || !Array.isArray(p.marks)) throw Error('Invalid Shrink preset.');
      if (p.sources?.length && !p.sources.includes(c.source.name)) throw Error('Load the WAV named in this preset.');
      const parameters = {...initial()};
      const names = [...(m === 4 ? ['point'] : []), 'shrink', m < 5 ? 'gap' : 'window', 'contract', m < 5 ? 'dur' : 'after', 'splice'];
      const defaults = [...(m === 4 ? [.4] : []), .8, m < 5 ? 1 : 20, .9, m < 5 ? 3 : 0, 10];
      names.forEach((name, i) => parameters[name] = Number(values['p' + i] ?? defaults[i]));
      for (const [flag, id] of Object.entries(opts)) { const value = values['f' + flag]; if (value !== undefined && value !== '') parameters[id] = typeof parameters[id] === 'boolean' ? value : Number(value); }
      p = {...current(), mode: m, parameters, list: p.marks.join(' '), bank: [], reference: {seconds: c.source.d, rate: c.source.rate, name: c.source.name}};
    }
    if (p?.process === def.processId && p.parameters) p = {...p, parameters: {...initial(), ...p.parameters}};
    if (p?.process === def.processId && p.flags) {
      const parameters = {...p.parameters};
      for (const token of p.flags.trim().split(/\s+/).filter(Boolean)) {
        const id = opts[token[1]], f = def.params.find(q => q.id === id), bool = f?.type === 'switch';
        if (token[0] !== '-' || !f || bool && token.length !== 2 || !bool && (token.length === 2 || !Number.isFinite(Number(token.slice(2))))) throw Error('Unrecognised legacy option ' + token);
        parameters[id] = bool ? true : Number(token.slice(2));
      }
      p = {...p, parameters, flags: ''};
    }
    return p;
  };
  window.CDP_DEFS = window.CDP_DEFS || {};
  CDP_DEFS.shrink = def;
})();
CDP.process(CDP_DEFS.shrink);
