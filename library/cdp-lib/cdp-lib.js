/* CDP Frontend RATOX · shared editor library (cdp-lib)
 *
 * One file holds every editor module. A page loads, in this order:
 *   cdp-lib.css, engines/core.js, engines/<side module>.js, manual/<key>.js, legal.js,
 *   cdp-lib.js, defs/<process>.js
 * and the definition calls CDP.process({...}), which builds and runs the editor.
 * Ordinary <script src> tags are used throughout so pages open from disk (file://).
 *
 * Module names follow CDP-interface-modules.md. Process-specific behaviour belongs in the
 * definition (data first, small hooks where data cannot express it), never in this file.
 * Base: the generated "trioSpecs" shell (Motor, Pulser), curve editor v10 with the Pulser hooks.
 */
(function () {
'use strict';

// ---------------------------------------------------------------- MODULE: utilities
// Short helpers used by every module: element lookup, limiting to a range, number and time formatting, and el(),
// which builds a DOM element from a tag, attributes and children (text/html/on… are special attribute names).
const $ = id => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const fmt = (x, places = 4) => Number(x.toFixed(places)).toString();
const seconds = x => fmt(x, 5) + ' s';
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return e;
};
// CDP's text reader accepts decimal digits and a point, but no exponent.
function cdpNumber(value) {
  if (!Number.isFinite(value)) throw Error('CDP needs a finite numeric value.');
  const text = String(value);
  if (!text.includes('e')) return text;
  const [mantissa, exponent] = Math.abs(value).toExponential().split('e');
  const digits = mantissa.replace('.', ''), point = 1 + Number(exponent);
  let decimal;
  if (point <= 0) decimal = '0.' + '0'.repeat(-point) + digits;
  else if (point >= digits.length) decimal = digits.padEnd(point, '0');
  else decimal = digits.slice(0, point) + '.' + digits.slice(point);
  return (value < 0 ? '-' : '') + decimal;
}
// "−24 to +24", "0–1": the range text printed in a label.
function numberText(v) { return (v < 0 ? '−' : '') + fmt(Math.abs(v), 7); }
function rangeText(lo, hi, unit) {
  const u = unit ? ' ' + unit : '';
  return lo < 0 ? numberText(lo) + ' to ' + (hi > 0 ? '+' : '') + numberText(hi) + u : numberText(lo) + '–' + numberText(hi) + u;
}

// ---------------------------------------------------------------- MODULE: WAV reader
// Reads a WAV into the object every page works with: the original bytes, channel 1 as float samples, the waveform
// overview (low/high per column), rate, channels, format and duration d. rendered = true relaxes the checks for a CDP
// result; keepChannels = true also decodes every channel (pcm), for the multichannel monitor. This function is also
// copied as text into the render worker.
function parseWave(bytes, rendered = false, keepChannels = false) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = i => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw Error('Choose a little-endian PCM or float WAV.');
  let type, channels, rate, stride, bits, data, length;
  // Walk the RIFF chunks; only "fmt " and "data" matter. Chunks are padded to an even length. Format 65534 is
  // WAVE_FORMAT_EXTENSIBLE, whose real type is in the sub-format field.
  for (let p = 12; p + 8 <= bytes.length;) {
    const size = v.getUint32(p + 4, true), b = p + 8;
    if (b + size > bytes.length) throw Error('The WAV ends inside a chunk.');
    if (tag(p) === 'fmt ' && size >= 16) {
      type = v.getUint16(b, true); channels = v.getUint16(b + 2, true); rate = v.getUint32(b + 4, true);
      stride = v.getUint16(b + 12, true); bits = v.getUint16(b + 14, true);
      if (type === 65534 && size >= 40) type = v.getUint16(b + 24, true);
    }
    if (tag(p) === 'data') { data = b; length = size; }
    p = b + size + (size % 2);
  }
  if (rendered && length === 0) throw Error('CDP returned a WAV with zero audio frames.');
  if (!channels || !rate || !length || stride !== channels * bits / 8 || (length % stride && !rendered) || !(type === 1 && [8, 16, 24, 32].includes(bits) || type === 3 && bits === 32)) throw Error('Choose PCM (8–32 bit) or float32 WAV audio.');
  // A rendered result may end with an incomplete frame (FILTER ITERATED stereo, ITERATED-007): it is left out.
  const frames = Math.floor(length / stride), samples = new Float32Array(frames), columns = Math.min(1800, frames);
  const pcm = keepChannels ? Array.from({length: channels}, (_, c) => c ? new Float32Array(frames) : samples) : null;
  // One pass over the samples: decode each format to −1…1, keep channel 1, and collect the lowest and highest value
  // of all channels for each of at most 1800 overview columns.
  const low = new Float32Array(columns), high = new Float32Array(columns);
  for (let i = 0; i < frames; i++) {
    const bin = Math.floor(i * columns / frames);
    for (let c = 0; c < channels; c++) {
      const p = data + i * stride + c * bits / 8;
      let value;
      if (type === 3) value = v.getFloat32(p, true);
      else if (bits === 8) value = (bytes[p] - 128) / 128;
      else if (bits === 16) value = v.getInt16(p, true) / 32768;
      else if (bits === 24) value = ((bytes[p] << 8 | bytes[p + 1] << 16 | bytes[p + 2] << 24) >> 8) / 8388608;
      else value = v.getInt32(p, true) / 2147483648;
      if (!Number.isFinite(value)) throw Error('Non-finite sample in WAV.');
      if (c === 0) samples[i] = value; else if (pcm) pcm[c][i] = value;
      low[bin] = Math.min(low[bin], value); high[bin] = Math.max(high[bin], value);
    }
  }
  return {bytes, samples, pcm, low, high, rate, channels, data, stride, bits, type, d: frames / rate};
}
// Browser downloads: a Blob gets a temporary URL, which is released after the click.
function blobURL(parts, type) { return URL.createObjectURL(new Blob(parts, {type})); }
function download(name, content, type) {
  const link = document.createElement('a'); link.href = blobURL([content], type); link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
// An uncompressed ZIP of {name: bytes} (stored entries, CRC-32), for "Download all" of a set of outputs.
function zipFiles(files) {
  const parts = [], directory = []; let offset = 0;
  // header(n) makes an n-byte record with little-endian writers; the numbers below are the field offsets of the ZIP
  // format.
  const header = n => { const b = new Uint8Array(n), v = new DataView(b.buffer); return {b, u16: (i, x) => v.setUint16(i, x, true), u32: (i, x) => v.setUint32(i, x, true)}; };
  // For each file: compute its CRC-32, then write the local header and prepare the matching central-directory record.
  for (const [name, data] of Object.entries(files)) {
    const filename = new TextEncoder().encode(name); let crc = -1;
    for (const byte of data) { crc ^= byte; for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
    crc = (~crc) >>> 0;
    const h = header(30); h.u32(0, 0x04034b50); h.u16(4, 20); h.u32(14, crc); h.u32(18, data.length); h.u32(22, data.length); h.u16(26, filename.length); parts.push(h.b, filename, data);
    const d = header(46); d.u32(0, 0x02014b50); d.u16(4, 20); d.u16(6, 20); d.u32(16, crc); d.u32(20, data.length); d.u32(24, data.length); d.u16(28, filename.length); d.u32(42, offset); directory.push(d.b, filename);
    offset += 30 + filename.length + data.length;
  }
  // The end record states how many files there are and where the directory starts.
  const end = header(22), count = Object.keys(files).length;
  end.u32(0, 0x06054b50); end.u16(8, count); end.u16(10, count); end.u32(12, directory.reduce((n, b) => n + b.length, 0)); end.u32(16, offset);
  return new Blob([...parts, ...directory, end.b], {type: 'application/zip'});
}
// The ZIP name for a set of outputs: <source name>-<process key>.zip.
function zipName(ctx, key) { return ((ctx.source?.name || 'cdp').replace(/\.wav$/i, '')) + '-' + key + '.zip'; }
function downloadAll(name, list) { download(name, zipFiles(Object.fromEntries(list.map(f => [f.name, f.bytes]))), 'application/zip'); }

// ---------------------------------------------------------------- MODULE: canvas drawing
// Prepares a canvas for drawing: matches its pixel size to its size on the page (up to 2× for sharp screens), clears
// it and returns the context with width and height in page units. Returns null while the canvas is hidden.
function surface(id) {
  const canvas = typeof id === 'string' ? $(id) : id, w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 2);
  if (!w || !h) return null;
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) { canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); }
  const ctx = canvas.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.clearRect(0, 0, w, h);
  return {ctx, w, h};
}
// One straight line.
function line(ctx, x, y, xx, yy, ink, width = 1) {
  ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xx, yy); ctx.stroke();
}
// The waveform overview: one vertical stroke per screen column, from the lowest to the highest sample in that column.
function waveform(s, a) {
  const {ctx, w, h} = s; ctx.beginPath(); ctx.strokeStyle = s.ctx.canvas.id === 'result' ? '#a4d2d1' : '#c1d4b5'; ctx.lineWidth = 1;
  for (let x = 0; x < w; x++) {
    const first = Math.floor(x * a.low.length / w), end = Math.max(first + 1, Math.floor((x + 1) * a.low.length / w));
    let lo = 0, hi = 0; for (let i = first; i < end; i++) { lo = Math.min(lo, a.low[i]); hi = Math.max(hi, a.high[i]); }
    ctx.moveTo(x, h * (.5 - .46 * clamp(hi, -1, 1))); ctx.lineTo(x, h * (.5 - .46 * clamp(lo, -1, 1)) + .6);
  }
  ctx.stroke();
}
// Source overview: one Hann-windowed FFT per horizontal column, logarithmic frequency bins.
function spectralImage(a) {
  // The image is computed once per source and kept in a.spectral. w and h are its size, N the FFT length.
  if (a.spectral) return a.spectral;
  const canvas = document.createElement('canvas'), w = 512, h = 128, N = 1024; canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'), im = ctx.createImageData(w, h), re = new Float64Array(N), imPart = new Float64Array(N);
  const win = Float64Array.from({length: N}, (_, i) => .5 - .5 * Math.cos(i * 2 * Math.PI / (N - 1)));
  // For each column: window the samples around that time and store them in bit-reversed order, ready for the FFT.
  for (let x = 0; x < w; x++) {
    const first = Math.round(x / (w - 1) * (a.samples.length - 1)) - N / 2;
    for (let i = 0, j = 0; i < N; i++) {
      re[j] = (a.samples[first + i] || 0) * win[i]; imPart[j] = 0;
      let bit = N >> 1; while (bit && (j & bit)) { j ^= bit; bit >>= 1; } j ^= bit;
    }
    // In-place radix-2 FFT: combine pairs, then groups of 4, 8 … N, turning by the twiddle factor (wr, wi).
    for (let len = 2; len <= N; len *= 2) {
      const theta = -2 * Math.PI / len, stepR = Math.cos(theta), stepI = Math.sin(theta);
      for (let start = 0; start < N; start += len) {
        let wr = 1, wi = 0;
        for (let j = start; j < start + len / 2; j++) {
          const k = j + len / 2, rr = wr * re[k] - wi * imPart[k], ii = wr * imPart[k] + wi * re[k];
          re[k] = re[j] - rr; imPart[k] = imPart[j] - ii; re[j] += rr; imPart[j] += ii;
          const r = wr * stepR - wi * stepI; wi = wi * stepR + wr * stepI; wr = r;
        }
      }
    }
    // Each row is a frequency bin on a logarithmic axis. The level runs from −80 dB (dark) to 0 dB (light).
    for (let y = 0; y < h; y++) {
      const k = Math.round((N / 2) ** (1 - y / (h - 1))), amp = Math.hypot(re[k], imPart[k]) * 4 / N;
      const v = clamp((20 * Math.log10(amp + 1e-10) + 80) / 80, 0, 1), i = 4 * (x + y * w);
      im.data[i] = 18 + 225 * v; im.data[i + 1] = 38 + 166 * v; im.data[i + 2] = 42 + 78 * v; im.data[i + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0); a.spectral = canvas; return canvas;
}

// ---------------------------------------------------------------- MODULE: render worker
// One worker for every engine. The page sends the core, the side modules it needs and the files.
// Three kinds of job: one CDP run (argv), a batch of runs on the same inputs (batch, with progress
// messages), or a named custom job (custom) that a definition adds with def.workerCode. A custom job
// receives run(argv, inputs, tables), which returns the output files of one CDP run.
function workerSource(extra, plain = false, standalone) {
  // extra is the source text of def.workerCode, a function that adds jobs to CUSTOM. standalone names an engine that
  // has its own glue instead of being a side module of the CDP core.
  // plain: an RTX page that runs no CDP program (RTX Ceracu). The worker holds only the custom job;
  // the job may post {progress, total} while it runs.
  if (plain) return `const CUSTOM={};(${extra})(CUSTOM);
self.onmessage = async ({data}) => {
  try { const r=await CUSTOM[data.custom](data); const {outs,...extra}=r instanceof Uint8Array?{outs:[{name:'out.wav',bytes:r}]}:r;
    self.postMessage({out:outs[0].bytes,outs,...extra},outs.map(o=>o.bytes.buffer)); }
  catch (error) { self.postMessage({error:error.message}); }
};`;
  const standaloneGlue = standalone && window.CDP_ENGINE?.standalone?.[standalone];
  if (standalone && !standaloneGlue) throw Error('Standalone CDP engine is missing: ' + standalone);
  if (!standalone && !window.CDP_ENGINE?.glue) throw Error('engines/core.js is missing.');
  // Environment variables for one run (data.env): the glue's ENV object is replaced by Module.ENV
  // (ITERATED sets CDP_MEMORY_BBSIZE, as the CDP manual advises).
  const glue = standaloneGlue || CDP_ENGINE.glue.replace('var ENV={};', 'var ENV=Module.ENV||{};');
  const factory = standalone ? 'createCDPModule' : 'createCDPCore';
  // The text below becomes the worker script: the engine glue, a copy of parseWave, cdpRun (one CDP run in a fresh
  // virtual file system), the built-in jobs and the message handler. Each run starts a new engine instance, because a
  // CDP program keeps its state in global variables; only the compiled core is kept.
  return glue + `
let coreModule=null;
${parseWave.toString()}
async function cdpRun(data,argv,inputs,tables,stdout,stderr,pattern=/^out(_\\d+)?\\.wav$/){
  const programWasm=${JSON.stringify(standalone || null)};
  if(!coreModule)coreModule=await WebAssembly.compile(Uint8Array.from(atob(programWasm ? data.side[programWasm+'.wasm'] : data.core), c => c.charCodeAt(0)));
  const core=coreModule;
  const engine = await ${factory}({
    noInitialRun:true, instantiateWasm:(imports,done)=>{done(new WebAssembly.Instance(core,imports),core);return {};},
    ...(programWasm ? {} : {dynamicLibraries:Object.keys(data.side), locateFile:name=>'data:application/wasm;base64,'+data.side[name.split('/').pop()]}),
    print:line=>stdout.push(String(line)), printErr:line=>stderr.push(String(line)), ENV:data.env||{}
  });
  for (const [path,bytes] of Object.entries(inputs||{})) engine.FS.writeFile(path, bytes);
  for (const [path,table] of Object.entries(tables||{})) engine.FS.writeFile(path, table);
  let code;
  try { code=engine.callMain(argv.slice()); }
  catch(error) {
    // data.trapAfter: a fault layer for a CDP program that traps after it has finished its output (SPECFNU-001: the text
    // file is closed twice). When CDP has already printed the given text, the run counts as complete and its files are read.
    if(data.trapAfter && typeof error?.status!=='number' && new RegExp(data.trapAfter).test(stdout.join('\\n'))) { stderr.push('The page keeps the result: CDP trapped after writing its output ('+error.message+').'); code=data.successCode ?? 0; }
    else { if(!programWasm || typeof error?.status!=='number')throw error; code=error.status; }
  }
  if ((code ?? 0) !== (data.successCode ?? 0)) throw Error([...stderr,...stdout].join('\\n') || 'CDP exit '+code);
  const names=engine.FS.readdir('/').filter(n=>pattern.test(n)).sort();
  if(!names.length)throw Error('CDP wrote no output file.');
  return names.map(name=>({name,bytes:engine.FS.readFile('/'+name)}));
}
const CUSTOM={};
// Built-in job 'printed': a process that prints its result instead of writing a file (MODIFY FINDPAN, SNDINFO …).
// CDP's printed lines become the result file.
CUSTOM.printed=async({argv,name},run,stdout)=>{
  try { await run(argv,undefined,undefined,/^$/); }
  catch (e) { if (!/wrote no output file/.test(e.message)) throw e; }
  return {outs:[{name:name||'printed.txt',bytes:new TextEncoder().encode(stdout.join('\\n')+'\\n')}]};
};
${extra ? '(' + extra + ')(CUSTOM);' : ''}
self.onmessage = async ({data}) => {
  const stdout=[],stderr=[];
  const streams=()=>({stdout:stdout.join('\\n'),stderr:stderr.join('\\n')});
  const run=(argv,inputs=data.inputs,tables=data.tables,pattern)=>cdpRun(data,argv,inputs,tables,stdout,stderr,pattern);
  try {
    let outs,extra={};
    // A custom job returns the result WAV, or {outs:[{name,bytes}], ...fields for the page}.
    if (data.custom) { const r=await CUSTOM[data.custom](data,run,stdout); if(r instanceof Uint8Array)outs=[{name:'out.wav',bytes:r}]; else ({outs,...extra}=r); }
    else if (data.batch) {
      outs=[];
      for (const argv of data.batch) { outs.push((await run(argv, data.inputs, data.tables, data.outPattern ? new RegExp(data.outPattern) : undefined))[0]); self.postMessage({progress:outs.length}); }
    } else outs=await run(data.argv, data.inputs, data.tables, data.outPattern ? new RegExp(data.outPattern) : undefined);
    self.postMessage({out:outs[0].bytes,outs,...extra,...streams()},outs.map(o=>o.bytes.buffer));
  } catch (error) { self.postMessage({error:error.message,...streams()}); }
};`;
}
// A batch of CDP runs outside the main render (e.g. preparing a set of input files).
// Returns {done: Promise<outs>, cancel()}; onProgress(k) after each run.
function runBatch(engines, batch, inputs, onProgress, extra = {}) {   // extra: more fields for the worker message (trapAfter)
  const worker = new Worker(blobURL([workerSource()], 'text/javascript'), {type: 'module'});
  // settle keeps the reject function, so that cancel() can end the promise from outside.
  let settle;
  const done = new Promise((resolve, reject) => {
    settle = reject;
    worker.onmessage = ({data}) => {
      if (data.progress !== undefined) { onProgress?.(data.progress); return; }
      worker.terminate();
      if (data.error) reject(Object.assign(Error(data.error), {stderr: data.stderr})); else resolve(data.outs);
    };
    worker.onerror = e => { worker.terminate(); reject(Error(e.message)); };
  });
  // The worker receives the compiled engines as base64 text, with the commands and the input files.
  worker.postMessage({...extra, batch, inputs, tables: {}, core: CDP_ENGINE['cdp-core.wasm'], side: Object.fromEntries(engines.map(n => [n + '.wasm', CDP_ENGINE[n + '.wasm']]))});
  return {done, cancel() { worker.terminate(); settle(Object.assign(Error('cancelled'), {cancelled: true})); }};
};

// ---------------------------------------------------------------- MODULE: page shell
// Builds the established layout: header with process paths, preset row, CDP help, Source,
// parameters, output timeline (only with curves), render, render log, licence footer.
// A note's register id (BANK-001) stays in the definition and in docs/CDP-interface-modules.md; the page shows the text
// only. Any other id is a short heading (“Names”, “Placement”) and is shown.
const REGISTER_ID = /-\d{3}(\/\d{3})?$/;
function buildShell(def, needs) {
  document.title = def.title + ' · CDP Toolbox';
  // Page skeleton, top to bottom. def supplies the texts; needs says which parts this page has (bank, generator,
  // curves, own layout).
  if (def.css) document.head.append(el('style', {text: def.css}));   // a page's own rules (canvas heights, list widths)
  const main = el('main');
  const paths = def.paths || {};
  main.append(
    el('header', {}, el('h1', {text: def.title}),
      el('div', {class: 'process-paths', 'aria-label': 'Process reference paths'},
        el('div', {html: '<b>' + (paths.group || 'CDP') + '</b> ' + (paths.cdp || def.title) + '<span id="modePath"></span>'}),
        paths.soundshaper ? el('div', {html: '<b>Soundshaper</b> ' + paths.soundshaper}) : null,
        paths.commandHTML ? el('div', {html: paths.commandHTML}) : el('div', {}, el('code', {text: paths.command || def.program + ' ' + def.argv0})))),
    el('div', {class: 'controls', html:
      '<label>Preset <input id="presetName" size="18" maxlength="100"></label> <button id="savePreset">Save preset</button>' +
      '<label class="button">Load preset<input type="file" id="loadPreset" accept=".json" aria-label="Load preset"></label>' +
      '<button id="openManual">' + (def.manualLabel || 'CDP manual') + '</button> <span id="presetmsg" role="status" class="subtle"></span>'}),
    el('dialog', {id: 'manual', class: 'help', html: '<button id="closeManual">Close' + (def.manualHTML ? '' : ' manual') + '</button>' + (def.manualHTML || window.CDP_MANUAL?.[def.manual] || '<p>Manual entry missing.</p>')}));   // manualHTML: an RTX page's own process notes
  // Source section. def.sourceFile (analysis, pitch and text sources) changes the button and hides the waveform;
  // needs.bank adds the slot controls; needs.generator hides the section.
  const sourceFile = def.sourceFile;
  const source = el('section', {class: 'section', hidden: needs.generator, html:
    '<div class="head"><h2>Source</h2><select id="sourceView"' + (sourceFile ? ' hidden' : '') + ' aria-label="Source display"><option value="wave">Waveform</option><option value="spectrum">Spectrogram</option></select>' +
    '<label class="button">' + (sourceFile?.label || 'Load WAV') + '<input type="file"' + (needs.bank ? ' multiple' : '') +
    ' id="file" accept="' + (sourceFile?.accept || '.wav,.wave,audio/wav') + '" aria-label="' + (sourceFile?.label || 'Load source WAV') + '"></label></div>' +
    '<div class="axis"><span id="filename">' + (sourceFile?.prompt || 'Load a WAV to begin') + '</span><span id="srcinfo"></span></div>' +
    (sourceFile?.wavKind ? '<div class="controls" id="wavAnalysis"><span>WAV analysis</span><label title="More points separate frequencies better; fewer follow time better">FFT points (pvoc anal -c points) <select id="wavPoints">' +
      [128, 256, 512, 1024, 2048, 4096, 8192].map(n => '<option' + (n === CDP.wavAnalysis.points ? ' selected' : '') + '>' + n + '</option>').join('') +
      '</select></label><label>Overlap (-o overlap, 1–4) <select id="wavOverlap">' + [1, 2, 3, 4].map(n => '<option' + (n === CDP.wavAnalysis.overlap ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' : '') +
    (needs.bank ? '<div class="controls" id="bankControls"><label>Source slot <select id="bank"></select></label><button id="up">Earlier</button><button id="down">Later</button><button id="drop">Remove source</button></div>' : '') +
    '<div class="sourceplot"' + (sourceFile ? ' hidden' : '') + '><input id="sourceSeek" type="range" aria-label="Source playback position" title="Move playback cursor · Space plays or pauses" min="0" max="1" step="any" value="0" disabled><canvas id="source" class="wave canvas" tabindex="-1" aria-label="Source audio display"></canvas><span id="playline" hidden></span></div>' +
    '<div class="axis"' + (sourceFile ? ' hidden' : '') + '><span>0 s</span><span id="playread" aria-label="Source playhead"></span><span id="locread"></span><span id="sourceend"></span></div>' +
    '<audio controls hidden id="sourceAudio"></audio><div role="alert" class="msg" id="filemsg"></div><div id="sourceModules"></div>' +
    '<div id="sourceChoice" hidden><span id="fitdesc"></span> <button id="fitLoc">Fit locations to new source</button> <button id="keepLoc">Keep absolute seconds</button></div>'});
  // def.plotsBesideTimeline (FILTER pages): the module plots come after the fields, directly above the curve editor,
  // and Common settings get their own section after the timeline, just before Render & audition.
  const besideTimeline = !!def.plotsBesideTimeline;
  const commonHTML = '<h3>Common settings</h3><div class="controls" id="commonFields"></div>';
  const commonBlock = '<div id="commonBlock" hidden>' + commonHTML + '</div>';
  // Parameter section: mode menu, introduction, module area, fields, Common settings and readout. The order depends
  // on besideTimeline.
  const params = el('section', {class: 'section', html:
    '<div class="head"><h2>' + def.title + ' parameters</h2>' + (def.modes ? '<label>' + (def.modeLabel || 'Mode') + ' <select id="mode"></select></label>' : '') + '</div>' +
    (besideTimeline ? '<p id="intro" class="process-intro"></p><div class="controls" id="fields"></div><div class="subtle" id="readout"></div>' +
      (def.commonBeforeModules ? commonBlock : '') + '<div id="processModules"></div>'
      : '<p id="intro" class="process-intro"></p><div id="processModules"></div><div class="controls" id="fields"></div>' +
    commonBlock + '<div class="subtle" id="readout"></div>')});
  // A definition with its own layout (score editors) replaces the Source and parameter sections.
  const layout = needs.layout;
  if (layout) main.append(el('section', {class: 'section', html: layout.source}), ...layout.sections.map(html => el('section', {class: 'section', html})));
  else {
    if (needs.sourceHTML) source.innerHTML = needs.sourceHTML;   // a module with its own source section (e.g. a transposition set)
    main.append(source, params);
  }
  if (needs.curves) main.append(timelineSection(def, '', {title: def.timeline?.sectionTitle, oneLane: def.timeline?.oneLane}));
  if (besideTimeline && !def.commonBeforeModules && !layout) main.append(el('section', {class: 'section', id: 'commonBlock', hidden: true, html: commonHTML}));
  // def.dataPanel: the data files of the command (datafiles, breakpoint files) as text, before Render. The text can be
  // replaced by a pasted file: “Load into the editor” when a module reads that file (loadText), or “Use for the render”,
  // which sends the pasted text to CDP unchanged until it is discarded (the editors keep their own values).
  if (def.dataPanel && !layout) main.append(el('section', {class: 'section', id: 'dataPanel', html:
    '<details id="dataBox"><summary><b>Data files sent to CDP</b> <span class="subtle">· show the exact text, or paste a whole file</span></summary>' +
    (def.dataPanel === 'editor' ? '<p class="subtle">Paste a native file and choose “Load into the editor” to apply it.</p>'
      : '<p class="subtle">Each file the command writes, as CDP will read it. Paste a file (for example an example from the CDP manual), then choose “Load into the editor” to edit it here, or “Use for the render” to send it to CDP exactly as pasted.</p>') +
    '<div id="dataFiles"></div></details>'}));
  // Validation line, render section with the result player, render log, engine notes and licence footer.
  main.append(...(layout ? [] : [el('div', {class: 'msg', role: 'alert', id: 'validation'})]),
    el('section', {class: 'section bottom', html:
      '<div class="head"><h2 id="resultTitle">' + (def.resultTitle || (def.textResult === true ? 'Text result' : 'Render &amp; audition')) + '</h2><div class="controls"><button id="render" class="primary" disabled>' + (def.renderLabel || 'Render ' + def.title) + '</button><button id="cancel" hidden>Cancel</button><button id="download" disabled>Download WAV</button></div></div>' +
      '<div id="status" class="subtle" role="status">' + (needs.generator ? 'Ready to render.' : 'Load a source to render.') + '</div><canvas id="result" class="canvas wave" aria-label="Rendered waveform, click to seek"></canvas><div class="axis"><span>0 s</span><span id="resultend"></span></div><audio controls hidden id="outAudio"></audio><div id="resultModules"></div>'}),
    el('details', {class: 'help', id: 'renderLog', html:
      '<summary>Render log · command &amp; output</summary><p>' + (def.logNote || 'Virtual filenames used by the browser engine. The command uses native CDP syntax.') + '</p><pre id="command">Render to see the command.</pre>' + (layout?.inputMap ? '<pre id="inputMap" aria-label="Source filenames at render"></pre>' : '') + '<div id="tableFiles"></div><b>stdout</b><pre id="stdout"></pre><b>stderr</b><pre id="stderr"></pre>'}),
    el('details', {class: 'help', id: 'engineNotes', hidden: !(def.notes?.length || def.notesHTML), html: def.notesHTML ||
      '<summary>Engine notes</summary><ul>' + (def.notes || []).map(n => '<li>' + (REGISTER_ID.test(n.id) ? '' : '<b>' + n.id + '</b> ') + n.text + '</li>').join('') + '</ul>'}),
    def.noCDP ? '' : el('footer', {class: 'subtle', html: 'CDP8 © Trevor Wishart and contributors · LGPL-2.1-or-later. cdp-wasm © Oliver Larkin · MIT. <a download="CDP-notices.txt" id="notices">Licence notices</a> · <a href="https://github.com/cdp-wasm-suite/cdp-wasm">Source</a>'}));
  if (needs.curves) main.append(...timelineDialogs());
  if (layout?.dialogs) main.append(...layout.dialogs.map(html => { const d = el('div', {html}); return d.firstElementChild; }));
  document.body.prepend(main);
  $('openManual').onclick = () => $('manual').showModal();
  $('closeManual').onclick = () => $('manual').close();
}

// The output timeline section and its dialogs. P prefixes every id, so a page can hold a second timeline
// with its own curve editor (SORTER: element size on the source clock, output spacing on the output clock).
function timelineSection(def, P = '', o = {}) {
  const layouts = Object.entries(def.groupLabels || {musical: 'Musical groups'}).map(([k, v], i) => '<option value="' + k + '"' + (i ? '' : ' selected') + '>' + v + '</option>').join('');
  return el('section', {class: 'section', id: P + 'timelineSection', html:
    '<div class="head"><h2>' + (o.title || 'Output timeline') + '</h2><label' + (o.oneLane ? ' hidden' : '') + '>Graphs <select id="' + P + 'layout">' + (def.groups ? layouts : '') +
    '<option value="all"' + (def.groups ? '' : ' selected') + '>All curves superimposed</option><option value="separate">Separate lanes</option></select></label>' +
    '<button id="' + P + 'clearCurves" title="' + (o.oneLane ? 'Return this lane to a fixed value, keeping the value at the cursor">Clear curve' : 'Clear all lanes across all modes and keep their values at the cursor">Clear all curves') + '</button><output id="' + P + 'cursorlabel"></output></div>' +
    '<div class="controls timing"><label id="' + P + 'durationLabel">Duration <input id="' + P + 'dur" type="number" value="8" min=".00001" step="any"></label>' +
    '<select id="' + P + 'unit" aria-label="Timeline units"><option value="s">Seconds</option><option value="b">Quarter-note beats</option></select>' +
    '<label>♩ BPM <input id="' + P + 'bpm" type="number" value="60" step="any" min="1"></label><label>Grid <select id="' + P + 'grid"></select></label>' +
    '<label><input type="checkbox" id="' + P + 'snap"> Snap</label><label title="Generate nonlinear breakpoint values at grid divisions or subdivide by interpolation error">Ramp sampling <select id="' + P + 'sampling"><option value="grid">Grid divisions</option><option value="adaptive">Adaptive</option></select></label></div>' +
    '<canvas class="ruler canvas" id="' + P + 'ruler" aria-label="Output time ruler"></canvas><div id="' + P + 'mainlanes"></div>'});
}
// Two dialogs of the timeline: what to do with the curves when the duration changes, and how to fit an imported
// curve.
function timelineDialogs(P = '') {
  const dialogs = [
    el('dialog', {id: P + 'timeDialog', html: '<h2>Change output duration</h2><p id="' + P + 'timeSummary"></p><p>Rescale moves all breakpoint times proportionally, including points in inactive curves. Keep times preserves their positions in seconds.</p><div class="controls"><button id="' + P + 'stretchTime" class="primary">Rescale all curves</button><button id="' + P + 'keepTime">Keep times</button><button id="' + P + 'cancelTime">Cancel</button></div>'}),
    el('dialog', {id: P + 'curveDialog', html: '<h2>Import curve</h2><p id="' + P + 'curveInfo"></p><div class="controls"><label>Time <select id="' + P + 'curveX"><option value="scale">Rescale to output duration</option><option value="clip">Keep seconds, truncate or hold</option></select></label><label>Values <select id="' + P + 'curveY"><option value="scale">Rescale to Y range</option><option value="clip">Keep values, clip to Y range</option></select></label></div><button id="' + P + 'curveCancel">Cancel</button> <button id="' + P + 'curveImport">Import into selected parameter</button>'})];
  dialogs[1].querySelector('#' + P + 'curveCancel').onclick = () => dialogs[1].close();
  return dialogs;
}

// ---------------------------------------------------------------- definition normalisation
// Each parameter: {id, native, flag, type, desc, unit, range:[lo,hi], rangeText, init, modes, integer,
//                  common, options, label (override)}. Types: number, integer, switch, choice, curve.
function labelFor(p, mode = 1) {
  // Builds the printed label of a parameter: description, then flag or native name, range, unit and note in
  // parentheses.
  if (p.label) return p.label;
  const flag = typeof p.flag === 'function' ? p.flag(mode) : p.flag;
  const name = [flag, p.native].filter(Boolean).join(' ');
  if (p.type === 'switch') return p.desc + ' (' + name + ', ' + (p.states ? 'off = ' + p.states[0] + ', on = ' + p.states[1] : 'off/on') + (p.note ? ', ' + p.note : '') + ')';
  let range = p.rangeText;
  if (!range && p.range && p.range.every(v => typeof v === 'number')) range = rangeText(p.range[0], p.range[1], p.unit);
  if (p.note) range = (range ? range + ', ' : '') + p.note;
  return p.desc + ' (' + [name, range].filter(Boolean).join(', ') + ')';   // no name: an RTX control with no CDP flag
}

// ---------------------------------------------------------------- the editor
// The public object. Interface modules register in CDP.modules; util holds the helpers that definitions may use.
const CDP = window.CDP = {modules: {}, batch: runBatch, util: {$, clamp, fmt, seconds, cdpNumber, parseWave, surface, line, waveform, el, rangeText, download, zipFiles}, timelineSection, timelineDialogs};
// A page that fails while it starts shows the error in place of a blank page.
window.addEventListener('error', e => {
  if (document.querySelector('main') || document.getElementById('startError')) return;
  document.body.append(el('pre', {id: 'startError', style: 'white-space:pre-wrap;padding:16px;font:14px/1.5 ui-monospace,monospace',
    text: 'This page could not start: ' + e.message + '\n\nIf you have just pulled or switched branches, the browser may still use an older cdp-lib.js. ' +
      'Empty the cache (Safari: Develop › Empty Caches, Option-Command-E) and reload, or serve the pages with library/tools/serve.py, which turns caching off.'}));
});

// ---------------------------------------------------------------- MODULE: MIDI file import
// Shared by the Monophonic roll (Type 1 curve editor), SEQUENCE, SEQUENCE2 and the Texture editor.
// readMidi reads a Standard MIDI File (formats 0 and 1): the notes of each track in seconds, tempo changes applied.
// A track that uses several channels (format 0) gives one entry per channel. Pitch bend, controllers and programs are
// not read. Returns an array of {name, channel, notes: [{t, p, vel, dur}]} with the extra property bpm: the tempo in
// quarter notes per minute, or null when the file changes tempo or counts in frames (SMPTE).
function readMidi(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = p => String.fromCharCode(...bytes.subarray(p, p + 4));
  if (bytes.length < 14 || tag(0) !== 'MThd') throw Error('not a MIDI file');
  const division = dv.getUint16(12), smpte = !!(division & 0x8000);
  // SMPTE time: frames per second in the high byte (negative), ticks per frame in the low byte.
  const tickRate = smpte ? (256 - (division >> 8)) * (division & 255) : 0;
  if (!(smpte ? tickRate : division)) throw Error('the MIDI file has no time division');
  const tracks = [], tempos = [];
  let p = 8 + dv.getUint32(4), number = 0;
  // One pass per track: delta times, tempo events, note-ons and note-offs. Other chunks are skipped.
  while (p + 8 <= bytes.length) {
    const end = Math.min(bytes.length, p + 8 + dv.getUint32(p + 4)), isTrack = tag(p) === 'MTrk'; let q = p + 8, tick = 0, status = 0, name = '';
    p = end; if (!isTrack) continue;
    number++;
    const notes = [], open = new Map();
    const vlq = () => { let v = 0, b; do { b = bytes[q++]; v = v * 128 + (b & 127); } while (b & 128 && q < end); return v; };
    while (q < end) {
      tick += vlq(); if (q >= end) break;
      let b = bytes[q]; if (b & 128) { status = b; q++; }
      if (status === 0xff) {
        const type = bytes[q++], len = vlq();
        if (type === 0x51 && q + 3 <= end) tempos.push({tick, us: (bytes[q] << 16) | (bytes[q + 1] << 8) | bytes[q + 2]});
        if (type === 3 && !name) name = new TextDecoder().decode(bytes.subarray(q, q + len)).replace(/\0/g, '').trim();
        if (type === 0x2f) break;
        q += len; continue;
      }
      if (status === 0xf0 || status === 0xf7) { const len = vlq(); q += len; continue; }   // system exclusive: skip
      if (status < 0x80) { q++; continue; }   // a data byte without a status: damaged file, skip it
      const hi = status >> 4, a = bytes[q++], two = hi !== 0xc && hi !== 0xd, v = two ? bytes[q++] : 0, channel = (status & 15) + 1, id = channel * 128 + a;
      if (hi === 0x9 && v > 0) { const n = {tick, p: a, vel: v, end: null, channel}; notes.push(n); open.set(id, [...(open.get(id) || []), n]); }
      else if (hi === 0x8 || (hi === 0x9 && v === 0)) { const l = open.get(id); if (l?.length) l.shift().end = tick; }
    }
    const channels = [...new Set(notes.map(n => n.channel))].sort((a, b) => a - b), base = name || 'Track ' + number;
    for (const channel of channels) tracks.push({name: base + (channels.length > 1 ? ' · channel ' + channel : ''), channel, notes: notes.filter(n => n.channel === channel)});
  }
  tempos.sort((a, b) => a.tick - b.tick);
  // Ticks to seconds, through all tempo changes before them. Without a tempo event the tempo is 120.
  const steps = [{tick: 0, us: 500000, s: 0}];
  for (const t of tempos) { const l = steps.at(-1); steps.push({...t, s: l.s + (t.tick - l.tick) * l.us / division / 1e6}); }
  function seconds(tick) {
    if (smpte) return tick / tickRate;
    let lo = 0, hi = steps.length - 1; while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (steps[m].tick <= tick) lo = m; else hi = m - 1; }
    return steps[lo].s + (tick - steps[lo].tick) * steps[lo].us / division / 1e6;
  }
  const out = tracks.map(t => ({name: t.name, channel: t.channel, notes: t.notes.map(n => ({t: seconds(n.tick), p: n.p, vel: n.vel, dur: n.end === null ? .25 : Math.max(.001, seconds(n.end) - seconds(n.tick))}))}));
  const rates = new Set((tempos[0]?.tick > 0 ? [500000] : []).concat(tempos.filter((t, i) => tempos[i + 1]?.tick !== t.tick).map(t => t.us)));
  out.bpm = smpte || rates.size > 1 ? null : Number((60e6 / ([...rates][0] ?? 500000)).toFixed(3));
  return out;
}
// Reduces notes to one line for a roll that plays one pitch at a time. Where notes overlap, pick chooses the one that
// sounds: 'high', 'low' or 'last' (the most recent). A rest holds the previous pitch. Played chords and legato
// are cleaned first: onsets within 20 ms of each other count as one chord, and a note that ends up to 30 ms after the
// next onset ends at that onset.
function midiLine(notes, pick = 'high') {
  const list = notes.map(n => ({t: n.t, end: n.t + n.dur, p: n.p})).sort((a, b) => a.t - b.t || a.p - b.p);
  let start = -Infinity;
  for (const n of list) { if (n.t - start <= .02) n.t = start; else start = n.t; }
  const onsets = [...new Set(list.map(n => n.t))];
  for (const n of list) {
    let lo = 0, hi = onsets.length; while (lo < hi) { const m = (lo + hi) >> 1; if (onsets[m] < n.end) lo = m + 1; else hi = m; }
    const before = onsets[lo - 1]; if (before > n.t && n.end - before <= .03) n.end = before;
  }
  const times = [...new Set([...onsets, ...list.map(n => n.end)])].sort((a, b) => a - b), line = [];
  const better = (a, b) => pick === 'low' ? a.p < b.p : pick === 'last' ? a.t > b.t || (a.t === b.t && a.p > b.p) : a.p > b.p;
  let next = 0, active = [];
  for (const t of times) {
    active = active.filter(n => n.end > t); while (next < list.length && list[next].t <= t) { if (list[next].end > t) active.push(list[next]); next++; }
    if (!active.length) continue;
    const n = active.reduce((a, b) => better(b, a) ? b : a);
    if (!line.length || n.p !== line.at(-1).p || n.t === t) line.push({t, p: n.p});
  }
  return line;
}
// The import dialog. opts: line (true: one pitch at a time, asks which note of a chord to use), pitch {label, title,
// value} (the number added to or subtracted from the notes), timing [[value, text], …] (what to do with the timeline;
// left out: no choice), checks [[key, text, on], …] (further yes/no choices), selects [[key, text, options], …],
// help (text), preview(choice) → text, apply(choice). The choice holds notes [{t, p, vel, dur}] sorted by time (for a line [{t, p}]),
// length in seconds, bpm, pitch, timing and the checks and selects by key.
async function midiImport(file, opts) {
  const tracks = readMidi(new Uint8Array(await file.arrayBuffer())); if (!tracks.length) throw Error('the file has no notes');
  const drums = t => t.channel === 10, melodic = tracks.filter(t => !drums(t));
  const lists = tracks.map(t => ({name: t.name + (drums(t) ? ' (channel 10, percussion)' : ''), notes: t.notes}));
  if (melodic.length > 1) lists.push({name: 'All tracks' + (melodic.length < tracks.length ? ' except percussion' : ''), notes: melodic.flatMap(t => t.notes)});
  document.getElementById('midiDialog')?.remove();
  const track = el('select', {id: 'midiTrack'}), pick = el('select', {id: 'midiPick'}), pitch = el('input', {id: 'midiPitch', type: 'number', step: 'any', value: opts.pitch.value, title: opts.pitch.title || null});
  const timing = el('select', {id: 'midiTiming'}), start = el('input', {id: 'midiStart', type: 'checkbox'}), info = el('p', {id: 'midiInfo', class: 'mono', role: 'status'}), go = el('button', {id: 'midiGo', class: 'primary', text: 'Import'});
  lists.forEach((t, i) => track.add(new Option(t.name + ' · ' + t.notes.length + ' note' + (t.notes.length === 1 ? '' : 's'), i)));
  track.value = String(Math.max(0, tracks.findIndex(t => !drums(t)))); start.checked = true;
  for (const [v, text] of [['high', 'Highest note'], ['low', 'Lowest note'], ['last', 'Most recent note']]) pick.add(new Option(text, v));
  for (const [v, text] of opts.timing || []) timing.add(new Option(text, v));
  const checks = (opts.checks || []).map(([key, text, on]) => { const input = el('input', {id: 'midi-' + key, type: 'checkbox'}); input.checked = !!on; return {key, input, row: el('label', {}, input, ' ' + text)}; });
  const selects = (opts.selects || []).map(([key, text, options]) => { const input = el('select', {id: 'midi-' + key}); for (const [v, t] of options) input.add(new Option(t, v)); return {key, input, row: el('label', {}, text + ' ', input)}; });
  const row = (...kids) => el('div', {class: 'controls'}, ...kids);
  const dialog = el('dialog', {id: 'midiDialog', style: 'max-width:640px'}, el('h2', {text: 'Import MIDI file'}), el('p', {class: 'mono', text: file.name + (tracks.bpm ? ' · ' + fmt(tracks.bpm, 2) + ' BPM' : '')}),
    row(el('label', {}, 'Track ', track)), ...(opts.line ? [row(el('label', {}, 'Where notes overlap, use ', pick))] : []),
    row(el('label', {title: opts.pitch.title || null}, opts.pitch.label + ' ', pitch)), ...(opts.timing ? [row(el('label', {}, 'Time ', timing))] : []),
    row(el('label', {}, start, ' Move the first note to 0 s')), ...[...checks, ...selects].map(c => row(c.row)),
    el('p', {class: 'subtle', text: opts.help}), info, row(go, el('button', {id: 'midiCancel', text: 'Cancel', onclick: () => dialog.close()})));
  function choice() {
    const source = lists[Number(track.value)].notes, t0 = start.checked ? source.reduce((m, n) => Math.min(m, n.t), Infinity) : 0;
    const notes = source.map(n => ({...n, t: Math.max(0, n.t - t0)})).sort((a, b) => a.t - b.t || a.p - b.p);
    return {notes: opts.line ? midiLine(notes, pick.value) : notes, length: notes.reduce((m, n) => Math.max(m, n.t + n.dur), 0), bpm: tracks.bpm,
      pitch: pitch.valueAsNumber, timing: timing.value, ...Object.fromEntries(checks.map(c => [c.key, c.input.checked])), ...Object.fromEntries(selects.map(c => [c.key, c.input.value]))};
  }
  function refresh() { const c = choice(), ok = Number.isFinite(c.pitch); go.disabled = !ok; info.textContent = ok ? opts.preview(c) : 'Enter a number for the pitch.'; }
  dialog.oninput = dialog.onchange = refresh;
  go.onclick = () => { const c = choice(); dialog.close(); opts.apply(c); };
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog); refresh(); dialog.showModal();
}
// The button: a file field in a label. pick(file) opens the dialog; fail(text) shows an error.
function midiButton(id, pick, fail) {
  const input = el('input', {id, type: 'file', accept: '.mid,.midi,audio/midi'});
  input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return; try { await pick(f); } catch (e) { fail('MIDI import: ' + e.message + '.'); } };
  return el('label', {class: 'button', text: 'Import MIDI', title: 'Read the notes of a Standard MIDI File (.mid)'}, input);
}
// Dialog options shared by the event editors (SEQUENCE, SEQUENCE2): velocity, note length, present events.
// o: pitch, help, apply (see midiImport), lengths (true: the event has a duration limit), limits and number(note, choice): the pitch written.
const MIDI_EVENTS = o => ({pitch: o.pitch, help: o.help + ' Pitch bend and controllers are not read.', apply: o.apply,
  checks: [['velocity', 'Velocity sets the gain (velocity 127 = gain 1)', true], ...(o.lengths ? [['lengths', 'Note length limits the length of the sound', true]] : [])],
  selects: [['existing', 'Events already in the editor', [['replace', 'Replace them'], ['add', 'Keep them and add the notes']]]],
  preview: c => {
    const v = c.notes.map(n => o.number(n, c)), out = v.filter(x => x < o.limits[0] || x > o.limits[1]).length, low = v.reduce((a, b) => Math.min(a, b)), high = v.reduce((a, b) => Math.max(a, b));
    return c.notes.length + ' events in ' + fmt(c.length) + ' s · pitch ' + numberText(low) + ' to ' + numberText(high) + (out ? ' · ' + out + ' notes are outside ' + o.limits.map(numberText).join(' to ') + ' and take the limit' : '');
  }});
CDP.midi = {events: MIDI_EVENTS, read: readMidi, line: midiLine, open: midiImport, button: midiButton};

// CDP.process builds and runs one editor page from its definition. Everything below lives in one closure: the state
// of the page, its modules, the source, the presets and the render.
CDP.process = function (def) {
  // Stop early, with a clear message, when the definition names a module this library does not have.
  for (const m of def.modules || []) if (!CDP.modules[m.use]) throw Error('cdp-lib.js has no interface module “' + m.use + '”, which ' + def.key + ' needs.');
  const key = def.key, program = def.program, title = def.title;
  const processId = def.processId || 'cdp.' + program + '.' + key;
  const modeCount = def.modes ? def.modes.length : 1;
  const modeInput = m => (def.modes?.[m - 1]?.input) || def.input || 'one';
  const needs = {
    // A generator owns its output clock and has no source file to load or write.
    generator: def.input === 'none',
    bank: Array.from({length: modeCount}, (_, i) => modeInput(i + 1)).some(x => x === 'bank'),
    curves: def.params.some(p => p.type === 'curve')
  };
  needs.sourceHTML = (def.modules || []).map(m => CDP.modules[m.use].sourceHTML?.(m)).find(Boolean);
  buildShell(def, needs);
  // Split the parameters: fields (numbers, switches, choices) are edited here; curves go to the Type 1 curve editor.
  const fieldDefs = def.params.filter(p => p.type !== 'curve').map(p => ({...p,
    label: labelFor(p, def.firstMode || 1), lo: p.range?.[0], hi: p.range?.[1], initial: p.init,
    integer: p.type === 'integer' || p.integer, boolean: p.type === 'switch'}));
  const curveDefs = def.params.filter(p => p.type === 'curve');
  const audio = $('sourceAudio');
  // Page state. source is the loaded sound, reference the length and rate the settings were made for, result the last
  // render. The request counters discard answers that arrive after a newer request.
  let source = null, reference = null, result = null, sourceURL = '', resultURL = '', job = null, sourceRequest = 0, presetRequest = 0, background = null;
  let mode = def.firstMode || 1, curves = null, handle = null;
  const state = {};
  let bank = [], slot = 0;
  // ctx is what modules and definition hooks see: live values through getters, and the actions they may trigger. They
  // never touch the closure directly.
  const ctx = {
    get source() { return source; }, get mode() { return mode; }, get bank() { return bank; }, state,
    get duration() { return curves?.duration; }, get d() { return source?.d ?? reference?.seconds ?? 1; },
    get rate() { return source?.rate ?? reference?.rate ?? 48000; },
    get curves() { return curves; }, get slot() { return slot; }, generator: needs.generator, key: def.key,
    command: () => command(), inputFiles: () => inputFiles(), program: () => (typeof program === 'function' ? program(state, mode) : program),
    setMode: m => { mode = m; curves?.regroup(); markChanged(); syncFields(); },
    setSource: (bytes, name) => setSource(bytes, name), clearSource: text => clearSource(text),
    setBank: list => { bank = list; },
    markChanged: () => markChanged(), update: () => update(), redrawSource: () => drawSource(), sync: () => syncFields(),
    showResult: (bytes, o) => showResult(bytes, o), rebase: () => { if (source && !fitPending()) reference = {seconds: source.d, rate: source.rate, name: source.name}; }, fitPending: () => fitPending(), touch: id => touched.add(id), module: id => modules.find(m => m.id === id)
  };
  // A limit in a definition is a number or a function of duration, rate, channels and source. active(p) says whether
  // a parameter exists in the current mode and settings.
  function evalLimit(value) { return typeof value === 'function' ? value(source?.d ?? reference?.seconds ?? 1, source?.rate ?? reference?.rate ?? 48000, source?.channels || 1, source) : value; }
  function active(p) { return (!p.modes || p.modes.includes(mode)) && (!p.activeWhen || p.activeWhen(state, ctx)); }
  // Create the modules in the order of the definition. A page with a multichannel monitor plays results through it.
  const modules = (def.modules || []).map(m => Object.assign(CDP.modules[m.use](ctx, m), {id: m.key || m.use}));   // keeps a module's getters live (rows, text, hz)
  const monitor = modules.find(m => m.monitorAudio);
  const modeAvailable = m => Number.isInteger(m) && m > 0 && m <= modeCount && (!def.onlyModes || def.onlyModes.includes(m));

  // ------------------------------------------------------------ MODULE: source player
  // Playback of the source: Space toggles it (unless the focus is in a control), the slider and the line follow the
  // audio, and source and result never play together.
  function play() { if (!source || def.sourceFile || $('manual').open) return; if (audio.paused) { $('outAudio').pause(); audio.play().catch(err => $('status').textContent = err.message); } else audio.pause(); }
  if (!needs.generator) document.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && (e.target === $('sourceSeek') || !e.target.closest('input,textarea,select,button,audio,summary,a,[contenteditable]'))) { e.preventDefault(); play(); } });
  let anim = 0;
  function cursor() { if (!source) return; const t = audio.currentTime || 0; $('playline').style.left = clamp(t / source.d * 100, 0, 100) + '%'; $('sourceSeek').value = t; $('playread').textContent = seconds(t); }
  function tick() { cursor(); if (!audio.paused) anim = requestAnimationFrame(tick); }
  audio.onplay = () => { $('outAudio').pause(); cancelAnimationFrame(anim); tick(); };
  audio.onpause = () => { cancelAnimationFrame(anim); cursor(); }; audio.onseeked = cursor;
  $('sourceSeek').oninput = () => { const t = Number($('sourceSeek').value); audio.currentTime = t; $('playline').style.left = clamp(t / source.d * 100, 0, 100) + '%'; $('playread').textContent = seconds(t); };
  $('outAudio').onplay = () => audio.pause();

  // ------------------------------------------------------------ MODULE: Source interval (marker handles)
  // def.markers: [{id, label, get(state, ctx), set(state, t, ctx), modes}]; two markers shade the enclosed region.
  // A marker with `modes` shows and moves only in those modes (GRAIN R_EXTEND: stt and end in modes 1 and 3).
  const markers = def.markers || [];
  const shownMarkers = () => markers.filter(m => !m.modes || m.modes.includes(mode));
  // Marker drawing: two markers shade the region between them; every marker has a line and a name tag.
  function markerTime(m) { return m.get(state, ctx); }
  function drawMarkers(c, w, h) {
    const markers = shownMarkers();
    if (!markers.length) return;
    const x = m => clamp(markerTime(m) / source.d, 0, 1) * w;
    if (markers.length === 2) { c.fillStyle = '#aacbbe42'; c.fillRect(x(markers[0]), 0, x(markers[1]) - x(markers[0]), h); }
    c.font = '12px system-ui';
    for (const m of markers) {
      const px = x(m), label = m.label || m.id;
      line(c, px, 0, px, h, '#ffb178', 2); const width = c.measureText(label).width + 8, left = clamp(px, 0, w - width);
      c.fillStyle = '#172e31'; c.fillRect(left, 0, width, 18); c.fillStyle = '#ffb178'; c.fillText(label, left + 4, 13);
    }
  }
  // Move the marker that is being dragged and refresh the page.
  function placeMarker(t) { handle.set(state, t, ctx); markChanged(); syncFields(); }

  // ------------------------------------------------------------ validation
  // Source-bound settings (markers, or curves on the source clock) wait for a decision when the source length changes.
  const SOURCE_CLOCK = !!def.timeline?.sourceClock;
  // timeline.sourceLocation: the id of a lane whose values are source positions (e.g. DRUNK locus).
  // A click on the source sets that lane at the timeline cursor.
  const SOURCE_LOCATION = def.timeline?.sourceLocation || null;
  function fitPending() { return !!((markers.length || SOURCE_CLOCK || SOURCE_LOCATION || (typeof def.sourceBound === 'function' ? def.sourceBound(ctx) : def.sourceBound)) && source && reference && Math.abs(reference.seconds - source.d) > 1e-10); }
  // def.sourceless(mode): a mode that renders from its own sources, not the main one (SHIFTER mode 2).
  const haveSource = () => needs.generator || !!source || !!def.sourceless?.(mode);
  // The first thing that stops a render, as a sentence for the user, or '' when the settings are valid. Order:
  // missing source, source checks, bank, module data, unresolved source length, field ranges, the definition's own
  // check, late module checks, curves.
  function problem() {
    if (!haveSource()) { for (const m of modules) { const issue = m.noSourceProblem?.(); if (issue) return issue; } return ''; }
    { const issue = def.sourceCheck?.(state, ctx); if (issue) return issue; }   // checked before everything else (e.g. MCHITER mono)
    if (needs.bank && modeInput(mode) === 'bank' && bank.some(f => f.channels !== bank[0].channels || f.rate !== bank[0].rate)) return 'Match the sample rate and channel count of every source in the bank.';
    for (const m of modules) { const issue = m.earlyProblem?.(); if (issue) return issue; }   // checks CDP's source list before the fields
    if (fitPending() && !def.fitExempt?.(mode)) return def.fitMessage || (SOURCE_CLOCK || SOURCE_LOCATION ? 'Choose how to transfer the source-bound curve.' : 'Choose how to transfer the source positions.');
    for (const f of fieldDefs.filter(active)) {
      if (f.boolean || f.options || (f.optional && state[f.id] === null)) continue;
      const v = state[f.id] ?? f.blank, lo = evalLimit(f.lo), hi = evalLimit(f.hi);
      if (hi < lo) return 'The source is too short or outside the CDP limits for ' + f.label + '.';
      if (!Number.isFinite(v) || v < lo || v > hi || (f.integer && !Number.isInteger(v))) return f.label + ' requires ' + (f.integer ? 'a whole number' : 'a value') + ' between ' + fmt(lo, 7) + ' and ' + fmt(hi, 7) + '.';
    }
    const own = def.check?.(state, ctx); if (own) return own;
    for (const m of modules) { const issue = m.problem?.(); if (issue) return issue; }
    if (modules.some(m => m.replacesCurves?.())) return '';   // e.g. DOUBLETS source markers replace the segment curve
    return curves?.problem() || '';
  }

  // ------------------------------------------------------------ drawing
  // Source display: the waveform or spectrogram is drawn once into a background canvas; markers, cursor and module
  // overlays are drawn over it each time.
  function drawSource() {
    if (def.sourceFile) return;
    const box = surface('source'); if (!box || !source) return;
    const {ctx: c, w, h} = box;
    if (!background || background.width !== c.canvas.width || background.height !== c.canvas.height) {
      background = document.createElement('canvas'); background.width = c.canvas.width; background.height = c.canvas.height;
      const layer = background.getContext('2d'); layer.scale(background.width / w, background.height / h);
      if ($('sourceView').value === 'spectrum') layer.drawImage(spectralImage(source), 0, 0, w, h);
      else { line(layer, 0, h / 2, w, h / 2, '#3f5555'); waveform({ctx: layer, w, h}, source); }
    }
    c.drawImage(background, 0, 0, w, h);
    drawMarkers(c, w, h);
    if (SOURCE_CLOCK && curves) { const x = curves.cursor / source.d * w; line(c, x, 0, x, h, '#ffb178', 2); }
    for (const m of modules) m.drawSource?.(box);
  }
  // Redraw everything: source, result waveform and curve lanes.
  function draw() { drawSource(); const b = surface('result'); if (b) { if (result) waveform(b, result); else line(b.ctx, 0, b.h / 2, b.w, b.h / 2, '#3f5555'); } curves?.redraw(); }

  // ------------------------------------------------------------ MODULE: Fixed number, Integer, Boolean, Choice
  // Process controls appear in CDP argument order; controls marked `common` go to the Common settings block
  // in the fixed order below, the same on every page.
  const COMMON_ORDER = ['duration', 'channels', 'gain', 'splice', 'seed'];
  // Controls follow the order of the arguments over all modes; anything not in argv comes after, Common settings
  // last.
  const argvOrder = mm => (typeof def.argv === 'function' ? def.argv(mm) : def.argv);
  const order = [];
  for (let m = 1; m <= modeCount; m++) for (const id of argvOrder(m)) if (!order.includes(id)) order.push(id);
  const rank = f => f.common ? 1000 + COMMON_ORDER.indexOf(f.common) : (order.indexOf(f.id) < 0 ? 999 : order.indexOf(f.id));
  // touched holds the fields the user has changed: a new source does not reset their defaults.
  const touched = new Set();
  // Builds one field: a menu for options, a checkbox for a switch, a number box otherwise. An empty box means null
  // (CDP default) when the field is optional, and an invalid value otherwise.
  function fieldControl(f) {
    const label = el('label'), holder = f.common ? $('commonFields') : $('fields');
    label.dataset.field = f.id;
    let input;
    if (f.options) {
      input = el('select', {id: 'f-' + f.id}); f.options.forEach((name, i) => input.add(new Option(name, f.optionValues ? f.optionValues[i] : i)));   // optionValues: the state holds the listed value, not its index (SHIFTER subdiv)
      label.append(f.label + ' ', input); input.oninput = () => { state[f.id] = Number(input.value); changedField(f); };
    } else {
      input = el('input', {id: 'f-' + f.id});
      if (f.boolean) { input.type = 'checkbox'; label.append(input, ' ' + f.label); }
      else { input.type = 'number'; input.step = f.integer ? '1' : 'any'; label.append(f.label + ' ', input); }
      input.oninput = () => {
        if (f.boolean) state[f.id] = input.checked;
        else if (Number.isFinite(input.valueAsNumber)) state[f.id] = input.valueAsNumber;
        else state[f.id] = f.blank !== undefined || (f.optional && input.validity.badInput) ? NaN : null;
        touched.add(f.id); changedField(f);
      };
    }
    holder.append(label); state[f.id] = f.boolean ? !!evalLimit(f.initial) : evalLimit(f.initial);
    if (f.common) $('commonBlock').hidden = false;
  }
  // After a field changes: stop a running render, show or hide dependent fields, refresh curves, checks and drawing.
  function changedField(f) {
    markChanged(); if (f.regroup) curves?.regroup();
    for (const x of fieldDefs) if (x.activeWhen) $('f-' + x.id).parentNode.hidden = !active(x);   // a field shown only for some settings (WRAPPAGE centre)
    curves?.sync(); update(); drawSource();
  }
  // Writes the whole state back into the page: field values, limits, visibility, labels that depend on the mode,
  // module views, titles and the question about a new source length. Called after a mode change, a preset or a new
  // source.
  function syncFields() {
    for (const f of fieldDefs) {
      const e = $('f-' + f.id);
      if (f.boolean) e.checked = state[f.id];
      else if (f.options) e.value = String(state[f.id]);
      else { e.value = state[f.id] ?? f.blank ?? ''; e.min = evalLimit(f.lo); e.max = evalLimit(f.hi); }
      e.parentNode.hidden = !active(f);
      if (typeof f.flag === 'function') {   // a parameter that is positional in some modes and flagged in others
        f.label = labelFor({...f, label: def.params.find(q => q.id === f.id).label}, mode);
        const text = [...e.parentNode.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
        if (text) text.textContent = f.boolean ? ' ' + f.label : f.label + ' ';
      }
    }
    $('commonBlock').hidden = !def.timeline?.commonDuration && !fieldDefs.some(f => f.common && active(f));
    if (needs.bank) { $('bankControls').hidden = modeInput(mode) !== 'bank'; $('file').multiple = modeInput(mode) === 'bank'; }
    for (const m of modules) m.render?.();
    if (typeof def.intro === 'function') $('intro').textContent = def.intro(mode);
    syncResultKind();
    if (def.modes) { $('mode').value = String(mode); $('modePath').textContent = ' › ' + def.modes[mode - 1].label + ' (mode ' + mode + ')'; }
    if (curves) $('durationLabel').firstChild.textContent = (def.timeline?.label ? def.timeline.label(mode) : SOURCE_CLOCK ? 'Source duration' : def.timeline?.desc ? labelFor({...def.timeline, type: 'number', range: def.timeline.range}) : 'Automation span') + ' ';
    $('fitdesc').textContent = fitPending() ? def.fitDesc ? def.fitDesc(reference.seconds) : (SOURCE_CLOCK || SOURCE_LOCATION ? 'Curves were authored for ' : 'Positions were authored for ') + seconds(reference.seconds) + '.' : '';
    $('sourceChoice').hidden = !fitPending(); curves?.refreshAxes(); curves?.sync(); update(); draw();
  }
  // Light refresh after any edit: module updates, disabled fields, validation, buttons, readout and the data-file
  // panel.
  function update() {
    for (const m of modules) m.update?.();
    for (const f of fieldDefs) if (f.disabledWhen) $('f-' + f.id).disabled = !!f.disabledWhen(state);
    const issue = problem(); $('validation').textContent = issue; $('render').disabled = !haveSource() || !!issue || !!job;
    $('savePreset').disabled = !haveSource() || !!issue;
    $('readout').textContent = haveSource() && !issue && def.readout ? def.readout(state, ctx) || '' : '';
    if (def.dataPanel) refreshDataPanel();
  }
  // Ends a running render by stopping its worker.
  function stopJob() { job?.terminate(); job = null; $('cancel').hidden = true; }
  const textModule = () => modules.find(m => m.id === 'textResult');
  // def.textResult: true, or a function (mode, state) for a process whose modes write either a sound or a text file (CHIRIKOV).
  const isText = () => typeof def.textResult === 'function' ? !!def.textResult(mode, state) : !!def.textResult;
  const hasTextResult = () => isText() && textModule().hasData();
  function syncResultKind() {   // show the Result player or the Text result module, by mode
    if (typeof def.textResult !== 'function') return;
    const text = isText(); $('resultTitle').innerHTML = text ? 'Text result' : 'Render &amp; audition';
    $('result').hidden = $('download').hidden = $('resultend').parentElement.hidden = text;
    if (text) $('outAudio').hidden = true; else if (result) $('outAudio').hidden = false;
  }
  // Any edit cancels the running render and tells the user that the result shown is from earlier settings.
  function markChanged() {
    stopJob(); const own = modules.map(m => m.idleStatus?.()).find(Boolean);   // a module may name what is still missing
    $('status').textContent = result ? 'Settings changed · player and download contain the previous render.' : hasTextResult() ? 'Settings changed · preview and download contain the previous result.' : own || (haveSource() ? 'Ready to render.' : 'Load a source to render.');
  }

  // Show one file of a multi-file result (a module chooses it): a WAV in the player, or a text file for download.
  function showResult(bytes, o = {}) {
    const wav = o.wav !== false, next = wav ? parseWave(bytes, true, !!monitor) : null, url = blobURL([bytes], wav ? 'audio/wav' : 'text/plain');
    $('outAudio').pause(); if (resultURL) URL.revokeObjectURL(resultURL); result = next; resultURL = url; $('outAudio').hidden = !wav;
    if (wav) { if (monitor) monitor.monitorAudio(next); else $('outAudio').src = url; }
    $('resultend').textContent = wav ? seconds(next.d) : '';
    $('download').textContent = o.downloadText || 'Download WAV'; $('download').dataset.filename = o.filename; $('download').disabled = false; draw();
  }

  // ------------------------------------------------------------ MODULE: Source player / Ordered source bank
  // def.refreshInitials: a new source resets the source-dependent defaults the user has not changed (SHRINK).
  function setSource(bytes, name) {
    // Installs a source: check it, reset defaults that depend on its length, replace the player URL, then show its
    // name, format and duration. The first source also sets the reference and the default curves.
    const next = def.sourceFile ? def.sourceFile.parse(bytes) : parseWave(bytes);
    if (def.mono && next.channels !== 1) throw Error(title + ' requires a mono source.');
    if (source && def.refreshInitials) for (const f of fieldDefs) if (typeof f.initial === 'function' && !touched.has(f.id)) state[f.id] = f.initial(next.d, next.rate, next.channels, next);
    audio.pause(); source = next; source.name = name; background = null;
    if (!def.sourceFile) {
      if (sourceURL) URL.revokeObjectURL(sourceURL);
      sourceURL = blobURL([bytes], 'audio/wav'); audio.src = sourceURL; audio.hidden = false;
    }
    if (!reference) { reference = {seconds: source.d, rate: source.rate, name}; for (const f of fieldDefs) if (typeof f.initial === 'function' && !touched.has(f.id)) state[f.id] = evalLimit(f.initial); curves?.fresh(source.d); }
    if (!fitPending()) reference = {seconds: source.d, rate: source.rate, name};
    // timeline.extend(d): an output duration that must exceed the source (PSOW SUSTAIN dur) follows a longer source.
    if (curves && def.timeline?.extend && curves.duration <= next.d) curves.transfer(false, def.timeline.extend(next.d));
    $('filename').textContent = name;
    const wavOrigin = CDP.wavAnalysis.origin(source.bytes);
    $('srcinfo').textContent = def.sourceFile ? def.sourceFile.summary(source) + (wavOrigin ? ' · made from ' + wavOrigin.name + ': ' + wavOrigin.text : '') : source.channels + ' ch · ' + source.rate + ' Hz';
    $('sourceend').textContent = seconds(source.d);
    $('sourceSeek').max = source.d; $('sourceSeek').value = 0; $('sourceSeek').disabled = false; $('playread').textContent = seconds(0); $('playline').hidden = false; $('playline').style.left = '0%';
    $('filemsg').textContent = ''; markChanged(); syncFields();
  }
  // One sound (or analysis file), from the file button or from another page. A later request replaces one still loading.
  async function loadSource(bytes, name) {
    const request = ++sourceRequest;
    try {
      bytes = await bytes;
      // sourceFile.convert: a source that is made from the chosen file first (a WAV analysed on the page: CDP.wavInput).
      if (def.sourceFile?.convert) { $('filemsg').textContent = def.sourceFile.converting?.(name, bytes) || ''; ({bytes, name} = await def.sourceFile.convert(bytes, name)); $('filemsg').textContent = ''; }
      if (request === sourceRequest) { const had = !!source; setSource(bytes, name); for (const m of modules) m.sourceLoaded?.(had); }
    } catch (err) { if (request === sourceRequest) throw err; }
  }
  $('file').onchange = e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    loadSource(f.arrayBuffer().then(b => new Uint8Array(b)), f.name).catch(err => { $('filemsg').textContent = err.message; });
  };
  // Other pvoc anal settings: a source made from a WAV is made again, and time positions stay where they are.
  if (def.sourceFile?.wavKind) for (const id of ['wavPoints', 'wavOverlap']) $(id).onchange = async () => {
    CDP.wavAnalysis.points = Number($('wavPoints').value); CDP.wavAnalysis.overlap = Number($('wavOverlap').value);
    const o = source && CDP.wavAnalysis.origin(source.bytes); if (!o) return;
    const pending = fitPending();
    try { await loadSource(o.bytes, o.name); if (!pending && fitPending()) bindSource(false); }
    catch (err) { $('filemsg').textContent = err.message; }
  };
  // Removes the source, for example when a module has emptied its slot.
  function clearSource(text) {
    audio.pause(); audio.removeAttribute('src'); source = null; background = null; $('filename').textContent = text; $('srcinfo').textContent = ''; markChanged(); update();
    const c = $('source'); c.getContext('2d').clearRect(0, 0, c.width, c.height);
  }
  // Shows the selected bank slot in the source display, or an empty display when the slot has no sound.
  function showSlot() {
    for (const m of modules) m.slotChange?.(bank, slot, source);
    const select = $('bank'); select.replaceChildren(...bank.map((f, i) => new Option((i + 1) + ' · ' + f.name, i))); select.value = slot;
    if (bank[slot]) setSource(bank[slot].bytes, bank[slot].name);
    else { audio.pause(); audio.removeAttribute('src'); source = null; background = null; $('filename').textContent = 'Load a WAV'; $('source').getContext('2d').clearRect(0, 0, $('source').width, $('source').height); markChanged(); update(); }
  }
  // Bank of sources: loading several files at once, checking that rate and channels match, and changing the order.
  // Modules are told about each move, so that their references to slots stay right.
  if (needs.bank) {
    $('file').onchange = async e => {
      try {
        const files = [...e.target.files]; e.target.value = ''; const multi = modeInput(mode) === 'bank'; const added = [];
        for (const f of (multi ? files : files.slice(0, 1))) {
          const bytes = new Uint8Array(await f.arrayBuffer()), wav = parseWave(bytes);
          const first = added[0] ?? bank[0];
          if (def.mono && wav.channels !== 1) throw Error('This process requires mono sources.');
          if (multi && first && (first.rate !== wav.rate || (!def.mono && first.channels !== wav.channels))) throw Error(def.mono ? 'Source sample rates must match.' : 'Sources in a bank must share sample rate and channel count.');
          added.push({name: f.name, bytes, rate: wav.rate, channels: wav.channels, d: wav.d});
        }
        if (!added.length) return;
        if (!multi) { if (bank.length) bank[slot] = added[0]; else bank.push(added[0]); for (const m of modules) m.sourceReplaced?.(); } else bank.push(...added);
        showSlot();
      } catch (err) { $('filemsg').textContent = err.message; }
    };
    $('bank').onchange = e => { slot = +e.target.value; showSlot(); };
    for (const [id, step] of [['up', -1], ['down', 1]]) $(id).onclick = () => { const j = slot + step; if (j < 0 || j >= bank.length) return; for (const m of modules) m.bankMove?.(slot, j); [bank[j], bank[slot]] = [bank[slot], bank[j]]; slot = j; showSlot(); };
    $('drop').onclick = () => { for (const m of modules) m.bankDrop?.(slot); bank.splice(slot, 1); slot = Math.max(0, Math.min(slot, bank.length - 1)); showSlot(); };
  }
  // The input files of the command: a module's own files, nothing for a generator, one source, or the bank as
  // in0.wav, in1.wav ….
  function inputFiles() {
    const own = modules.find(m => m.inputFiles); if (own) return own.inputFiles();
    if (needs.generator) return {};
    if (modeInput(mode) !== 'bank') return {[def.sourceFile?.path(source) || '/in.wav']: source.bytes};
    return bank.length ? Object.fromEntries(bank.map((f, i) => ['/in' + i + '.wav', f.bytes])) : {'/in.wav': source.bytes};
  }
  // Answers the question about a new source length: fit = true scales marker times and curves to the new length,
  // false keeps them in seconds.
  function bindSource(fit) {
    if (!fitPending()) return;
    if (fit) { const scale = source.d / reference.seconds; for (const m of markers) m.scale?.(state, scale); }
    for (const m of modules) m.bindSource?.(fit, source.d / reference.seconds, source.d);
    if (SOURCE_CLOCK) curves.transfer(fit, source.d);
    if (SOURCE_LOCATION && fit) curves.scaleValues(SOURCE_LOCATION, source.d / reference.seconds);
    reference = {seconds: source.d, rate: source.rate, name: source.name}; markChanged(); syncFields();
  }
  $('fitLoc').onclick = () => bindSource(true); $('keepLoc').onclick = () => bindSource(false);
  $('sourceView').onchange = () => { background = null; drawSource(); };
  function pointerTime(e) { const b = $('source').getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 1) * source.d; }
  // Modules that edit on the source (cuts, syllables) get the pointer first. On the source clock a click moves the cursor.
  // Pointer on the source display, in this order: modules that edit there, a lane of source positions, the source
  // clock, then the nearest marker.
  let clockHandle = null;
  $('source').onpointerdown = e => {
    for (const m of modules) if (m.pointerDown?.(e)) return;
    if (SOURCE_LOCATION && e.button === 0 && source && !fitPending() && curves) { clockHandle = e.pointerId; $('source').setPointerCapture(e.pointerId); curves.setAtCursor(SOURCE_LOCATION, pointerTime(e)); return; }
    if (SOURCE_CLOCK && e.button === 0 && source && !fitPending() && curves) { clockHandle = e.pointerId; $('source').setPointerCapture(e.pointerId); curves.fromSource(pointerTime(e)); return; }
    const markers = shownMarkers();
    if (e.button !== 0 || !source || fitPending() || !markers.length) return;
    const t = pointerTime(e); handle = markers.reduce((a, b) => Math.abs(t - markerTime(a)) <= Math.abs(t - markerTime(b)) ? a : b);
    if (markers.length === 2 && markerTime(markers[0]) === markerTime(markers[1])) handle = markers[t > markerTime(markers[0]) ? 1 : 0];
    $('source').setPointerCapture(e.pointerId); placeMarker(t);
  };
  $('source').onpointermove = e => {
    for (const m of modules) if (m.pointerMove?.(e)) return;
    if (clockHandle !== null && e.pointerId === clockHandle) { if (SOURCE_LOCATION) curves.setAtCursor(SOURCE_LOCATION, pointerTime(e)); else curves.fromSource(pointerTime(e)); return; }
    if (handle) placeMarker(pointerTime(e));
  };
  $('source').onlostpointercapture = e => { for (const m of modules) if (m.pointerLost?.(e)) return; handle = null; clockHandle = null; };

  // ------------------------------------------------------------ MODULE: Process preset
  // Version 1 format, unchanged from the single-file editors, so their presets load here.
  // The current settings as a JSON object. Modules and curves add their own parts.
  function preset() {
    const p = {version: 1, process: processId, name: $('presetName').value.trim() || title, mode, reference, parameters: {...state}};
    if (needs.bank) { p.sourceSlot = slot; p.bank = bank.map(f => f.name); }
    for (const m of modules) Object.assign(p, m.save?.());
    p.automation = curves?.snapshot() ?? null;
    return p;
  }
  // Loads a preset. Everything is checked before anything is changed: version, process, mode, reference, field types
  // and curves. def.importPreset converts older formats first.
  function restore(p) {
    p = def.importPreset ? def.importPreset(p, ctx, preset) : p;
    if (p?.version !== 1 || p.process !== processId || !Number.isInteger(p.mode) || p.mode < 1 || p.mode > modeCount || typeof p.name !== 'string' ||
      (!needs.generator && (!Number.isFinite(p.reference?.seconds) || p.reference.seconds <= 0 || !Number.isFinite(p.reference?.rate) || p.reference.rate <= 0)) ||
      !fieldDefs.every(f => f.boolean ? typeof p.parameters?.[f.id] === 'boolean' : (p.parameters?.[f.id] === null || (Number.isFinite(p.parameters?.[f.id]) && (!f.integer || Number.isInteger(p.parameters[f.id]))))) ||
      (curves && !curves.valid(p.automation)) || (SOURCE_CLOCK && p.automation.duration !== p.reference.seconds)) throw Error('Incompatible or incomplete ' + title + ' preset.');
    if (def.onlyModes && !def.onlyModes.includes(p.mode)) throw Error('This preset uses mode ' + p.mode + ', which this page does not offer.');
    if (needs.bank && p.bank?.length && p.bank.join('\n') !== bank.map(f => f.name).join('\n')) throw Error('Load sources in this order: ' + p.bank.join(', '));
    if (needs.bank && bank.length && Number.isInteger(p.sourceSlot) && p.sourceSlot >= 0 && p.sourceSlot < bank.length && p.sourceSlot !== slot) { slot = p.sourceSlot; showSlot(); }
    for (const m of modules) m.restore?.(p);
    reference = needs.generator ? null : {...p.reference}; mode = p.mode; $('presetName').value = p.name; for (const f of fieldDefs) state[f.id] = p.parameters[f.id];
    if (curves) curves.restore(p.automation); markChanged(); syncFields();
  }
  $('savePreset').onclick = () => { const p = preset(); download(p.name + '.' + key + '.json', JSON.stringify(p, null, 2), 'application/json'); $('presetmsg').textContent = 'Preset saved.'; };
  $('loadPreset').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const n = ++presetRequest;
    try { const p = JSON.parse(await f.text()); if (n !== presetRequest) return; restore(p); $('presetmsg').textContent = 'Loaded ' + f.name; }
    catch (err) { if (n === presetRequest) $('presetmsg').textContent = err.message; }
  };

  // ------------------------------------------------------------ MODULE: Render record (command, worker, result player)
  // argv tokens: parameter id, @duration, @module:<id>, or @out to place the output at that position.
  // A field or curve prints its value, prefixed by its flag; a switch prints its flag when on.
  // Turns one token of def.argv into command-line text (null = leave it out).
  function argumentFor(token, tables) {
    if (token === '@out') return outputPath();
    if (token === '@duration') return curves.duration;
    if (token.startsWith('@module:')) { const [id, part] = token.slice(8).split(':'); return modules.find(m => m.id === id).argument(tables, part); }   // '@module:<id>[:<part>]'
    const f = fieldDefs.find(x => x.id === token && active(x));
    const flagOf = p => typeof p.flag === 'function' ? p.flag(mode) : p.flag;
    if (f) {
      if (f.boolean) return state[f.id] ? flagOf(f) : null;
      if (f.args) return f.args[state[f.id]] || null;   // a choice that prints one of several flags, or nothing
      if (f.omitWhen?.(state, ctx)) return null;   // a flag CDP receives only when it changes something (ROTOR -d above 0)
      if ((f.optional || f.blank !== undefined) && state[f.id] === null) return null;   // blank: CDP's own default, flag left out (ZIGZAG splice)
      return (flagOf(f) || '') + String(f.value ? f.value(state, ctx) : state[f.id]);   // value(state): what CDP receives, if not the field itself
    }
    const c = curveDefs.find(x => x.id === token && active(x));
    if (c) {
      const arg = curves.argument(c.id, tables);
      return arg === null ? null : (flagOf(c) || '') + arg;
    }
    return null;
  }
  const outputPath = () => def.outputPath ? def.outputPath(mode, state) : (def.output || '') + '/out.wav';
  // ---- Data files panel (def.dataPanel): pasted[name] replaces that file in the command until discarded.
  const pasted = {}, dataUI = {};
  // Keeps one text box per data file of the command, in step with the editors unless the user is typing or has pasted
  // a text.
  function refreshDataPanel() {
    const box = $('dataFiles'); if (!box) return;
    let tables = {}; try { const own = modules.find(m => m.command); if (!own) tables = command(def.dataPanel === 'editor').tables; } catch (e) { return; }
    const names = Object.keys(tables);
    for (const n of Object.keys(dataUI)) if (!names.includes(n)) { dataUI[n].wrap.remove(); delete dataUI[n]; delete pasted[n]; }
    for (const n of names) {
      let u = dataUI[n];
      // First appearance of a file: create its text box and buttons.
      if (!u) {
        const loader = modules.find(m => m.loadText);
        u = dataUI[n] = {wrap: el('div', {class: 'datafile'}), area: el('textarea', {rows: 8, spellcheck: 'false', 'aria-label': 'Text of ' + n}), dirty: false};
        const head = el('div', {class: 'controls'}), name = el('b', {class: 'mono', text: n}), msg = el('span', {class: 'subtle', role: 'status'});
        const load = el('button', {text: 'Load into the editor'}), use = el('button', {text: 'Use for the render'}), drop = el('button', {text: 'Discard pasted text'}), copy = el('button', {text: 'Copy'});
        u.msg = msg; u.drop = drop;
        u.area.oninput = () => { u.dirty = true; msg.textContent = def.dataPanel === 'editor' ? 'Edited: choose “Load into the editor”.' : 'Edited: choose “Load into the editor” or “Use for the render”.'; };
        load.onclick = () => {
          try { const r = modules.map(m => m.loadText?.(n, u.area.value)).find(x => typeof x === 'string'); if (r === undefined) throw Error('No editor on this page reads ' + n + '; use “Use for the render”.');
            delete pasted[n]; u.dirty = false; msg.textContent = 'Loaded into the editor · ' + r + '.'; markChanged(); update(); }
          catch (e) { msg.textContent = e.message; }
        };
        use.onclick = () => { pasted[n] = u.area.value.endsWith('\n') ? u.area.value : u.area.value + '\n'; u.dirty = false; markChanged(); update(); };
        drop.onclick = () => { delete pasted[n]; u.dirty = false; markChanged(); update(); };
        copy.onclick = () => { navigator.clipboard?.writeText(u.area.value).then(() => { msg.textContent = 'Copied.'; }, () => { u.area.select(); }); };
        if (!loader) load.hidden = true;
        head.append(name, copy, load, ...(def.dataPanel === 'editor' ? [] : [use, drop]), msg); u.wrap.append(head, u.area); box.append(u.wrap);
      }
      u.drop.hidden = !(n in pasted);
      if (n in pasted) u.msg.textContent = 'The render uses the pasted text, not the editor’s.';
      else if (!u.dirty && u.msg.textContent.startsWith('The render uses')) u.msg.textContent = '';
      if (!u.dirty && document.activeElement !== u.area) u.area.value = tables[n];
    }
    if (!names.length) box.textContent = 'This command writes no data files.';
    else if (box.firstChild?.nodeType === 3) box.firstChild.remove();
  }
  // Builds the full command as {argv, tables}: program argument, mode, input files, output file, then the parameters.
  // tables are the text files the command needs. def.transformCommand may adjust the result (fault layers use it).
  function command(preview = false) {
    const own = modules.find(m => m.command); if (own) return own.command();   // an RTX page with no CDP command (RTX Ceracu)
    const tables = {};
    const order = argvOrder(mode);
    const args = order.flatMap(t => { const a = argumentFor(t, tables); return Array.isArray(a) ? a : [a]; }).filter(a => a !== null && a !== undefined && a !== '');
    const out = order.includes('@out') ? [] : [outputPath()];
    // argv0, program and engine may depend on the settings (ITERATE runs MCHITER when it scatters across channels).
    const argv0 = typeof def.argv0 === 'function' ? def.argv0(state, mode) : def.argv0;
    const engineMode = def.engineMode ? def.engineMode(mode, state) : mode;
    for (const [k, v] of Object.entries(pasted)) if (k in tables) tables[k] = v;   // Data files panel: text pasted for the render
    const inputs = preview && !haveSource() ? [] : Object.keys(inputFiles());
    const cmd = {argv: [...(argv0 ? [argv0] : []), ...(def.modes ? [String(engineMode)] : def.fixedMode ? [def.fixedMode] : []), ...inputs, ...out, ...args.map(String)], tables};
    return def.transformCommand?.(cmd, ctx) || cmd;
  }
  const workerURL = blobURL([workerSource(def.workerCode, !!def.noCDP, def.standaloneEngine)], 'text/javascript');
  // A module may replace the single CDP run with its own job (RTX pages): renderJob() returns
  // {message, commandText, tables}; message names a custom job from def.workerCode.
  const renderJob = () => modules.find(m => m.renderJob)?.renderJob() || null;
  // Cancel keeps the previous render.
  $('cancel').onclick = () => { stopJob(); update(); $('status').textContent = 'Render cancelled.' + (result || hasTextResult() ? ' Previous render retained.' : ''); };
  // Render: build the command, show it in the log, start a worker, and on success install the result in the player. A
  // failure leaves the previous result in place.
  $('render').onclick = () => {
    if (!haveSource() || job || problem()) return;
    const fail = msg => { $('status').textContent = 'Render failed · ' + msg + (result || hasTextResult() ? ' · Previous render retained.' : ''); };
    try {
      const custom = renderJob(), {argv, tables, env} = custom || command();
      $('command').textContent = custom ? custom.commandText : Object.entries(env || {}).map(([k, v]) => k + '=' + v + ' ').join('') + (typeof program === 'function' ? program(state, mode) : program) + ' ' + argv.join(' ');
      $('tableFiles').replaceChildren(...Object.entries(tables).map(([k, v]) => { const box = el('details'), head = el('summary', {text: k}), pre = el('pre', {text: v}); box.append(head, pre); return box; }));
      $('stdout').textContent = $('stderr').textContent = ''; $('status').textContent = 'Rendering…';
      // A page with its own engine (noCDP) uses a classic worker, as its original did; it also starts from file://.
      const worker = new Worker(workerURL, def.noCDP ? {} : {type: 'module'}); job = worker; $('cancel').hidden = false; update();
      // Messages from the worker: progress, an error, or the finished files. Messages of a cancelled worker are
      // ignored.
      worker.onmessage = ({data}) => {
        if (job !== worker) return;
        if (data.progress !== undefined) { $('status').textContent = 'Rendering ' + data.progress + (data.total ? ' / ' + data.total : '') + '…'; return; }
        stopJob(); update(); $('stdout').textContent = data.stdout || ''; $('stderr').textContent = data.stderr || '';
        try {
          if (data.error) throw Error(data.error + (def.errorHint?.(state, ctx, data.error) || ''));
          if (isText()) {   // a process that writes a text file (BANKFRQS): the Text result module shows it
            let status = 'Rendered'; for (const m of modules) { const s = m.rendered?.(data, source); if (typeof s === 'string') status = s; }
            $('status').textContent = status; return;
          }
          // A sound result: read it, put it in the player and name the download after the source. A module may
          // replace the status line.
          const next = parseWave(data.out, true, !!monitor), url = blobURL([data.out], 'audio/wav');
          if (resultURL) URL.revokeObjectURL(resultURL); result = next; resultURL = url;
          if (monitor) monitor.monitorAudio(next); else $('outAudio').src = url;
          $('outAudio').hidden = false;
          const base = modules.find(m => m.downloadBase)?.downloadBase() ?? (needs.generator ? null : source.name.replace(/\.wav$/i, ''));
          $('download').disabled = false; $('download').dataset.filename = (base == null ? '' : base + '-') + (def.downloadSuffix || key) + '.wav';
          let status = null; for (const m of modules) { const s = m.rendered?.(data, source); if (typeof s === 'string') status = s; }   // a module may replace the status line
          $('resultend').textContent = seconds(result.d); $('status').textContent = status ?? 'Rendered · ' + seconds(result.d) + ' · ' + result.channels + ' ch · ' + result.rate + ' Hz'; draw();
        } catch (err) { fail(err.message); }
      };
      worker.onerror = e => { if (job === worker) { stopJob(); update(); $('stderr').textContent = e.message; fail(e.message); } };
      // Send the job: the command or the module's custom job, the input files, and the engines this mode needs.
      const engines = typeof def.engine === 'function' ? def.engine(state, mode) : def.engine;
      worker.postMessage(def.noCDP ? custom.message : {...(custom ? custom.message : {argv, tables, env, inputs: inputFiles(), outPattern: typeof def.outPattern === 'function' ? def.outPattern(mode, state) : def.outPattern, successCode: def.successCode, trapAfter: typeof def.trapAfter === 'function' ? def.trapAfter(mode, state) : def.trapAfter}), core: def.standaloneEngine ? undefined : CDP_ENGINE['cdp-core.wasm'],
        side: Object.fromEntries(engines.map(n => [n + '.wasm', CDP_ENGINE[n + '.wasm']]))});
    } catch (err) { stopJob(); update(); fail(err.message); }
  };
  // Download the result; a click on the result waveform moves its playback position.
  $('download').onclick = () => { if (resultURL) { const a = el('a', {href: resultURL, download: $('download').dataset.filename}); a.click(); } };
  $('result').onclick = e => { if (result) { const b = $('result').getBoundingClientRect(); $('outAudio').currentTime = clamp((e.clientX - b.left) / b.width, 0, 1) * result.d; } };
  if ($('notices')) $('notices').href = blobURL([window.CDP_LEGAL || ''], 'text/plain');

  // ------------------------------------------------------------ start
  // Build the page from its parts: fields in order, then modules in their three places, then the mode menu and the
  // curve editor.
  if (def.textResult === true) { $('result').hidden = $('download').hidden = $('resultend').parentElement.hidden = true; }
  $('presetName').value = title;
  $('intro').textContent = typeof def.intro === 'function' ? def.intro(mode) : def.intro || '';
  for (const f of [...fieldDefs].sort((a, b) => rank(a) - rank(b))) fieldControl(f);
  if (def.timeline?.commonDuration) $('commonFields').prepend($('durationLabel'));
  for (const m of modules) m.mount?.($('processModules'));
  for (const m of modules) m.mountSource?.($('sourceModules'));
  for (const m of modules) m.mountResult?.($('resultModules'));
  if (def.modes) {
    def.modes.forEach((m, i) => {
      const available = modeAvailable(i + 1);
      if (available || def.showUnavailableModes) {
        const option = new Option((i + 1) + ' · ' + m.label, i + 1);
        option.disabled = !available;
        $('mode').add(option);
      }
    });
    $('mode').onchange = () => {
      const next = Number($('mode').value);
      if (!modeAvailable(next)) { $('mode').value = String(mode); return; }
      mode = next; curves?.regroup(); markChanged(); syncFields();
    };
  }
  // The curve editor receives the hooks through which modules can add a time grid, draw over lanes or follow a time
  // stretch.
  if (needs.curves) curves = CDP.curveEditor(def, curveDefs, ctx, {evalLimit, active, markChanged, update, drawSource, fitPending: () => fitPending(), title,
    timeGrid: modules.find(m => m.timeGrid)?.timeGrid, laneOverlay: (...a) => { for (const m of modules) m.laneOverlay?.(...a); },
    timeBound: () => modules.some(m => m.timeBound?.()), timeStretch: ratio => { for (const m of modules) m.timeStretch?.(ratio); }});
  if (needs.generator) curves?.fresh();
  if (SOURCE_CLOCK) { $('fitLoc').textContent = 'Fit curve times to source'; $('keepLoc').textContent = 'Keep curve times in seconds'; }
  syncFields(); new ResizeObserver(draw).observe($('source'));
  // Files handed over by another page's "Open in …" button (CDP.package): mode, sound, datafiles, then shared settings.
  // The sound comes first, because editors check their data against it. A module with receivePackage takes the whole package.
  async function receivePackage(id) {
    const say = text => { $('filemsg').textContent = text; };
    say('Receiving files from the other page…');
    let p; try { p = await CDP.package.take(id); } catch (e) { say('Could not receive the files: ' + e.message + '.'); return; }
    if (!p) { say('The files are no longer stored in the browser. Use the “Open in …” button on the first page again.'); return; }
    // Report each file on its own: one that does not fit does not stop the others.
    say('');
    const own = modules.find(m => m.receivePackage); if (own) return own.receivePackage(p);
    const file = i => p.files.find(f => f.id === i.file), arrived = [], failed = [];
    const attempt = async (name, use) => { try { const note = await use(); arrived.push(name + (note ? ' (' + note + ')' : '')); } catch (e) { failed.push(name + ' could not be used: ' + e.message); } };
    if (p.to.mode && def.modes) { $('mode').value = String(p.to.mode); $('mode').onchange(); }
    for (const i of p.inputs.filter(i => i.slot === 'source')) await attempt(file(i).name, async () => {
      if (needs.generator || needs.bank) throw Error('this page has no single source.');
      await loadSource(file(i).bytes, file(i).name);
    });
    for (const i of p.inputs.filter(i => i.slot !== 'source')) await attempt(file(i).name, () => {
      const text = new TextDecoder().decode(file(i).bytes), r = modules.map(m => m.loadText?.(i.slot, text)).find(x => typeof x === 'string');
      if (r === undefined) throw Error('this page has no editor for ' + i.slot + '.');
      return r === file(i).name ? '' : r;
    });
    try { applySettings(p.settings || {}); } catch (e) { failed.push('Settings could not be used: ' + e.message); }
    markChanged(); update();
    say([arrived.length ? 'From ' + p.from.title + ': ' + arrived.join(', ') + '.' : '', ...failed,
      p.missing?.length ? p.from.title + ' did not have: ' + p.missing.join(', ') + '.' : '', haveSource() ? '' : 'Load a source to render.'].filter(Boolean).join(' '));
  }
  // Shared settings from the other page: fixed values go into the fields, curves into the curve document. The
  // document is checked as a whole before it is used.
  function applySettings(settings) {
    const doc = curves?.snapshot(); let curved = false;
    for (const [id, value] of Object.entries(settings)) {
      if (fieldDefs.some(f => f.id === id)) { state[id] = value; touched.add(id); }
      else if (doc?.parameters[id]) { doc.parameters[id] = value; curved = true; }
      else throw Error('this page has no parameter ' + id + '.');
    }
    if (curved) { if (!curves.valid(doc)) throw Error('the curves do not fit this page.'); curves.restore(doc); }
    syncFields();
  }
  const handed = new URLSearchParams(location.search).get('package');
  if (handed) receivePackage(handed);
  // Test hook: the equivalence tests read the command and drive presets through this object.
  CDP.page = {command, renderJob, preset, restore, fitPending, state, get mode() { return mode; }, get result() { return result; }, syncFields, problem, module: id => modules.find(m => m.id === id)};
};

// ---------------------------------------------------------------- MODULE: Type 1 curve editor
// Fixed value or breakpoints per parameter, lane groups and overlays, Y view and scale, curve files,
// optional Monophonic roll on the pitch lane (param.pitch: 'midi' | 'st' | 'hz' | 'ratio') and the Curved mode
// (param.glissando; shown as "Curved"). param.rollTransitions: the roll writes a held start and end per note and a
// transition into the next note (Step, Linear or Curved, with a length). param.snapInit: initial pitch snap (0, .5, 1).
// Hooks from the definition: param.modes / activeWhen (lane visibility), param.view (initial Y view),
// param.nearestModes (nearest-breakpoint reading), param.alwaysFile, param.startAsCurve,
// def.timeline {init, range}, def.curveCheck(params, helpers).
CDP.curveEditor = function (def, defs, ctx, host, P = '') {   // P: id prefix of a second timeline (timelineSection)
  const {evalLimit, markChanged, update, drawSource, fitPending, title} = host;
  // Pitch lanes. A pitch lane stores CDP's own unit (Hz, MIDI, semitones or a speed ratio); pitchNumber and
  // pitchValue convert to semitones and back, so that drawing, snapping and slides are the same for all of them.
  // Pitch lanes offer a Monophonic roll. ROTOR has two (minp, maxp); the first keeps the ids 'pitchSnap' and 'rollHint'.
  const PITCHES = defs.filter(p => p.pitch).map(p => p.id), PITCH = PITCHES[0], rolls = {};
  const isPitch = id => PITCHES.includes(id), rollOn = id => isPitch(id) && !!rolls[id];
  // 'hz' and 'ratio' lanes are drawn on a log scale in the roll and Curved modes. A speed ratio is edited in semitones.
  const hertzPitch = id => ['hz', 'ratio'].includes(params[id].def.pitch);
  const pitchNumber = (id, value) => params[id].def.pitch === 'hz' ? 69 + 12 * Math.log2(value / 440) : params[id].def.pitch === 'ratio' ? 12 * Math.log2(value) : value;
  const pitchValue = (id, note) => params[id].def.pitch === 'hz' ? 440 * 2 ** ((note - 69) / 12) : params[id].def.pitch === 'ratio' ? 2 ** (note / 12) : note;
  const snapBox = id => $(id === PITCH ? 'pitchSnap' : id + 'PitchSnap'), hintId = id => id === PITCH ? 'rollHint' : id + 'RollHint';
  const pitchStep = id => params[id].def.glissando ? Number(snapBox(id).value) : Number(snapBox(id).checked);
  // Rounds a value to the chosen pitch step (semitone or quarter tone) when snapping is on.
  function snapPitch(id, value) {
    const step = pitchStep(id);
    return step ? pitchValue(id, Math.round(pitchNumber(id, value) / step) * step) : value;
  }
  const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  // The value of a pitch lane in words: note name with cents and MIDI number, or semitones for intervals.
  function pitchReadout(id, value) {
    const midi = pitchNumber(id, value);
    if (!Number.isFinite(midi)) return '';
    if (params[id].def.pitch === 'st') return (midi > 0 ? '+' : '') + fmt(midi, 3) + ' st';
    if (params[id].def.pitch === 'ratio') return (midi > 0 ? '+' : '') + fmt(midi, 3) + ' st · ratio ' + fmt(value, 5);
    const note = Math.round(midi - 1e-10), cents = Math.round((midi - note) * 100);
    const name = noteNames[(note % 12 + 12) % 12] + (Math.floor(note / 12) - 1);
    return name + (cents ? ' ' + (cents > 0 ? '+' : '−') + Math.abs(cents) + '¢' : '') + ' · MIDI ' + fmt(midi, 3);
  }
  const laneActive = id => host.active(defs.find(p => p.id === id));
  // One record per lane: title, unit, colour, legal limits, fixed value and, added below, its points. The legal
  // limits may depend on the source.
  const palette = ['#315e91', '#ad502a', '#55711c', '#8c4085', '#317576', '#ba434b', '#855d1b', '#4e4b86', '#2f804e', '#8a5c4c', '#5b6d89', '#99486a', '#306953'];
  const params = Object.fromEntries(defs.map((d, i) => [d.id, {id: d.id, title: labelFor(d), unit: d.unit || '', color: palette[(d.colorIndex ?? i) % palette.length],
    initial: d.init, lo: d.range[0], hi: d.range[1], value: evalLimit(d.init), def: d}]));
  const ids = Object.keys(params);
  // Lane layouts: all lanes in one graph, one graph per lane, and the groups that the definition declares.
  const layouts = {all: [ids], separate: ids.map(k => [k])};
  const groupNames = {};
  for (const [layout, groups] of Object.entries(def.groups || {})) {
    layouts[layout] = Object.values(groups);
    groupNames[layout] = Object.fromEntries(Object.entries(groups).map(([label, group]) => [group.join(), label]));
  }
  // State of the timeline: duration in seconds, cursor, tempo and unit, the selected point or segment, and the
  // current drag.
  const timeline = def.timeline || {};
  const durMin = timeline.range?.[0] ?? 0, durMax = timeline.range?.[1] ?? 32767;
  let duration = 3, cursor = 0, bpm = 60, unit = 's', selected = null, selectedSegment = null, drag = null, frame = 0;
  const bounds = id => [evalLimit(params[id].lo), evalLimit(params[id].hi)];
  function changed() { markChanged(); sync(); }
  // Writes the lane data into the controls: cursor time, value at the cursor or of the selected point, scale, mode,
  // and the pitch tools of pitch lanes.
  function sync() {
    $(P + 'cursorlabel').textContent = 'Cursor ' + timeText(cursor);
    for (const [id, p] of Object.entries(params)) {
      const field = $(id + 'val');
      const value = selected?.id === id ? selected.node.v : at(p, cursor);
      if (document.activeElement !== field) field.value = fmt(value, 8);
      $(id + 'dist').value = p.distribution?.kind || 'linear';
      $(id + 'dist').disabled = !!stepKind(p) || glissOn(p);
      $(id + 'mode').value = p.curve ? (rollOn(id) ? 'roll' : glissOn(p) ? 'glissando' : 'curve') : 'fixed';
      if (isPitch(id)) { const on = p.curve && rollOn(id); $(hintId(id)).hidden = $(id + 'midiButton').hidden = !on; $(id).style.height = on && !p.def.glissando ? '320px' : ''; }
      if (p.def.glissando) {
        const segment = currentSegment(p);
        $(id + 'glissControls').hidden = !glissOn(p);
        $(id + 'straighten').disabled = !segment;
        $(id + 'segmentRange').textContent = segment ? timeText(segment[0].t) + ' → ' + timeText(segment[1].t) : '';
        $(id + 'noteReadout').textContent = pitchReadout(id, document.activeElement === field ? field.valueAsNumber : value);
      }
      $(id + 'del').hidden = selected?.id !== id || !p.curve || selected.node.t === 0;
      $(id + 'clear').disabled = !p.points.length;
      const [a, b] = axisRange(id);
      $(id + 'outside').textContent = (p.curve ? p.points : [{v: p.value}]).some(n => n.v < a || n.v > b) ? 'Values outside view' : '';
    }
    redraw(); update(); drawSource();
  }
  // Drawing is delayed to the next animation frame, so that many changes in a row cause one redraw.
  function redraw() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); }); }
  // Maps a value to the graph's scale (exponential or logarithmic, k = strength of the curve) or, with inverse, back.
  // Outside the scale's range it continues along the tangent.
  function distribution(s, value, inverse = false) {
    if (!s) return value;
    const u = (value - s.lo) / (s.hi - s.lo), k = s.k, log = Math.log1p(k);
    const exp = (s.kind === 'exp') === inverse;
    const slope = exp ? log / k : k / log;
    const endSlope = exp ? slope * (1 + k) : slope / (1 + k);
    let v;
    if (u < 0) v = u * slope;
    else if (u > 1) v = 1 + (u - 1) * endSlope;
    else if (u === 0 || u === 1) v = u;
    else v = exp ? Math.expm1(u * log) / k : Math.log1p(k * u) / log;
    return s.lo + v * (s.hi - s.lo);
  }
  function validDistribution(s) {
    return s == null || (['exp', 'log'].includes(s.kind) && Number.isFinite(s.lo) && Number.isFinite(s.hi) && s.hi > s.lo && Number.isFinite(s.k) && s.k > 0 && s.k <= 1e8);
  }
  // The value a fraction w of the way from a to b, straight on the selected scale.
  function between(s, a, b, w) {
    if (a === b || w === 0) return a; if (w === 1) return b;
    if (!s) return a + (b - a) * w;
    const x = distribution(s, a), y = distribution(s, b);
    return clamp(distribution(s, x + (y - x) * w, true), Math.min(a, b), Math.max(a, b));
  }
  // MODULE: Glissando curve. Set glissando: true on a Type 1 pitch lane.
  // pitch selects the native units ('hz', 'midi', or 'st'). The editor draws in semitones;
  // spline handles store a time fraction and semitone offset from the straight pitch line.
  function glissOn(p) { return p.curve && p.glissando; }
  const lerp = (a, b, t) => a + (b - a) * t;
  // Cubic Bézier with four control values.
  function bezier(a, b, c, d, t) {
    const w = 1 - t;
    return w ** 3 * a + 3 * w * w * t * b + 3 * w * t * t * c + t ** 3 * d;
  }
  // The four control points of a curved pitch segment as [time fraction, semitones]. A segment with only a bend gets
  // the matching handle positions.
  function splineFor(id, a, b) {
    const start = pitchNumber(id, a.v), end = pitchNumber(id, b.v);
    const [lo, hi] = bounds(id).map(v => pitchNumber(id, v)), bend = (end - start) * (a.bend ?? 0) / 3;
    const handles = a.handles ?? [[1 / 3, bend], [2 / 3, bend]];
    return [[0, start], ...handles.map(([x, offset]) => [x, clamp(lerp(start, end, x) + offset, lo, hi)]), [1, end]];
  }
  function splineCoord(spline, axis, t) {
    return bezier(spline[0][axis], spline[1][axis], spline[2][axis], spline[3][axis], t);
  }
  // Finds the curve parameter at which the segment reaches time fraction x, by bisection. Time always increases along
  // the curve.
  function splineTime(spline, x) {
    if (x <= 0 || x >= 1 || (spline[1][0] === 1 / 3 && spline[2][0] === 2 / 3)) return x;
    let lo = 0, hi = 1;
    for (let i = 0; i < 38; i++) {
      const mid = (lo + hi) / 2;
      if (splineCoord(spline, 0, mid) < x) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  // Pitch of a curved segment at fraction w: straight or bent line in semitones, or the spline with handles.
  function glissValue(id, a, b, w, spline) {
    if (w === 0) return a.v;
    if (w === 1) return b.v;
    if (!a.handles) {
      if (a.v === b.v) return a.v;
      const value = pitchValue(id, lerp(pitchNumber(id, a.v), pitchNumber(id, b.v), w + (a.bend ?? 0) * w * (1 - w)));
      return clamp(value, Math.min(a.v, b.v), Math.max(a.v, b.v));
    }
    const s = spline ?? splineFor(id, a, b);
    return clamp(pitchValue(id, splineCoord(s, 1, splineTime(s, w))), ...bounds(id));
  }
  // Cuts a spline at t into two (de Casteljau); needed when a curve is cut by the end of the timeline or by a limit.
  function splitSpline(s, t) {
    const mix = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const ab = mix(s[0], s[1]), bc = mix(s[1], s[2]), cd = mix(s[2], s[3]);
    const abc = mix(ab, bc), bcd = mix(bc, cd), pivot = mix(abc, bcd);
    return [[s[0], ab, abc, pivot], [pivot, bcd, cd, s[3]]];
  }
  // Turns control points back into stored handles: time fraction and offset from the straight line.
  function splineHandles(s) {
    const [x0, y0] = s[0], [x1, y1] = s[3];
    return [s[1], s[2]].map(([x, y]) => {
      const fraction = clamp((x - x0) / (x1 - x0), 0, 1);
      return [fraction, y - lerp(y0, y1, fraction)];
    });
  }
  // The same quadratic restricted to a subinterval, with its endpoints renormalized.
  function partialBend(bend, from, to) {
    return clamp(bend * (to - from) / (1 + bend * (1 - from - to)), -1, 1);
  }
  // The points of a curved lane up to the end of the timeline. A segment that crosses the end is cut there with its
  // shape kept.
  function glissPoints(p) {
    const points = p.points.filter(n => n.t < duration);
    const last = points.at(-1), next = p.points[points.length];
    if ((last?.bend || last?.handles) && next?.t > duration) {
      const w = (duration - last.t) / (next.t - last.t);
      if (last.handles) {
        const spline = splineFor(p.id, last, next);
        points[points.length - 1] = {...last, handles: splineHandles(splitSpline(spline, splineTime(spline, w))[0])};
      } else points[points.length - 1] = {...last, bend: partialBend(last.bend, 0, w)};
    }
    return [...points, {t: duration, v: at(p, duration)}];
  }
  // Samples a curved lane into straight pieces for drawing and for CDP: at grid divisions (step > 0), or adaptively
  // until the error is below 0.01 semitone.
  function sampleGliss(p, points, step = 0) {
    const {id} = p, rows = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], span = b.t - a.t;
      const spline = a.handles ? splineFor(id, a, b) : null;
      const valueAt = t => glissValue(id, a, b, (t - a.t) / span, spline);
      const varied = a.v !== b.v || a.handles;
      if (varied && step) {
        const first = Math.floor(a.t / step) + 1, last = Math.ceil(b.t / step) - 1;
        if (rows.length + last - first > 250000) throw Error('Grid table too large for the editor. Choose a coarser grid or Adaptive sampling.');
        for (let k = first; k <= last; k++) {
          const t = k * step;
          if (t > a.t + 1e-12 && t < b.t - 1e-12) rows.push({t, v: valueAt(t)});
        }
      } else if (varied) {
        function subdivide(left, right, depth) {
          const width = right.t - left.t;
          // Checking off-centre as well catches bends whose errors cross zero near the midpoint.
          const error = u => Math.abs(pitchNumber(id, valueAt(left.t + width * u)) -
            pitchNumber(id, left.v + (right.v - left.v) * u));
          if (depth < 18 && width > 1e-9 && [.25, .5, .75].some(u => error(u) > .01)) {
            const t = left.t + width / 2, mid = {t, v: valueAt(t)};
            subdivide(left, mid, depth + 1); subdivide(mid, right, depth + 1);
          } else rows.push(right);
        }
        subdivide(a, b, 0);
        continue;
      }
      rows.push(b);
    }
    return rows;
  }
  // Breakpoint export: nonlinear segments are sampled at grid divisions or adaptively.
  // The points CDP receives. CDP draws straight lines between breakpoints, so a segment on a curved scale is replaced
  // by several straight ones.
  function enginePoints(p) {
    if (glissOn(p)) return sampleGliss(p, glissPoints(p), $(P + 'sampling').value === 'grid' ? gridSeconds() : 0);
    const points = activePoints(p);
    if (!p.distribution || points.length < 2) return points;
    if ($(P + 'sampling').value === 'grid') {
      const step = gridSeconds(), sampled = [points[0]];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (a.v !== b.v) {
          const first = Math.floor(a.t / step) + 1, last = Math.ceil(b.t / step) - 1;
          if (!Number.isFinite(last) || sampled.length + last - first > 250000) throw Error('Grid table too large for the editor. Choose a coarser grid or Adaptive sampling.');
          for (let k = first; k <= last; k++) {
            const t = k * step;
            if (t - a.t <= 1e-12 || b.t - t <= 1e-12) continue;
            sampled.push({t, v: between(p.distribution, a.v, b.v, (t - a.t) / (b.t - a.t))});
          }
        }
        sampled.push(b);
      }
      return sampled;
    }
    // Adaptive sampling: halve each segment until the straight line is close enough to the scale.
    const dense = [points[0]];
    function add(a, b, depth) {
      const mid = {t: (a.t + b.t) / 2, v: between(p.distribution, a.v, b.v, .5)};
      const tolerance = 1e-8 + 0.0001 * Math.max(Math.abs(mid.v), 1e-8);
      if (depth < 18 && b.t - a.t > 1e-9 && Math.abs(mid.v - (a.v + b.v) / 2) > tolerance) { add(a, mid, depth + 1); add(mid, b, depth + 1); }
      else dense.push(b);
    }
    for (let i = 1; i < points.length; i++) add(points[i - 1], points[i], 0);
    return dense;
  }
  function affineScale(s, from, to, lo, hi) {
    if (!s) return null;
    const f = v => lo + (v - from) / (to - from) * (hi - lo);
    return {...s, lo: f(s.lo), hi: f(s.hi)};
  }
  // Value of a lane at time t: fixed value, stepped value, or interpolation between the two points around t (binary
  // search).
  function at(p, t) {
    if (!p.curve || !p.points.length) return p.value;
    const points = p.points;
    if (stepKind(p)) return steppedValue(p, t);
    let low = 0, high = points.length; while (low < high) { const mid = Math.floor((low + high) / 2); if (points[mid].t <= t) low = mid + 1; else high = mid; }
    const right = low === points.length ? -1 : low;
    if (right === 0) return points[0].v;
    if (right === -1) return points[points.length - 1].v;
    const a = points[right - 1], b = points[right], w = (t - a.t) / (b.t - a.t);
    return glissOn(p) ? glissValue(p.id, a, b, w) : between(p.distribution, a.v, b.v, w);
  }
  function activePoints(p) {
    const pts = p.points.filter(n => n.t < duration);
    return [...pts, {t: duration, v: at(p, duration)}];
  }
  // Time display in seconds or quarter-note beats. Times are always stored in seconds.
  const factor = () => unit === 's' ? 1 : bpm / 60;
  const timeText = t => fmt(t * factor(), 3) + (unit === 's' ? ' s' : ' beats');
  // host.timeGrid: an extra grid choice from a module (ENVSPEAK syllables) with its own snap times and lines.
  const TG = host.timeGrid, tgOn = () => TG && $(P + 'grid').value === TG.value;
  const gridSeconds = () => (tgOn() ? (unit === 's' ? .5 : 1) : Number($(P + 'grid').value)) / factor();
  function snapTime(t, id) {
    if (tgOn()) return clamp($(P + 'snap').checked ? TG.snap(t, id) : t, 0, duration);
    return clamp($(P + 'snap').checked ? Math.round(t / gridSeconds()) * gridSeconds() : t, 0, duration);
  }
  function setGrid() {
    const options = unit === 's' ? [[.01, '10 ms'], [.05, '50 ms'], [.1, '100 ms'], [.25, '250 ms'], [.5, '0.5 s'], [1, '1 s'], [5, '5 s']] : [[1 / 8, '⅛ beat'], [1 / 6, '⅙ beat'], [.25, '¼ beat'], [1 / 3, '⅓ beat'], [.5, '½ beat'], [1, '1 beat'], [4, '4 beats']];
    $(P + 'grid').replaceChildren(...(TG ? [new Option(TG.label, TG.value)] : []), ...options.map(([v, s]) => new Option(s, v)));
    $(P + 'grid').value = TG ? TG.value : unit === 's' ? .5 : 1;
  }
  // Sets the value at a time: changes the fixed value, an existing point at that time, or adds a point. A first point
  // after 0 also creates one at 0.
  function setPoint(id, t, v) {
    const p = params[id]; v = clamp(v, ...bounds(id)); if (p.def.integer) v = Math.round(v);
    if (!p.curve) { p.value = v; selected = null; return null; }
    if (!p.points.length && t > 0) p.points.push({t: 0, v: p.value});
    let node = p.points.find(n => Math.abs(n.t - t) < 1e-8);
    if (!node) { node = {t, v}; p.points.push(node); p.points.sort((a, b) => a.t - b.t); }
    node.v = v; selected = {id, node}; return node;
  }
  // Vertical position (0–1) of a value in the visible range, and back. Hz and ratio lanes use a logarithmic axis in
  // the pitch editors.
  function yScale(id, v) {
    const p = params[id], [lo, hi] = axisRange(id);
    if (p.curve && (rollOn(id) || glissOn(p)) && hertzPitch(id)) return Math.log(v / lo) / Math.log(hi / lo);
    const s = glissOn(p) ? null : p.distribution, a = distribution(s, lo), b = distribution(s, hi);
    return (distribution(s, v) - a) / (b - a);
  }
  function yValue(id, y) {
    const [lo, hi] = axisRange(id);
    if (params[id].curve && (rollOn(id) || glissOn(params[id])) && hertzPitch(id)) return lo * (hi / lo) ** y;
    return between(glissOn(params[id]) ? null : params[id].distribution, lo, hi, y);
  }
  const pad = 10;
  function laneY(id, v, h) { return h - pad - yScale(id, v) * (h - 2 * pad); }
  // Time grid. The step is widened until lines are at least 7 pixels apart; ruler = true also writes the times.
  function grid(c, w, h, ruler) {
    if (!ruler && tgOn()) { const b = TG.lines(); if (b) { for (const t of b) line(c, t / duration * w, 0, t / duration * w, h, '#c4cbbb'); return; } }
    let step = gridSeconds(); step *= Math.max(1, Math.ceil(duration / (step * Math.max(1, w / 7))));
    const labelEvery = Math.max(1, Math.ceil(62 / (w * step / duration))); c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50605c';
    for (let n = 0; n * step <= duration + 1e-10; n++) {
      const t = n * step, x = t / duration * w; line(c, x, ruler ? h - 7 : 0, x, h, '#d1d6cb');
      if (ruler && n % labelEvery === 0 && x < w - 32) c.fillText(fmt(t * factor(), 3), x + 2, h - 10);
    }
    if (ruler) { c.textAlign = 'right'; c.fillText(fmt(duration * factor()), w - 1, h - 10); c.textAlign = 'left'; }
  }
  // Draws the ruler and every visible lane: background, source waveform when the lane runs on the source clock, grid,
  // the other lanes of the group in pale, the active lane, module overlays and the cursor.
  function paint() {
    const r = surface(P + 'ruler'); if (r) { grid(r.ctx, r.w, r.h, true); line(r.ctx, cursor / duration * r.w, 0, cursor / duration * r.w, r.h, '#af4f2f'); }
    for (const [id, p] of Object.entries(params)) {
      const box = surface(id); if (!box) continue; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      if (timeline.sourceClock && ctx.source?.low) { c.save(); c.globalAlpha = .55; waveform({ctx: c, w, h}, ctx.source); c.restore(); }
      grid(c, w, h, false);
      for (const q of [0, .5, 1]) line(c, 0, pad + q * (h - 2 * pad), w, pad + q * (h - 2 * pad), '#d6dbcf');
      const group = layouts[$(P + 'layout').value].find(g => g.includes(id));
      const roll = p.curve && rollOn(id);
      if (roll || glissOn(p)) paintRollGrid(c, w, h, id);
      for (const other of group) if (other !== id && laneActive(other)) paintTrace(c, w, h, other, false);
      if (roll) paintRollNotes(c, w, h, p); else paintTrace(c, w, h, id, true);
      if (laneActive(id)) host.laneOverlay?.(c, w, h, id, {value: t => at(p, t), y: v => laneY(id, v, h), color: p.color, duration, integer: !!p.def.integer});
      line(c, cursor / duration * w, 0, cursor / duration * w, h, '#b96341');
      if (roll || glissOn(p)) continue;
      c.fillStyle = '#50625b'; c.font = '10px ui-monospace,monospace'; c.fillText(fmt(axisRange(id)[1], 4) + ' ' + p.unit, 6, 10); c.fillText(fmt(yValue(id, .5), 4) + ' ' + p.unit, 6, h / 2 - 3); c.fillText(fmt(axisRange(id)[0], 4) + ' ' + p.unit, 6, h - 2);
    }
  }
  // Pointer position as fractions of the lane, 0 at the left and bottom.
  function position(e) { const rect = e.currentTarget.getBoundingClientRect(); return {x: clamp((e.clientX - rect.left) / rect.width, 0, 1), y: clamp(1 - (e.clientY - rect.top - pad) / (rect.height - 2 * pad), 0, 1)}; }
  // Shared pointer handling: onStart at the press, onMove while the pointer is held.
  function interactive(canvas, onStart, onMove) {
    canvas.onpointerdown = e => { if (e.button !== 0 || (!ctx.source && !ctx.generator) || fitPending()) return; drag = null; canvas.setPointerCapture(e.pointerId); onStart(e); };
    canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) onMove(e); };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { drag = null; };
  }
  // The visible range: the user's choice, limited to what CDP accepts.
  function axisRange(id) {
    const [lo, hi] = bounds(id);
    const pref = params[id].axis;
    if (!pref) return [lo, hi];
    const a = Math.max(lo, pref[0]), b = Math.min(hi, pref[1]);
    return a < b ? [a, b] : [lo, hi];
  }
  // Writes the visible and the legal range next to each lane.
  function refreshAxes() {
    for (const id of Object.keys(params)) {
      const [lo, hi] = bounds(id), [a, b] = axisRange(id);
      $(id + 'lo').value = a; $(id + 'hi').value = b;
      $(id + 'allowed').textContent = 'CDP range ' + Number(lo.toPrecision(7)) + ' – ' + Number(hi.toPrecision(7)) + ' ' + params[id].unit;
      $(id + 'rangeError').textContent = '';
    }
  }
  // MODULE: Monophonic roll. A roll point starts a pitch that lasts until the next point.
  // Pointer editing in the roll. A drag draws a held note; existing notes are moved by their markers. Lanes with
  // rollTransitions test their handles first, in this order: Option-click, slide handles, note head, note end.
  function editRoll(e, start, PITCH) {
    const p = params[PITCH], canvas = $(PITCH), {x, y} = position(e), t = snapTime(x * duration);
    if (start && p.def.rollTransitions) {
      const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w, py = e.clientY - canvas.getBoundingClientRect().top;
      // Option/Alt-click on a change of note: a step becomes a linear transition, a transition becomes a step again.
      if (e.altKey) {
        const k = changeAt(p, w, h, px, py);
        if (k) {
          const {a, b} = k, gap = rollGap();
          if (slideShape(a) === 'step') Object.assign(a, {slideShape: 'linear', slide: clamp(Math.min(.05, (b.t - a.t) / 3), 4 * gap, Math.max(4 * gap, b.t - a.t - gap)), slideBend: 0});
          else { a.slideShape = 'step'; delete a.slide; delete a.slideBend; }
          selected = {id: PITCH, node: a}; cursor = b.t; changed();
        }
        return;
      }
      const handle = nearest(transitionHandles(p, w, h), k => Math.hypot(k.x - px, k.y - py), 7);
      if (handle) { selected = {id: PITCH, node: handle.a}; drag = {kind: handle.kind, node: handle.a, next: handle.b}; sync(); return; }
    }
    if (drag?.kind === 'slideEnd') {   // the square start of a transition: its length
      const {node, next} = drag, gap = rollGap();
      node.slide = clamp(next.t - x * duration, 4 * gap, Math.max(4 * gap, next.t - node.t - gap));
      cursor = next.t - slideLength(node, next); changed(); return;
    }
    if (drag?.kind === 'slideBend') {   // the round middle: its curvature (straight = linear)
      const {node, next} = drag, s0 = pitchNumber(PITCH, node.v), s1 = pitchNumber(PITCH, next.v);
      const bend = clamp(4 * (pitchNumber(PITCH, yValue(PITCH, y)) - s0) / (s1 - s0) - 2, -1, 1);
      node.slideShape = 'linear'; node.slideBend = Math.abs(bend) < .06 ? 0 : bend; changed(); return;
    }
    if (start && p.def.rollTransitions) {
      // Roll v5: the head of a note (its start marker) drags the note in time and pitch; the end of a note that
      // changes by a step drags the boundary with the next note (the next note keeps its pitch).
      const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w, py = e.clientY - canvas.getBoundingClientRect().top;
      const notes = transitionNotes(p), near = (n, tx) => Math.abs(tx / duration * w - px) <= 6 && Math.abs(laneY(PITCH, n.v, h) - py) <= 8;
      const head = notes.find(n => p.points.includes(n) && near(n, n.t));
      if (head) { selected = {id: PITCH, node: head}; drag = {kind: 'head', node: head}; cursor = head.t; sync(); return; }
      const i = notes.findIndex((n, k) => notes[k + 1] && notes[k + 1].v !== n.v && slideShape(n) === 'step' && near(n, notes[k + 1].t));
      if (i >= 0) { selected = {id: PITCH, node: notes[i]}; drag = {kind: 'end', node: notes[i + 1]}; cursor = notes[i + 1].t; sync(); return; }
    }
    if (drag?.kind === 'head' || drag?.kind === 'end') {
      const node = drag.node, i = p.points.indexOf(node), gap = 2 * rollGap();
      if (i > 0) { const left = p.points[i - 1].t + gap, right = (p.points[i + 1]?.t ?? duration) - gap; if (t >= left && t <= right) node.t = t; }
      if (drag.kind === 'head') node.v = clamp(snapPitch(PITCH, yValue(PITCH, y)), ...bounds(PITCH));
      cursor = node.t; changed(); return;
    }
    // Press on a note's start marker moves its start; anywhere else begins a new note at that pitch.
    if (start) {
      const hit = p.points.find(n => Math.abs(n.t / duration - x) * canvas.clientWidth <= 5 && Math.abs(yScale(PITCH, n.v) - y) * (canvas.clientHeight - 2 * pad) <= 7);
      if (hit) { selected = {id: PITCH, node: hit}; drag = {kind: 'edge', node: hit}; cursor = hit.t; sync(); return; }
      const v = clamp(snapPitch(PITCH, yValue(PITCH, y)), ...bounds(PITCH));
      drag = {kind: 'draw', start: t, v, base: p.points.slice()};
    }
    if (!drag) return;
    if (drag.kind === 'edge') {
      const i = p.points.indexOf(drag.node);
      if (i > 0) { const left = p.points[i - 1].t, right = p.points[i + 1]?.t ?? Infinity; if (t > left && t < right) drag.node.t = t; }
      cursor = drag.node.t;
    // Drawing a note replaces the notes under it. The pitch that was sounding at its end continues after it.
    } else {
      const a = Math.min(t, drag.start), b = Math.max(t, drag.start), base = drag.base;
      const prior = b > a ? at({...p, points: base}, b) : null;
      p.points = base.filter(n => n.t < a || n.t > b);
      const node = setPoint(PITCH, a, drag.v);
      if (b > a && b < duration && prior !== drag.v) { p.points.push({t: b, v: prior}); p.points.sort((l, r) => l.t - r.t); }
      // A drawn note is always a flat note: it and the note restored after it change by a Step, and the note before it
      // (which now leads into a different note) goes back to a Step. Transitions are edited only with their own controls.
      if (p.def.rollTransitions) {
        const i = p.points.indexOf(node);
        for (const n of [p.points[i - 1], node, p.points.find(n => n.t === b)]) if (n) { n.slideShape = 'step'; delete n.slide; }
      }
      selected = {id: PITCH, node}; cursor = a;
    }
    changed();
  }
  // Keyboard background: dark rows for black keys, a labelled line at every C (or at every octave for intervals).
  function paintRollGrid(c, w, h, PITCH) {
    const [lo, hi] = axisRange(PITCH).map(value => pitchNumber(PITCH, value)), midi = ['hz', 'midi'].includes(params[PITCH].def.pitch);
    c.save();
    for (let n = Math.ceil(lo); n <= hi; n++) {
      const y = laneY(PITCH, pitchValue(PITCH, n), h), top = laneY(PITCH, pitchValue(PITCH, n + .5), h), bottom = laneY(PITCH, pitchValue(PITCH, n - .5), h);
      if ([1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12)) { c.fillStyle = 'rgba(38,55,68,.07)'; c.fillRect(0, top, w, bottom - top); }
      if (n % 12 === 0) { line(c, 0, y, w, y, '#acbdb7'); c.fillStyle = '#3c514b'; c.font = '10px ui-monospace,monospace'; c.fillText(midi ? 'C' + (n / 12 - 1) : (n > 0 ? '+' : '') + n + ' st', 4, y - 2); }
    }
    c.restore();
  }
  // Draws the held notes as bars with a start marker.
  function paintRollNotes(c, w, h, p) {
    const points = p.points.length ? p.points : [{t: 0, v: p.value}];
    if (p.def.rollTransitions) { paintTransitionNotes(c, w, h, p, transitionNotes(p)); return; }
    c.fillStyle = p.color;
    for (let i = 0; i < points.length; i++) {
      const n = points[i]; if (n.t >= duration) break;
      const end = Math.min(duration, points[i + 1]?.t ?? duration), x = n.t / duration * w, y = laneY(p.id, n.v, h);
      const height = clamp(Math.abs(laneY(p.id, pitchValue(p.id, pitchNumber(p.id, n.v) + .8), h) - y), 3, 16);
      c.fillRect(x, y - height / 2, Math.max(1, (end - n.t) / duration * w - 1), height);
      c.fillStyle = selected?.node === n ? '#a34728' : '#193d55'; c.fillRect(x, y - height / 2 - 2, 3, height + 4); c.fillStyle = p.color;
    }
  }
  // Transition roll: a bar per note up to its transition and the transition as a line. A step has no handle. A
  // transition has a square handle at its start (its length) and a round one at its middle (its curvature).
  function transitionHandles(p, w, h) {
    const notes = transitionNotes(p), out = [];
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1]; if (b.v === a.v || slideShape(a) === 'step') continue;
      const t0 = b.t - slideLength(a, b);
      out.push({kind: 'slideEnd', a, b, x: t0 / duration * w, y: laneY(p.id, a.v, h)},
        {kind: 'slideBend', a, b, x: (t0 + b.t) / 2 / duration * w, y: laneY(p.id, slideValue(p.id, a, b, t0, .5), h)});
    }
    return out;
  }
  // The change of note under an Option-click: within 8 px of its span in time and of its two pitches.
  function changeAt(p, w, h, px, py) {
    const notes = transitionNotes(p); let best = null, d = Infinity;
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1]; if (b.v === a.v) continue;
      const x0 = (b.t - slideLength(a, b)) / duration * w, x1 = b.t / duration * w, ya = laneY(p.id, a.v, h), yb = laneY(p.id, b.v, h);
      if (px < x0 - 8 || px > x1 + 8 || py < Math.min(ya, yb) - 8 || py > Math.max(ya, yb) + 8) continue;
      const dist = Math.abs(px - (x0 + x1) / 2); if (dist < d) { d = dist; best = {a, b}; }
    }
    return best;
  }
  // Draws the notes with their transitions, then the handles on top.
  function paintTransitionNotes(c, w, h, p, notes) {
    c.save();
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i], next = notes[i + 1], y = laneY(p.id, n.v, h), x = n.t / duration * w;
      const end = next ? (next.v === n.v ? next.t : next.t - slideLength(n, next)) : duration;
      const height = clamp(Math.abs(laneY(p.id, pitchValue(p.id, pitchNumber(p.id, n.v) + .8), h) - y), 3, 16);
      c.fillStyle = p.color; c.fillRect(x, y - height / 2, Math.max(1, (end - n.t) / duration * w - 1), height);
      c.fillStyle = selected?.node === n ? '#a34728' : '#193d55'; c.fillRect(x, y - height / 2 - 2, 3, height + 4);
      if (next && next.v !== n.v && slideShape(n) === 'step') { c.fillStyle = '#193d55'; c.fillRect(end / duration * w - 4, y - height / 2 - 2, 3, height + 4); }   // end marker (v5)
      if (next && next.v !== n.v) {
        const t0 = next.t - slideLength(n, next), path = [{t: t0, v: n.v}, ...slideRows(p.id, n, next, t0)];
        c.strokeStyle = p.color; c.lineWidth = 2.4; c.beginPath();
        path.forEach((r, k) => { const px = r.t / duration * w, py = laneY(p.id, r.v, h); if (k) c.lineTo(px, py); else c.moveTo(px, py); });
        c.stroke();
      }
    }
    c.fillStyle = '#fffef7'; c.strokeStyle = '#ad4b2e'; c.lineWidth = 2;
    for (const k of transitionHandles(p, w, h)) {
      c.beginPath();
      if (k.kind === 'slideEnd') c.rect(k.x - 4, k.y - 4, 8, 8); else c.arc(k.x, k.y, 5, 0, Math.PI * 2);
      c.fill(); c.stroke();
    }
    c.restore();
  }
  // Roll style 'frame-step' (ITERLINE pages): each change is a two-point step a quarter frame either side of
  // the frame boundary. The default style spreads the change over equal cubic pieces inside one frame.
  const FRAME_STEP = def.rollStyle === 'frame-step';
  // Writes the roll as breakpoints that change between two sample frames, so that a program reading the table once
  // per frame sees a clean step.
  function frameStepRows(p, rate) {
    const rows = [{t: 0, v: p.points[0].v}], frames = new Map();
    for (const n of p.points) if (n.t < duration) frames.set(Math.ceil(n.t * rate - 4 * Number.EPSILON * Math.max(1, n.t * rate)), n.v);
    for (const [frm, v] of frames) {
      const prev = rows[rows.length - 1].v; if (v === prev) continue;
      if (frm === 0) { rows[0].v = v; continue; }
      if (frm / rate >= duration) break;
      rows.push({t: (frm - .75) / rate, v: prev}, {t: (frm - .25) / rate, v});
    }
    rows.push({t: duration, v: rows[rows.length - 1].v}); return rows;
  }
  // Roll to breakpoints for CDP: each change of note falls between two sample frames, so that no frame gets a value
  // in between. Times are multiples of a power of two, which text numbers represent exactly.
  function rollRows(p) {
    if (def.rollLookupRate) return frameStepRows(p, def.rollLookupRate(ctx));
    if (FRAME_STEP) return frameStepRows(p, ctx.source.rate);
    const rate = ctx.source?.rate ?? def.rollRate?.(ctx), ticks = 2 ** Math.ceil(Math.log2(rate * 32));
    const frames = new Map();
    for (const n of p.points) {
      if (n.t >= duration) break;
      const atFrame = n.t * rate, frm = Math.ceil(atFrame - 4 * Number.EPSILON * Math.max(1, atFrame));
      if (frm / rate < duration) frames.set(frm, n.v);
    }
    let previous = frames.get(0) ?? p.value;
    const rows = [{t: 0, v: previous}];
    for (const [frm, v] of frames) {
      if (!frm || v === previous) continue;
      // Equal-width cubic pieces make a smooth step with flat first and second
      // derivatives at both ends. Put the whole transition between sample frames.
      const tk = Math.floor((frm - .5) * ticks / rate), delta = (v - previous) / 6;
      const values = [previous, previous, previous + delta, v - delta, v, v];
      values.forEach((value, i) => rows.push({t: (tk + i - 2) / ticks, v: value}));
      previous = v;
    }
    if (rows.length > 1) rows.push({t: duration, v: previous});
    return rows;
  }
  // MODULE: Roll transitions (param.rollTransitions). Each note holds its pitch from its start; before the next note
  // a transition of slide seconds leads to the next pitch, reached at the next note's start. Shapes: 'step' (the shortest
  // possible change, two sample frames), 'linear', 'curved' (the S-shaped Bezier of the Curved mode, handles at half
  // the length). Rows lie at least two sample frames apart: CDP rounds breakpoint times to frames, and SPEED refuses two
  // timepoints on the same frame (timevents() in modify/strans.c).
  const rollGap = () => 2 / (ctx.source?.rate ?? def.rollRate?.(ctx) ?? 48000);
  const SLIDE_SHAPES = ['step', 'linear', 'curved'];
  const slideShape = n => SLIDE_SHAPES.includes(n.slideShape) ? n.slideShape : 'step';
  // Length of a transition: two sample frames for a step, otherwise the chosen length limited to the room between the
  // notes.
  function slideLength(a, b) {
    const gap = rollGap(), room = b.t - a.t - gap;
    return slideShape(a) === 'step' ? gap : clamp(a.slide ?? .02, gap, Math.max(gap, room));
  }
  const sCurve = (id, a, b) => { const d = (pitchNumber(id, b.v) - pitchNumber(id, a.v)) / 2; return [[.5, -d], [.5, d]]; };
  // A linear transition may be bent (slideBend −1 to 1, the quadratic bend of the Curved mode, in semitones).
  const slideBent = a => slideShape(a) === 'curved' || (slideShape(a) === 'linear' && !!a.slideBend);
  function slideValue(id, a, b, t0, w) {
    const from = {t: t0, v: a.v, ...(slideShape(a) === 'curved' ? {handles: sCurve(id, a, b)} : {bend: a.slideBend ?? 0})};
    return slideBent(a) ? glissValue(id, from, {t: b.t, v: b.v}, w) : a.v + (b.v - a.v) * w;
  }
  function slideRows(id, a, b, t0) {   // the rows after (t0, a.v) up to (b.t, b.v)
    const to = {t: b.t, v: b.v}; if (!slideBent(a)) return [to];
    const span = b.t - t0, k = clamp(Math.ceil(span / .004), 4, 24), rows = [];
    for (let i = 1; i < k; i++) { const w = i / k; rows.push({t: t0 + span * w, v: slideValue(id, a, b, t0, w)}); }
    return [...rows, to];
  }
  // The notes inside the timeline, or one note at the fixed value when there is none.
  function transitionNotes(p) {
    const notes = p.points.filter(n => n.t < duration);
    return notes.length ? notes : [{t: 0, v: p.value}];
  }
  // Breakpoints of a roll with transitions. push() drops points that would share a sample frame with the previous
  // one.
  function transitionRows(p) {
    const gap = rollGap(), notes = transitionNotes(p), rows = [{t: 0, v: notes[0].v}];
    const push = n => { if (n.t - rows.at(-1).t >= gap - 1e-12) rows.push(n); };
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1];
      if (b.v === a.v) continue;
      const t0 = b.t - slideLength(a, b);
      push({t: t0, v: a.v});
      for (const n of slideRows(p.id, a, b, Math.max(t0, rows.at(-1).t))) push(n);
    }
    if (duration - rows.at(-1).t >= gap) rows.push({t: duration, v: rows.at(-1).v});
    return rows;
  }
  // Roll → Linear or Curved: the notes become breakpoints (flat holds, then the transition). Curved transitions keep
  // their handles in the Curved mode and are sampled in the Linear mode.
  function pointsFromNotes(p, curved) {
    const notes = transitionNotes(p), out = [{t: notes[0].t, v: notes[0].v}];
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1];
      if (b.v === a.v) continue;
      const t0 = Math.max(b.t - slideLength(a, b), out.at(-1).t), last = out.at(-1);
      const start = t0 > last.t + 1e-9 ? (out.push({t: t0, v: a.v}), out.at(-1)) : last;
      if (curved && slideShape(a) === 'curved') { start.handles = sCurve(p.id, a, b); out.push({t: b.t, v: b.v}); }
      else if (curved && slideBent(a)) { start.bend = a.slideBend; out.push({t: b.t, v: b.v}); }
      else out.push(...slideRows(p.id, a, b, t0).filter(n => n.t > out.at(-1).t + 1e-9));
    }
    return out;
  }
  // Linear or Curved → roll: a run of equal values is one note; a sloping segment out of a note is its transition.
  function notesFromPoints(points) {
    const notes = [], gap = rollGap();
    for (let i = 0; i < points.length; i++) {
      const n = points[i], last = notes.at(-1), prev = points[i - 1];
      if (last && n.v === last.v) continue;
      if (last) {
        const len = n.t - prev.t;
        if (prev.v === last.v && len > 1.5 * gap) { last.slideShape = prev.handles ? 'curved' : 'linear'; last.slide = len; if (prev.bend) last.slideBend = prev.bend; }
        else last.slideShape = 'step';
      }
      notes.push({t: n.t, v: n.v});
    }
    return notes.length ? notes : [{t: 0, v: points[0]?.v ?? 0}];
  }
  // MODULE: lane groups and overlays.
  const tracks = {}, editFocus = {};
  // Builds the graphs for the chosen layout. Lanes hidden by the mode are left out; each group remembers which of its
  // lanes was being edited.
  function regroup() {
    const root = $(P + 'mainlanes'), sections = [];
    for (const g of layouts[$(P + 'layout').value]) {
      const section = el('div', {class: 'graph'}), tabs = el('div', {class: 'tabs'});
      const label = groupNames[$(P + 'layout').value]?.[g.join()];
      if (label) section.append(el('h3', {text: label}));
      section.append(tabs);
      const visible = g.filter(laneActive); section.hidden = !visible.length; const remembered = editFocus[g.join()]; const act = visible.includes(remembered) ? remembered : visible[0];
      for (const id of g) {
        const btn = el('button', {text: params[id].title});
        btn.style.setProperty('--trace', params[id].color);
        btn.setAttribute('aria-pressed', String(id === act));
        btn.onclick = () => { editFocus[g.join()] = id; selected = null; regroup(); sync(); };
        btn.hidden = !laneActive(id); tabs.append(btn); section.append(tracks[id]); tracks[id].hidden = id !== act;
      }
      section.append(grip());
      sections.push(section);
    }
    root.replaceChildren(...sections); redraw();
  }
  // Draws one lane as a line with its points. The active lane also shows the selected point and the handles of the
  // selected segment.
  function paintTrace(c, w, h, id, isActive) {
    const p = params[id]; c.save(); c.globalAlpha = isActive ? 1 : .55; c.lineWidth = isActive ? 2.4 : 1.6;
    c.strokeStyle = p.color; c.beginPath();
    const trace = p.curve && p.points.length ?
      (stepKind(p) ? stepTrace(p) : glissOn(p) ? sampleGliss(p, glissPoints(p)) : activePoints(p)) :
      [{t: 0, v: p.value}, {t: duration, v: p.value}];
    trace.forEach((n, i) => { const x = n.t / duration * w, y = laneY(id, n.v, h); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
    c.stroke(); c.fillStyle = p.color;
    if (p.curve) for (const n of p.points) {
      if (n.t > duration) break;
      c.beginPath(); c.arc(pointX(n.t, w), laneY(id, n.v, h), isActive ? 4 : 2, 0, Math.PI * 2); c.fill();
      if (isActive && selected?.node === n) { c.strokeStyle = '#172d31'; c.stroke(); }
    }
    const segment = isActive ? currentSegment(p) : null;
    if (segment) {
      const [a, b] = segment;
      handlePositions(id, segment, w, h).forEach(([x, y], i) => {
        const endpoint = i ? b : a;
        line(c, pointX(endpoint.t, w), laneY(id, endpoint.v, h), x, y, '#8b6655');
        c.fillStyle = '#fffef7'; c.strokeStyle = '#ad4b2e'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.stroke();
      });
    }
    c.restore();
  }
  const pointX = (time, width) => clamp(time / duration * width, 3, width - 3);
  function handlePositions(id, [a, b], width, height) {
    return splineFor(id, a, b).slice(1, 3).map(([u, v]) => [pointX(lerp(a.t, b.t, u), width), laneY(id, pitchValue(id, v), height)]);
  }
  // The selected curved segment as [start, end], or null.
  function currentSegment(p) {
    if (!glissOn(p) || selectedSegment?.id !== p.id) return null;
    const index = p.points.indexOf(selectedSegment.node), node = p.points[index], next = p.points[index + 1];
    return node && node.t < duration && next ? [node, next] : null;
  }
  // The item closest to the pointer within a radius.
  function nearest(items, distance, radius) {
    let match = null;
    for (const item of items) {
      const d = distance(item);
      if (d < radius) { radius = d; match = item; }
    }
    return match;
  }
  // MODULE: curve files (cdp.breakpoint-curve v1).
  const bendsOf = points => points.map(n => n.bend ?? 0);
  const handlesOf = points => points.some(n => n.handles) ? {handles: points.map(n => n.handles?.map(handle => handle.slice()) ?? null)} : {};
  // Checks on curve data from a file or preset.
  function validBends(bends, points) {
    return bends === undefined || (Array.isArray(bends) && bends.length === points.length &&
      bends.every(v => Number.isFinite(v) && v >= -1 && v <= 1));
  }
  function validHandles(handles, points) {
    return handles === undefined || (Array.isArray(handles) && handles.length === points.length && handles.every(pair =>
      pair === null || (Array.isArray(pair) && pair.length === 2 && pair.every(point =>
        Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) &&
        pair[0][0] >= 0 && pair[0][0] <= pair[1][0] && pair[1][0] <= 1)));
  }
  // One lane as a curve file: points with times in seconds, the value range and, for pitch lanes, the kind of
  // interpolation.
  function curveDocument(id) {
    const p = params[id], glide = glissOn(p), points = glide ? glissPoints(p) : activePoints({...p, curve: true});
    if (!p.points.length) points.unshift({t: 0, v: p.value});
    let [lo, hi] = axisRange(id); for (const n of points) { lo = Math.min(lo, n.v); hi = Math.max(hi, n.v); }
    const interpolation = glide ? {interpolation: 'glissando', pitch: p.def.pitch, bends: bendsOf(points), ...handlesOf(points)} : rollOn(id) ? {interpolation: 'hold'} : {};
    return {format: 'cdp.breakpoint-curve', version: 1, parameter: id, ...interpolation, distribution: glide ? null : p.distribution ?? null, durationSeconds: duration, range: [lo, hi], points: points.map(n => [n.t, n.v])};
  }
  // A curve file must start at 0, end at its stated duration, have increasing times and stay inside its range.
  function validCurve(s) {
    const finite = Number.isFinite;
    if (!validDistribution(s?.distribution) || s?.format !== 'cdp.breakpoint-curve' || s.version !== 1 || !finite(s.durationSeconds) || s.durationSeconds <= 0 ||
      !Array.isArray(s.range) || s.range.length !== 2 || !s.range.every(finite) || s.range[1] <= s.range[0] ||
      !Array.isArray(s.points) || s.points.length < 2 || !validBends(s.bends, s.points) || !validHandles(s.handles, s.points)) return false;
    let prev = -1; for (const pair of s.points) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(finite) || pair[0] <= prev || pair[1] < s.range[0] || pair[1] > s.range[1]) return false;
      prev = pair[0];
    }
    return s.points[0][0] === 0 && prev === s.durationSeconds;
  }
  // Times at which a curved segment crosses given pitches. The segment is first split at its turning points, so that
  // each part rises or falls only.
  function pitchCrossings(spline, targets) {
    const d0 = spline[1][1] - spline[0][1], d1 = spline[2][1] - spline[1][1], d2 = spline[3][1] - spline[2][1];
    const a = d0 - 2 * d1 + d2, b = 2 * (d1 - d0), discriminant = b * b - 4 * a * d0;
    const roots = Math.abs(a) < 1e-12 ? [-d0 / b] :
      discriminant > 0 ? [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)] : [];
    const stops = [0, ...roots.filter(t => t > 0 && t < 1).sort((a, b) => a - b), 1], crossings = [];
    for (let i = 1; i < stops.length; i++) {
      const from = stops[i - 1], to = stops[i], first = splineCoord(spline, 1, from), last = splineCoord(spline, 1, to);
      for (const target of targets) {
        if (!(target > Math.min(first, last) && target < Math.max(first, last))) continue;
        let lo = from, hi = to;
        for (let j = 0; j < 38; j++) {
          const mid = (lo + hi) / 2;
          if ((splineCoord(spline, 1, mid) < target) === (first < last)) lo = mid; else hi = mid;
        }
        crossings.push((lo + hi) / 2);
      }
    }
    return crossings.sort((a, b) => a - b);
  }
  // Cuts a curved segment at the limits of the target range; the parts outside become flat.
  function clipSpline(id, a, b, lo, hi) {
    const s = splineFor(id, a, b), bottom = pitchNumber(id, lo), top = pitchNumber(id, hi);
    const cuts = pitchCrossings(s, [bottom, top]), edges = [0, ...cuts, 1];
    if (!cuts.length && splineCoord(s, 1, .5) >= bottom && splineCoord(s, 1, .5) <= top) return [a];
    return edges.slice(0, -1).map((from, i) => {
      const to = edges[i + 1], first = splitSpline(s, to)[0];
      const piece = from ? splitSpline(first, from / to)[1] : first;
      const t = lerp(a.t, b.t, piece[0][0]), start = from ? pitchValue(id, piece[0][1]) : a.v;
      const midpoint = splineCoord(piece, 1, .5), v = clamp(start, lo, hi);
      return midpoint >= bottom && midpoint <= top ? {t, v, handles: splineHandles(piece)} : {t, v};
    });
  }
  // Fits an imported pitch curve to this lane: times and values are either scaled or kept and cut, with the curvature
  // preserved.
  function remapGlissCurve(s, id, xMode, yMode) {
    const [lo, hi] = axisRange(id), [from, to] = s.range.map(v => pitchNumber(id, v));
    const bottom = pitchNumber(id, lo), top = pitchNumber(id, hi);
    const points = s.points.map(([t, v], i) => ({
      t: xMode === 'scale' ? t / s.durationSeconds * duration : t,
      v: yMode === 'scale' ? clamp(pitchValue(id, bottom + (pitchNumber(id, v) - from) / (to - from) * (top - bottom)), lo, hi) : v,
      bend: s.bends?.[i] ?? 0,
      handles: s.handles?.[i]?.map(([x, offset]) => [x, yMode === 'scale' ? offset * (top - bottom) / (to - from) : offset])
    }));
    const within = glissPoints({id, points, curve: true, glissando: true});
    if (yMode === 'scale') return within;
    const clipped = [];
    for (let i = 1; i < within.length; i++) {
      const a = within[i - 1], b = within[i], bend = a.bend ?? 0;
      if (a.handles) {
        for (const point of clipSpline(id, a, b, lo, hi)) if (!clipped.length || point.t > clipped.at(-1).t) clipped.push(point);
        continue;
      }
      const cuts = (a.v < b.v ? [lo, hi] : [hi, lo]).filter(v => v > Math.min(a.v, b.v) && v < Math.max(a.v, b.v));
      const start = pitchNumber(id, a.v), span = pitchNumber(id, b.v) - start;
      // Invert w + bend*w*(1-w) to insert exact intersections with the clipping limits.
      const edges = [0, ...cuts.map(v => {
        const u = (pitchNumber(id, v) - start) / span;
        return 2 * u / (1 + bend + Math.sqrt((1 + bend) ** 2 - 4 * bend * u));
      }), 1];
      const values = [clamp(a.v, lo, hi), ...cuts, clamp(b.v, lo, hi)];
      for (let j = 0; j < edges.length - 1; j++) {
        const w = edges[j], t = a.t + (b.t - a.t) * w;
        const c = values[j] === values[j + 1] ? 0 : partialBend(bend, w, edges[j + 1]);
        if (!clipped.length || t > clipped.at(-1).t) clipped.push({t, v: values[j], bend: c});
      }
    }
    return [...clipped, {t: duration, v: clamp(within.at(-1).v, lo, hi)}];
  }
  // The same for an ordinary curve. When values are cut at a limit, a point is added exactly where the line crosses
  // it.
  function remapCurve(s, id, xMode, yMode) {
    const [lo, hi] = axisRange(id), [from, to] = s.range;
    const points = s.points.map(([t, v]) => ({t: xMode === 'scale' ? t / s.durationSeconds * duration : t, v: yMode === 'scale' ? lo + (v - from) / (to - from) * (hi - lo) : v}));
    const dist = yMode === 'scale' ? affineScale(s.distribution, from, to, lo, hi) : s.distribution;
    const hold = isPitch(id) && s.interpolation === 'hold';
    const end = at({id: hold ? id : null, curve: true, points, distribution: dist}, duration);
    const within = points.filter(n => n.t < duration); within.push({t: duration, v: end});
    const out = [];
    for (let i = 0; i < within.length; i++) {
      const n = within[i], a = within[i - 1];
      if (!hold && a && yMode === 'clip' && a.v !== n.v) {
        const cuts = (a.v < n.v ? [lo, hi] : [hi, lo]).filter(v => v > Math.min(a.v, n.v) && v < Math.max(a.v, n.v));
        for (const v of cuts) out.push({t: a.t + (distribution(dist, v) - distribution(dist, a.v)) / (distribution(dist, n.v) - distribution(dist, a.v)) * (n.t - a.t), v});
      }
      out.push({t: n.t, v: clamp(n.v, lo, hi)});
    }
    return out;
  }
  let importCurve = null;
  // Save and Load buttons of a lane. Loading opens the dialog that asks how to fit times and values.
  function curveControls(id, row) {
    const save = el('button', {text: 'Save curve'}), load = el('label', {class: 'button', text: 'Load curve'}), file = el('input', {type: 'file', accept: '.json'});
    load.append(file); row.append(save, load);
    save.onclick = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(curveDocument(id), null, 2)], {type: 'application/json'}));
      const a = el('a', {href: url, download: ($('presetName').value.trim() || title) + '-' + id + '.curve.json'}); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    file.onchange = async () => {
      const f = file.files[0]; file.value = ''; if (!f) return;
      try {
        const s = JSON.parse(await f.text()); if (!validCurve(s)) throw Error('Choose a CDP breakpoint curve file.');
        if (s.interpolation === 'glissando' && (!params[id].def.glissando || s.pitch !== params[id].def.pitch || (hertzPitch(id) && s.range[0] <= 0))) throw Error('Choose a Curved pitch curve in this lane’s pitch units.');
        if (fitPending()) throw Error('Resolve the source duration before importing a curve.');
        importCurve = {s, id}; $(P + 'curveInfo').textContent = f.name + ' → ' + params[id].title + ' · ' + fmt(s.durationSeconds) + ' s → ' + fmt(duration) + ' s · Y ' + s.range.map(v => fmt(v)).join('…') + ' → ' + axisRange(id).map(v => fmt(v)).join('…');
        $(P + 'curveDialog').showModal();
      } catch (e) { $('presetmsg').textContent = e.message; }
    };
  }
  $(P + 'curveImport').onclick = () => {
    const {id, s} = importCurve, p = params[id], xMode = $(P + 'curveX').value, yMode = $(P + 'curveY').value;
    if (isPitch(id)) rolls[id] = s.interpolation === 'hold';
    if (p.def.glissando) p.glissando = s.interpolation === 'glissando';
    p.points = (p.glissando ? remapGlissCurve : remapCurve)(s, id, xMode, yMode); p.curve = true;
    const [lo, hi] = axisRange(id); p.distribution = $(P + 'curveY').value === 'scale' ? affineScale(s.distribution, ...s.range, lo, hi) : (s.distribution ?? null);
    selected = null; selectedSegment = null; $(P + 'curveDialog').close(); changed();
  };
  // MIDI file → Monophonic roll. A lane in MIDI or Hz takes the note itself (plus a transposition); an interval lane
  // (semitones, ratio) takes its distance from a reference note. Each onset becomes a held note that changes by a Step.
  async function importMidiNotes(id, file) {
    if (fitPending()) throw Error('resolve the source duration first');
    const p = params[id], interval = ['st', 'ratio'].includes(p.def.pitch);
    const value = (n, c) => pitchValue(id, interval ? n.p - c.pitch : n.p + c.pitch);
    const total = c => c.timing === 'length' ? clamp(Number(c.length.toFixed(6)), durMin || 1e-5, durMax) : duration;
    // Roll points for the chosen timing. Points closer than 1 ms are merged; the last one stays.
    function points(c) {
      const [lo, hi] = bounds(id), k = c.timing === 'scale' ? duration / c.length : 1, end = total(c), out = []; let limited = 0, cut = 0;
      for (const n of c.notes) {
        const t = out.length ? Number((n.t * k).toFixed(9)) : 0; if (t >= end) { cut++; continue; }
        const raw = value(n, c), v = clamp(raw, lo, hi); if (Math.abs(raw - v) > 1e-9) limited++;
        if (out.length > 1 && t - out.at(-1).t < .001) out.pop();
        if (out.length && t - out.at(-1).t < .001) out[0].v = v; else out.push({t, v});
      }
      return {out, limited, cut, end};
    }
    await midiImport(file, {line: true,
      pitch: interval ? {label: 'MIDI note played at ' + (p.def.pitch === 'ratio' ? 'ratio 1' : '0 semitones'), value: 60, title: '60 is middle C (C4). Enter the pitch of the sound to make the result follow the written notes.'} :
        {label: 'Transpose (semitones)', value: 0},
      timing: [...(timeline.sourceClock ? [] : [['length', 'Set the duration to the length of the MIDI part']]), ['keep', 'Keep the duration (' + fmt(duration) + ' s), cut what is longer'], ['scale', 'Fit the notes into the duration (' + fmt(duration) + ' s)']],
      help: 'The notes replace the ones in ' + p.title + '. The roll has no rests: a pitch holds until the next note. Pitch bend, velocity and note lengths are not read.',
      preview: c => {
        const {out, limited, cut, end} = points(c), v = out.map(n => n.v), text = x => pitchReadout(id, x);
        return out.length + ' note' + (out.length === 1 ? '' : 's') + ' in ' + fmt(end) + ' s · ' + text(Math.min(...v)) + ' to ' + text(Math.max(...v)) +
          (c.timing === 'keep' && c.length > end ? ' · the part lasts ' + fmt(c.length) + ' s, ' + cut + ' notes after the end are left out' : '') +
          (limited ? ' · ' + limited + ' notes are outside the range of this parameter and take its limit' : '');
      },
      apply: c => {
        const {out, end} = points(c), was = duration;
        p.points = out; p.curve = true; rolls[id] = true; if (p.def.glissando) p.glissando = false;
        p.distribution = null; selected = null; selectedSegment = null;
        // Show every note: the visible range grows when a note lies outside it.
        const [a, b] = axisRange(id), lo = Math.min(...out.map(n => n.v)), hi = Math.max(...out.map(n => n.v)), [min, max] = bounds(id);
        if (lo < a || hi > b) { const wider = (v, d) => clamp(Number(pitchValue(id, pitchNumber(id, v) + d).toPrecision(5)), min, max); p.axis = [lo < a ? wider(lo, -2) : a, hi > b ? wider(hi, 2) : b]; refreshAxes(); }
        const tempo = c.timing !== 'scale' && c.bpm ? c.bpm : bpm; cursor = 0;
        commitDuration(end, tempo, false);
        $('presetmsg').textContent = out.length + ' notes imported from ' + file.name + '.' + (end !== was ? ' The duration is now ' + fmt(end) + ' s.' : '');
      }});
  }
  $(P + 'layout').onchange = () => { selected = null; regroup(); sync(); };
  // Graph height: one height for every curve lane of this timeline, set by dragging the grip under each graph
  // (double-click: back to the stylesheet height; arrow keys: 10 px). Saved in the automation snapshot as graphHeight
  // only when it has been set, so presets and reports made before it stay identical.
  let graphHeight = null;
  function setGraphHeight(h) {
    graphHeight = Number.isFinite(h) ? Math.round(clamp(h, 50, 900)) : null;
    const root = $(P + 'mainlanes'); root.classList.toggle('lane-sized', graphHeight !== null);
    if (graphHeight !== null) root.style.setProperty('--lane-h', graphHeight + 'px'); else root.style.removeProperty('--lane-h');
    redraw();
  }
  function laneHeightNow() { const c = $(P + 'mainlanes').querySelector('canvas.lane:not(.pitch-workspace)'); return c?.clientHeight || 138; }
  function grip() {
    const g = el('div', {class: 'lanegrip', role: 'separator', tabindex: '0', 'aria-orientation': 'horizontal', 'aria-label': 'Height of the curve graphs: drag, or use the arrow keys',
      title: 'Drag to change the height of the curve graphs (saved with the preset). Double-click: default height.'});
    g.onpointerdown = e => {
      const y0 = e.clientY, h0 = laneHeightNow(); g.setPointerCapture(e.pointerId); g.classList.add('on');
      g.onpointermove = m => setGraphHeight(h0 + m.clientY - y0);
      g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; g.classList.remove('on'); markChanged(); };
    };
    g.ondblclick = () => { setGraphHeight(null); markChanged(); };
    g.onkeydown = e => { const d = {ArrowUp: -10, ArrowDown: 10}[e.key]; if (!d) return; e.preventDefault(); setGraphHeight(laneHeightNow() + d); markChanged(); };
    return g;
  }
  // MODULE: Y view and scale. Graph-space scale and physical values have distinct contracts.
  // Y-axis controls of one lane: scale, visible range (with or without rescaling the values) and pitch snap.
  function setupAxis(id, track) {
    const row = el('div', {class: 'axes', html:
      '<label title="Straight segments follow the selected scale. On an ascending ramp, exponential rises slowly first and logarithmic rises quickly first.">Scale <select id="' + id + 'dist"><option value="linear">Linear</option><option value="exp">Exponential</option><option value="log">Logarithmic</option></select></label> <span id="' + id + 'allowed"></span> <label>Y min <input id="' + id + 'lo" type="text" inputmode="decimal" size="8"></label> <label>Y max <input id="' + id + 'hi" type="text" inputmode="decimal" size="8"></label> <button id="' + id + 'apply" title="Change the displayed range and preserve every value">Set (no rescaling)</button> <button id="' + id + 'scale" title="Map the lowest and highest breakpoints to the new Y limits">Rescale</button> <button id="' + id + 'full">Full range</button> <span id="' + id + 'outside"></span><span role="status" class="subtle" id="' + id + 'rangeError"></span>'});
    const snapId = id === PITCH ? 'pitchSnap' : id + 'PitchSnap';
    if (params[id].def.glissando) {
      const choice = el('select', {id: snapId, onchange: sync});
      choice.add(new Option('Off', 0)); choice.add(new Option('Semitone', 1)); choice.add(new Option('Quarter tone', .5)); choice.value = String(params[id].def.snapInit ?? 1);
      row.append(el('label', {}, 'Pitch snap ', choice));
    } else if (isPitch(id)) {
      const toggle = el('input', {id: snapId, type: 'checkbox'}); toggle.checked = true;
      row.append(el('label', {}, toggle, ' Snap pitch to semitones'));
    }
    track.insertBefore(row, $(id));
    $(id + 'dist').onchange = e => {
      const kind = e.target.value, [lo, hi] = axisRange(id);
      const k = params[id].def.scaleK ? clamp(params[id].def.scaleK(lo, hi), 1e-6, 1e8) : 99;
      params[id].distribution = kind === 'linear' ? null : {kind, lo, hi, k}; changed();
    };
    // Applies the entered range. Decimal commas are accepted. "Rescale" maps the lowest and highest points to the new
    // limits; "Set" changes the view only.
    function applyRange(rescale) {
      const read = suffix => { const raw = String($(id + suffix).value).trim().replace(',', '.'); return raw === '' ? NaN : Number(raw); };
      const enteredLo = read('lo'), enteredHi = read('hi'), msg = $(id + 'rangeError');
      const [allowedLo, allowedHi] = bounds(id);
      if (!Number.isFinite(enteredLo) || !Number.isFinite(enteredHi)) { msg.textContent = 'Enter a number in each Y field.'; return; }
      if (enteredLo >= enteredHi) { msg.textContent = 'Y max must exceed Y min.'; return; }
      const lo = Math.max(enteredLo, allowedLo), hi = Math.min(enteredHi, allowedHi);
      if (lo >= hi) { msg.textContent = 'For ' + params[id].title + ', choose a range overlapping ' + Number(allowedLo.toPrecision(7)) + ' to ' + Number(allowedHi.toPrecision(7)) + ' ' + params[id].unit + '.'; return; }
      const p = params[id];
      if (rescale) {
        const [oldLo, oldHi] = axisRange(id);
        const project = (v, from, to) => clamp(lo + (hi - lo) * clamp((v - from) / (to - from), 0, 1), lo, hi);
        let bottom = Infinity, top = -Infinity;
        for (const n of p.points) { bottom = Math.min(bottom, n.v); top = Math.max(top, n.v); }
        // A flat curve has no vertical span. Carry its relative height into the new range.
        if (bottom === top) { bottom = oldLo; top = oldHi; }
        for (const n of p.points) n.v = project(n.v, bottom, top);
        p.value = project(p.value, oldLo, oldHi);
        if (p.distribution) p.distribution = affineScale(p.distribution, Number.isFinite(bottom) ? bottom : oldLo, Number.isFinite(top) ? top : oldHi, lo, hi);
      }
      p.axis = [lo, hi]; $(id + 'lo').value = lo; $(id + 'hi').value = hi;
      let message = rescale ? 'Values rescaled.' : 'Axis set. Values preserved.';
      if (lo !== enteredLo || hi !== enteredHi) message += ' Range fitted to CDP limits.';
      msg.textContent = message;
      if (rescale) changed(); else sync();
    }
    $(id + 'apply').onclick = () => applyRange(false);
    $(id + 'scale').onclick = () => applyRange(true);
    for (const suffix of ['lo', 'hi']) $(id + suffix).oninput = () => { $(id + 'rangeError').textContent = ''; };
    $(id + 'full').onclick = () => { params[id].axis = bounds(id); refreshAxes(); sync(); };
  }
  // Build each lane: controls, canvas, axis row, file buttons, and for pitch lanes the choice between roll, linear
  // and curved editing.
  for (const [id, p] of Object.entries(params)) {
    p.curve = false; p.points = [];
    const track = el('div', {class: 'track', html:
      '<div class="lanehead"><div><select id="' + id + 'mode" aria-label="' + p.title + ' mode"><option value="fixed">Fixed</option><option value="curve">Curve</option></select> <input type="number" step="any" id="' + id + 'val" aria-label="' + p.title + ' value"> <small id="' + id + 'unit">' + p.unit + '</small> <button id="' + id + 'clear" title="Remove all points in this lane and keep the value at the cursor">Clear all points</button> <button id="' + id + 'del" hidden>Delete point</button></div></div><canvas class="canvas lane paper-plot" id="' + id + '" aria-label="' + p.title + ' automation"></canvas>'});
    $(P + 'mainlanes').append(track); tracks[id] = track; setupAxis(id, track); curveControls(id, track.querySelector('.lanehead>div'));
    if (isPitch(id)) {
      const menu = $(id + 'mode'), label = el('label', {for: menu.id, text: 'Pitch editor '}); menu.parentNode.insertBefore(label, menu);
      menu.add(new Option('Monophonic roll', 'roll'));
      const midi = midiButton(id + 'midi', file => importMidiNotes(id, file), text => { $('presetmsg').textContent = text; });
      midi.id = id + 'midiButton'; midi.hidden = true; track.querySelector('.lanehead>div').append(midi);
      if (p.def.rollOnly) { menu.querySelector('option[value="curve"]').remove(); rolls[id] = true; }   // a held-step table (FRACTAL shape): Fixed or roll only
      track.insertBefore(el('p', {id: hintId(id), class: 'subtle', hidden: true, text: 'Drag horizontally to draw a held pitch. Click to set the pitch until the next change. Drag a note’s left handle to move its start.' +
        (p.def.rollTransitions ? ' Drag a note’s head (left marker) to move it in time and pitch, its end marker to move where it ends. Option-click a change of note to make it a slide (again: back to a step). Drag the slide’s square end for its length, its round middle for its curve.' : '')}), $(id));
      if (p.def.glissando) {
        // Curve shapes are named Step (roll), Linear and Curved; the stored value stays 'glissando' for old presets.
        menu.querySelector('option[value="curve"]')?.replaceChildren('Linear');
        menu.add(new Option('Curved', 'glissando'), menu.querySelector('option[value="roll"]'));
        const note = el('output', {id: id + 'noteReadout', class: 'pitch-note', for: id + 'val'});
        $(id + 'unit').after(note);
        $(id + 'val').oninput = e => { note.textContent = pitchReadout(id, e.target.valueAsNumber); };
        $(id).setAttribute('class', 'canvas lane pitch-workspace paper-plot');
        const straighten = el('button', {id: id + 'straighten', text: 'Straighten segment', disabled: true});
        straighten.onclick = () => {
          const segment = currentSegment(p);
          if (segment) { delete segment[0].bend; delete segment[0].handles; changed(); }
        };
        track.insertBefore(el('div', {id: id + 'glissControls', class: 'controls', hidden: true},
          straighten, el('output', {id: id + 'segmentRange'}),
          el('span', {class: 'subtle', text: 'Alt/Option-click a segment and drag either handle. Shift-drag gives a handle priority over an overlapping pitch point.'})), $(id));
      }
    }
    // Changing the pitch editor converts the data: notes to breakpoints and back, when the lane has transitions.
    $(id + 'mode').onchange = e => {
      const wasRoll = p.curve && rollOn(id), toRoll = e.target.value === 'roll';
      if (p.def.rollTransitions && p.points.length) {
        if (wasRoll && ['curve', 'glissando'].includes(e.target.value)) p.points = pointsFromNotes(p, e.target.value === 'glissando');
        else if (!wasRoll && p.curve && toRoll) p.points = notesFromPoints(p.points.filter(n => n.t < duration));
      }
      if (isPitch(id)) rolls[id] = e.target.value === 'roll';
      if (p.def.glissando) p.glissando = e.target.value === 'glissando';
      p.curve = e.target.value !== 'fixed';
      if (p.curve && !p.points.length) p.points = [{t: 0, v: p.value}];
      selected = null; selectedSegment = null; changed();
    };
    $(id + 'val').onchange = e => {
      const v = e.target.valueAsNumber; if (Number.isFinite(v)) setPoint(id, cursor, v);
      e.target.value = fmt(at(p, cursor), 9); changed();
    };
    $(id + 'clear').onclick = () => { p.value = at(p, cursor); p.points = []; if (selected?.id === id) selected = null; if (selectedSegment?.id === id) selectedSegment = null; changed(); };
    $(id + 'del').onclick = () => { if (selected?.id === id && selected.node.t > 0) p.points = p.points.filter(n => n !== selected.node); selected = null; changed(); };
    // Pointer editing of a breakpoint lane. A press selects a point, takes a spline handle or adds a point; a drag
    // moves it between its neighbours.
    const edit = (e, start) => {
      if (p.curve && rollOn(id)) { editRoll(e, start, id); return; }
      const {x, y} = position(e), t = snapTime(x * duration, id), raw = yValue(id, y), canvas = $(id);
      let v = isPitch(id) && pitchStep(id) ? snapPitch(id, raw) : p.def.integer ? Math.round(raw) : raw;
      if (p.def.glissando) v = clamp(v, ...bounds(id));
      if (start && p.curve) {
        const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w;
        const py = e.clientY - canvas.getBoundingClientRect().top;
        const distance = (x, y) => Math.hypot(x - px, y - py);
        const hit = glissOn(p) ? nearest(p.points.filter(n => n.t <= duration), n => distance(pointX(n.t, w), laneY(id, n.v, h)), 10) :
          p.points.find(n => n.t <= duration && Math.hypot((n.t / duration - x) * w, (yScale(id, n.v) - y) * (h - 2 * pad)) < 10);
        if (glissOn(p)) {
          if (e.altKey) {
            const time = x * duration;
            const index = p.points.findIndex(n => n.t > time);
            selected = null; selectedSegment = index > 0 ? {id, node: p.points[index - 1]} : null;
            cursor = time; sync(); return;
          }
          const segment = currentSegment(p);
          // The nearest pitch point owns the drag. A spline handle overrides it only with Shift.
          if (segment && (!hit || e.shiftKey)) {
            const positions = handlePositions(id, segment, w, h);
            const handle = nearest([0, 1], i => distance(...positions[i]), 9);
            if (handle !== null) { drag = {segment, handle}; return; }
          }
          selectedSegment = null;
        }
        if (hit) {
          cursor = hit.t; selected = {id, node: hit};
          drag = glissOn(p) ? {point: hit, origin: x * duration, time: hit.t} : hit;
          sync(); return;
        }
      }
      if (!start && drag?.segment) {
        const [a, b] = drag.segment, i = drag.handle;
        const spline = splineFor(id, a, b), handles = splineHandles(spline);
        const u = clamp((x * duration - a.t) / (b.t - a.t), i ? handles[0][0] : 0, i ? 1 : handles[1][0]);
        handles[i] = [u, pitchNumber(id, raw) - lerp(spline[0][1], spline[3][1], u)];
        a.handles = handles; delete a.bend; cursor = lerp(a.t, b.t, u); changed(); return;
      }
      if (!start && drag && p.curve) {
        const point = drag.point ?? drag, i = p.points.indexOf(point), eps = 1e-8;
        if (i > 0) {
          const lo = p.points[i - 1].t, hi = p.points[i + 1]?.t ?? Infinity;
          if (glissOn(p)) {
            // Leave the time in place when a snapped move would land on a neighbour.
            let time = t;
            if (drag.point) {
              const delta = x * duration - drag.origin;
              time = delta ? snapTime(drag.time + delta, id) : drag.time;
            }
            if (time > lo && time < hi) point.t = time;
          } else point.t = clamp(t, lo + eps, Math.min(duration, hi - eps));
        }
        point.v = v; cursor = point.t;
      } else { cursor = t; drag = setPoint(id, t, v); }
      changed();
    };
    interactive($(id), e => edit(e, true), e => edit(e, false));
  }
  // The ruler moves the cursor.
  const scrub = e => { cursor = snapTime(position(e).x * duration); selected = null; sync(); };
  interactive($(P + 'ruler'), scrub, scrub);
  // MODULE: Output timeline duration, units and tempo.
  let proposedTime = null;
  // Installs a new duration and tempo, scaling all points when asked.
  function commitDuration(secs, tempo, rescale) {
    if (rescale) { const ratio = secs / duration; for (const p of Object.values(params)) for (const n of p.points) n.t *= ratio; cursor *= ratio; host.timeStretch?.(ratio); }   // timeStretch: timed module data (Spectrum editor timepoints)
    duration = secs; bpm = tempo; cursor = Math.min(cursor, secs); selected = null;
    $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm; changed();
  }
  // Reads the duration and tempo fields. When curves already exist, a dialog asks whether to rescale them.
  function timing() {
    const val = $(P + 'dur').valueAsNumber, tempo = $(P + 'bpm').valueAsNumber, secs = val / (unit === 'b' ? tempo / 60 : 1);
    if (!Number.isFinite(secs) || !(durMin ? secs >= durMin : secs > 0) || secs > durMax || !Number.isFinite(tempo) || tempo <= 0) {
      $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm;
      $('validation').textContent = durMin ? 'Enter a positive tempo and duration from ' + fmt(durMin, 7) + ' to ' + fmt(durMax, 7) + ' seconds.' : 'Enter a positive tempo and duration up to 32,767 seconds.'; return;
    }
    if (Math.abs(secs - duration) > 1e-10 && (Object.values(params).some(p => p.points.length) || host.timeBound?.())) {
      proposedTime = {seconds: secs, tempo}; $(P + 'timeSummary').textContent = fmt(duration, 6) + ' s → ' + fmt(secs, 6) + ' s' + (host.timeBound?.() ? '. Rescale also moves the timepoints of the datafile editor (spectrum).' : '');
      $(P + 'timeDialog').showModal(); return;
    }
    commitDuration(secs, tempo, false);
  }
  function finishTime(action) {
    if (proposedTime && action !== 'cancel') commitDuration(proposedTime.seconds, proposedTime.tempo, action === 'stretch');
    else { $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm; }
    proposedTime = null; $(P + 'timeDialog').close();
  }
  $(P + 'stretchTime').onclick = () => finishTime('stretch'); $(P + 'keepTime').onclick = () => finishTime('keep'); $(P + 'cancelTime').onclick = () => finishTime('cancel');
  $(P + 'timeDialog').oncancel = e => { e.preventDefault(); finishTime('cancel'); };
  $(P + 'dur').onchange = timing; $(P + 'bpm').onchange = timing;
  $(P + 'unit').onchange = e => { unit = e.target.value; $(P + 'dur').value = fmt(duration * factor(), 9); setGrid(); changed(); };
  $(P + 'sampling').onchange = changed; $(P + 'grid').onchange = () => { $(P + 'sampling').value === 'grid' ? changed() : redraw(); };
  // Lanes that do not interpolate: the roll holds each value until the next point; "nearest" lanes switch half-way
  // between two points, as some CDP programs do.
  function stepKind(p) {
    if (rollOn(p.id)) return 'hold';
    if (p.def?.nearestModes?.includes(ctx.mode)) return 'nearest';
    return '';
  }
  function transition(p, a, b) { return stepKind(p) === 'nearest' ? (a.t + b.t) / 2 : b.t; }
  function steppedValue(p, t) {
    let lo = 0, hi = p.points.length - 1;
    while (lo < hi) { const mid = Math.floor((lo + hi) / 2), edge = transition(p, p.points[mid], p.points[mid + 1]); if (t < edge || (t === edge && (FRAME_STEP ? !(isPitch(p.id) ? rolls[p.id] : rolls[PITCH]) : !isPitch(p.id)))) hi = mid; else lo = mid + 1; }
    return p.points[lo].v;
  }
  function stepTrace(p) {
    const trace = [{t: 0, v: p.points[0].v}];
    for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1], b = p.points[i], t = transition(p, a, b); if (t > duration) break; trace.push({t, v: a.v}, {t, v: b.v}); }
    trace.push({t: duration, v: trace[trace.length - 1].v}); return trace;
  }
  // Default state for a new source or a generator page.
  function fresh(d) {
    duration = timeline.sourceClock ? d : evalLimit(timeline.init ?? 8);
    for (const p of Object.values(params)) {
      p.value = evalLimit(p.initial);
      if (p.def.view) p.axis = typeof p.def.view === 'function' ? p.def.view(d, ctx.rate) : p.def.view.slice();
      if (p.def.startAsCurve) { p.curve = true; p.points = [{t: 0, v: p.value}, {t: duration, v: p.value}]; }
      if (p.def.initialPoints) { p.curve = true; p.points = p.def.initialPoints(duration).map(([t, v]) => ({t, v})); }
      if (p.def.rollOnly) rolls[p.id] = true;
    }
    $(P + 'dur').value = fmt(duration * factor(), 9); refreshAxes(); sync();
  }
  // Clear all curves: every lane becomes a fixed value, the one at the cursor.
  $(P + 'clearCurves').onclick = () => {
    for (const p of Object.values(params)) { p.value = at(p, cursor); if (p.def.clearRounds) p.value = Math.round(p.value); p.curve = false; p.points = []; }
    selected = null; selectedSegment = null; drag = null; changed();
  };
  // The timeline as saved in a preset. Newer fields are written only when they are used, so older presets and test
  // reports keep the same form.
  function snapshot() {
    const more = PITCHES.slice(1), extra = more.length ? {rolls: Object.fromEntries(more.map(id => [id, !!rolls[id]])), pitchSnaps: Object.fromEntries(more.map(id => [id, !!pitchStep(id)]))} : {};
    return {duration, bpm, unit, pitchRoll: !!rolls[PITCH], pitchSnap: PITCH ? !!pitchStep(PITCH) : true, ...extra, grid: tgOn() ? TG.value : Number($(P + 'grid').value), snap: $(P + 'snap').checked, sampling: $(P + 'sampling').value, layout: $(P + 'layout').value, ...(graphHeight !== null ? {graphHeight} : {}),
      parameters: Object.fromEntries(ids.map(id => {
        const p = params[id], data = {value: p.value, curve: p.curve, points: p.points.map(n => [n.t, n.v]), axis: p.axis || null, distribution: p.distribution || null};
        if (p.def.glissando) {
          if (p.glissando) data.glissando = true;
          if (p.points.some(n => n.bend)) data.bends = bendsOf(p.points);
          Object.assign(data, handlesOf(p.points));
          if (pitchStep(id) === .5) data.pitchStep = .5;
        }
        if (p.def.rollTransitions && p.points.some(n => slideShape(n) !== 'step')) data.slides = p.points.map(n => slideShape(n) === 'step' ? null : [slideShape(n), n.slide ?? .02, ...(n.slideBend ? [n.slideBend] : [])]);
        return [id, data];
      }))};
  }
  // Checks a saved timeline completely before it is loaded.
  function valid(doc) {
    if (!doc || !Number.isFinite(doc.duration) || doc.duration <= 0 || (!timeline.sourceClock && doc.duration > 32767) || !Number.isFinite(doc.bpm) || doc.bpm <= 0 ||
      !['s', 'b'].includes(doc.unit) || !(doc.unit === 's' ? [.01, .05, .1, .25, .5, 1, 5] : [.125, 1 / 6, .25, 1 / 3, .5, 1, 4]).includes(doc.grid) && !(TG && doc.grid === TG.value) ||
      typeof doc.snap !== 'boolean' || !['grid', 'adaptive'].includes(doc.sampling) || !Object.hasOwn(layouts, doc.layout)) return false;
    return ids.every(id => {
      const p = doc.parameters?.[id];
      return p && Number.isFinite(p.value) && typeof p.curve === 'boolean' && validDistribution(p.distribution) &&
        (p.axis === null || (Array.isArray(p.axis) && p.axis.length === 2 && p.axis.every(Number.isFinite) && p.axis[1] > p.axis[0])) &&
        Array.isArray(p.points) && p.points.every((pt, i) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite) && (i === 0 ? pt[0] === 0 : pt[0] > p.points[i - 1][0])) &&
        (!params[id].def.glissando || (validBends(p.bends, p.points) && validHandles(p.handles, p.points))) &&
        (p.slides === undefined || (params[id].def.rollTransitions && Array.isArray(p.slides) && p.slides.length === p.points.length &&
          p.slides.every(x => x === null || (Array.isArray(x) && SLIDE_SHAPES.includes(x[0]) && Number.isFinite(x[1]) && x[1] >= 0 && (x[2] === undefined || (Number.isFinite(x[2]) && Math.abs(x[2]) <= 1))))));
    });
  }
  // Loads a saved timeline that has passed valid().
  function restore(doc) {
    for (const id of PITCHES) {
      const first = id === PITCH, snap = (first ? doc.pitchSnap : doc.pitchSnaps?.[id]) ?? true;
      rolls[id] = (first ? doc.pitchRoll : doc.rolls?.[id]) === true || !!params[id].def.rollOnly;
      if (params[id].def.glissando) snapBox(id).value = String(doc.parameters[id].pitchStep === .5 ? .5 : Number(!!snap));
      else snapBox(id).checked = snap;
    }
    for (const id of ids) {
      const p = doc.parameters[id], target = params[id], glide = target.def.glissando;
      Object.assign(target, p, {glissando: !!(glide && p.glissando && !rollOn(id)),
        points: p.points.map(([t, v], i) => ({t, v, ...(glide && p.bends ? {bend: p.bends[i]} : {}),
          ...(glide && p.handles?.[i] ? {handles: p.handles[i].map(pair => pair.slice())} : {}),
          ...(target.def.rollTransitions && p.slides?.[i] ? {slideShape: p.slides[i][0], slide: p.slides[i][1], ...(p.slides[i][2] ? {slideBend: p.slides[i][2]} : {})} : {})}))});
      delete target.slides;
    }
    duration = doc.duration; bpm = doc.bpm; unit = doc.unit; cursor = 0; selected = null; selectedSegment = null; drag = null;
    $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'unit').value = unit; $(P + 'bpm').value = bpm; setGrid(); $(P + 'grid').value = String(doc.grid);
    $(P + 'sampling').value = doc.sampling; $(P + 'snap').checked = doc.snap; $(P + 'layout').value = doc.layout; setGraphHeight(Number.isFinite(doc.graphHeight) ? doc.graphHeight : null); regroup(); refreshAxes(); sync();
  }
  // First problem in the visible lanes: the definition's own check, then values outside the CDP limits.
  function problem() {
    const values = id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p).map(n => n.v) : [p.value]; };
    const extra = def.curveCheck?.({values, highest: id => values(id).reduce((a, b) => Math.max(a, b)), lowest: id => values(id).reduce((a, b) => Math.min(a, b)), duration, ctx});
    if (extra) return extra;
    for (const [id, p] of Object.entries(params)) {
      if (!laneActive(id)) continue;
      const [lo, hi] = bounds(id), nodes = p.curve && p.points.length ? activePoints(p) : [{v: p.value}];
      if (nodes.some(n => n.v < lo || n.v > hi)) return p.title + ' must be between ' + fmt(lo, 7) + ' and ' + fmt(hi, 7) + ' ' + p.unit + '.';
      const own = p.def.laneCheck?.(nodes.map(n => n.v), ctx); if (own) return own;   // per-lane rule, e.g. at least one sample frame
    }
    return '';
  }
  // The argument of one lane: a number when the lane is fixed, otherwise the path of a breakpoint file that is added
  // to tables. The rows depend on the editor: held steps, notes with transitions, or sampled curve.
  function argument(id, tables) {
    const p = params[id];
    if (p.def.omitWhen?.(p)) return null;
    if (!p.def.alwaysFile && (!p.curve || !p.points.length)) return cdpNumber(p.value);
    let rows;
    if (!p.curve || !p.points.length) rows = [{t: 0, v: p.value}, {t: duration, v: p.value}];
    // rollFile 'steps': write each held note as one time-value row, as CDP step tables read them (FRACTAL shape).
    else if (rollOn(id) && p.def.rollFile === 'steps') { rows = p.points.filter(n => n.t < duration); if (rows[0].t > 0) rows.unshift({t: 0, v: rows[0].v}); rows = [...rows, {t: duration, v: rows.at(-1).v}]; }
    else if (rollOn(id)) { rows = p.def.rollTransitions ? transitionRows(p) : rollRows(p); if (rows.length === 1 && !p.def.alwaysFile) return cdpNumber(rows[0].v); }
    else if (stepKind(p)) { rows = p.points.slice(); if (rows.length === 1) rows.push({t: duration, v: rows[0].v}); }
    else rows = enginePoints(p);
    const domain = def.curveDomain?.(id, ctx);   // SORTER: CDP interpolates esiz (Hz) and opch as periods, so lines are densified there
    if (domain && !stepKind(p)) rows = densify(rows, domain);
    if (p.def.extendToDuration && rows.at(-1).t < duration) rows = [...rows, {t: duration, v: rows.at(-1).v}];
    if (p.def.flatAsValue && rows.every(n => n.v === rows[0].v)) return cdpNumber(rows[0].v);   // a flat curve as a number (ITERATE fade)
    if (p.def.tableRows) rows = p.def.tableRows(rows, ctx.state, ctx);   // tableRows: a page rewrites the table CDP reads (BANK-007: one copy per pass)
    const hold = p.def.holdUntil?.(ctx.state, ctx);   // holdUntil: repeat the last value at this time (BANK-008: CDP would run off the end of the table)
    if (hold > rows.at(-1).t) rows = [...rows, {t: hold, v: rows.at(-1).v}];
    const path = '/' + id + '.txt';
    tables[path] = rows.map(n => {
      const num = def.tableNumber || cdpNumber;   // tableNumber: a page's own breakpoint format (HOVER writes 12 decimals)
      const pair = num(n.t) + ' ' + num(n.v);
      if (pair.length > 198) throw Error(p.title + ' has a number too small for a CDP breakpoint line.');
      return pair;
    }).join('\n') + '\n'; return path;
  }
  setGrid(); $(P + 'sampling').value = 'adaptive'; regroup(); refreshAxes();
  // Source clock: a new source either rescales the curve times to it or keeps them in seconds.
  function transfer(fit, d) {
    const ratio = d / duration;
    if (fit) for (const p of Object.values(params)) for (const n of p.points) n.t *= ratio;
    duration = d; cursor = Math.min(duration, fit ? cursor * ratio : cursor); $(P + 'dur').value = fmt(duration * factor(), 9); selected = null; refreshAxes();
  }
  function fromSource(t) { cursor = t; selected = null; sync(); }
  function setAtCursor(id, v) { setPoint(id, cursor, v); changed(); }
  // Lane values that are source positions follow the source when its length changes.
  function scaleValues(id, ratio) {
    const p = params[id]; p.value *= ratio; for (const n of p.points) n.v *= ratio;
    if (p.axis) p.axis = p.axis.map(n => n * ratio);
    if (p.distribution) p.distribution = {...p.distribution, lo: p.distribution.lo * ratio, hi: p.distribution.hi * ratio};
    selected = null; refreshAxes();
  }
  if (timeline.sourceClock) {
    $(P + 'bpm').onchange = () => { const n = $(P + 'bpm').valueAsNumber; if (Number.isFinite(n) && n > 0) bpm = n; $(P + 'bpm').value = bpm; $(P + 'dur').value = fmt(duration * factor(), 9); changed(); };
  }
  if (timeline.snap) $(P + 'snap').checked = true;
  // A lane whose meaning follows a setting (SORTER esiz in s or Hz): new title and unit, or every value converted.
  function setMeta(id, meta) { Object.assign(params[id], meta); $(id + 'unit').textContent = params[id].unit; regroup(); refreshAxes(); }
  function mapValues(id, fn, axis) {
    const p = params[id]; p.value = fn(p.value); for (const node of p.points) node.v = fn(node.v);
    p.distribution = null; p.axis = axis || null; selected = null; refreshAxes();
  }
  // Adds points where the program interpolates in another domain (periods instead of Hz), so that the result follows
  // the straight line shown in the editor.
  function densify(rows, {toPeriod, fromPeriod, tolerance}) {
    if (rows.length < 2) return rows;
    const out = [rows[0]];
    function add(a, b, depth) {
      const t = (a.t + b.t) / 2, target = (a.v + b.v) / 2, pa = toPeriod(a.v), pb = toPeriod(b.v), got = fromPeriod((pa + pb) / 2);
      if (depth < 14 && b.t - a.t > 2e-5 && Math.abs(got - target) > tolerance(target)) { const mid = {t, v: target}; add(a, mid, depth + 1); add(mid, b, depth + 1); }
      else out.push(b);
    }
    for (let i = 1; i < rows.length; i++) add(rows[i - 1], rows[i], 0);
    return out;
  }
  // What the page, the modules and the definitions may use.
  return {setMeta, mapValues, transfer, fromSource, setAtCursor, scaleValues, valueAt: (id, t) => at(params[id], t), lane: id => params[id], rows: id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p) : [{t: 0, v: p.value}]; }, regroup, fresh, atCursor: id => at(params[id], cursor), highest: id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p).reduce((m, n) => Math.max(m, n.v), 0) : p.value; }, get cursor() { return cursor; }, snapshot, restore, valid, problem, argument, get duration() { return duration; }, sync, redraw, refreshAxes};
};

// ---------------------------------------------------------------- MODULE: Speaker sets (spacedata)
// PULSER and PULSER MULTI mode 3: 0 (mono/stereo by width), one fixed set of speakers 1–8, or timed sets.
// An interface module is a function (ctx, opts) that returns the hooks the page calls. The usual ones: mount (build
// the controls), render and update (refresh them), problem (validation text), argument (its command-line text and
// files), save and restore (its part of the preset).
CDP.modules.speakerSets = function (ctx, opts) {
  // space is the kind of set; route holds the sets as {t: time, ch: speaker numbers}.
  let space = '0', route = [{t: 0, ch: [1]}];
  const choices = ['0', 'fixed', 'timed'];
  let panel;
  function problem() {
    if (!opts.modes.includes(ctx.mode) || space === '0') return '';
    const rows = space === 'fixed' ? route.slice(0, 1) : route;
    if (!rows.length || rows.some(r => !r.ch.length)) return 'Choose at least one speaker in each active set.';
    if (space === 'timed' && rows.some((r, i) => !Number.isFinite(r.t) || r.t < 0 || (i === 0 ? r.t !== 0 : r.t <= rows[i - 1].t))) return 'Speaker-set times must start at zero and increase.';
    return '';
  }
  // The spacedata argument: 0, a string of speaker digits, or a file with one timed set per line.
  function argument(tables) {
    if (space === '0') return '0';
    if (space === 'fixed') return route[0].ch.join('');
    tables['/space.txt'] = route.map(r => [r.t.toFixed(12), ...r.ch].join(' ')).join('\n') + '\n';
    return '/space.txt';
  }
  function changed() { ctx.markChanged(); ctx.update(); }
  // Rebuilds the rows of check boxes: one row for a fixed set, one per time for timed sets.
  function render() {
    const box = $('speakerRows'); box.replaceChildren(); panel.hidden = !opts.modes.includes(ctx.mode);
    $('space').value = space; $('spaceAdd').hidden = space !== 'timed';
    if (space === '0') return;
    const rows = space === 'fixed' ? route.slice(0, 1) : route;
    for (const [i, r] of rows.entries()) {
      const row = el('div', {class: 'controls'});
      if (space === 'timed') {
        const t = el('input', {type: 'number', min: 0, step: 'any'}); t.value = r.t;
        row.append(el('label', {}, 'Output time (s) ', t)); t.oninput = () => { r.t = t.valueAsNumber; changed(); };
      }
      for (let c = 1; c <= 8; c++) {
        const cb = el('input', {type: 'checkbox'}); cb.checked = r.ch.includes(c);
        cb.onchange = () => { r.ch = cb.checked ? [...r.ch, c].sort((a, b) => a - b) : r.ch.filter(v => v !== c); changed(); };
        row.append(el('label', {}, cb, ' ' + c));
      }
      if (space === 'timed') { const del = el('button', {text: 'Remove set'}); del.onclick = () => { route.splice(i, 1); render(); changed(); }; row.append(del); }
      box.append(row);
    }
  }
  function mount(holder) {
    panel = el('div', {id: 'speakerPanel', hidden: true, html:
      '<label>Speaker sets (spacedata, 0 or speakers 1–8) <select id="space">' + opts.choices.map((label, i) => '<option value="' + choices[i] + '">' + label + '</option>').join('') + '</select></label><div id="speakerRows"></div><button id="spaceAdd">Add time</button>'});
    holder.append(panel);
    $('space').onchange = e => { space = e.target.value; if (!route.length) route = [{t: 0, ch: [1]}]; render(); changed(); };
    $('spaceAdd').onclick = () => { route.push({t: (route.at(-1)?.t ?? -1) + 1, ch: [...(route.at(-1)?.ch ?? [1])]}); render(); changed(); };
  }
  function save() { return {space, route: route.map(r => ({t: r.t, ch: r.ch.slice()}))}; }
  // Checks the saved sets before using them: known kind, finite times, speakers 1 to 8 without repeats.
  function restore(p) {
    if (!choices.includes(p.space) || !Array.isArray(p.route) || p.route.some(r => !Number.isFinite(r.t) || !Array.isArray(r.ch) || new Set(r.ch).size !== r.ch.length || r.ch.some(c => !Number.isInteger(c) || c < 1 || c > 8))) throw Error('Invalid speaker sets.');
    space = p.space; route = p.route.map(r => ({t: r.t, ch: r.ch.slice()}));
  }
  return {problem, argument, render, mount, save, restore};
};
// ---------------------------------------------------------------- MODULE: Source cuts (sliced source)
// A list of interior cut times on the source, edited on the source waveform and in a magnified view.
// Click an element to hear it, double-click to split, drag a cut to move it. Each bank slot keeps its own list.
// opts: {modes, file ('/data.txt'), gap (seconds kept between boundaries), label}. From Motor.html.
// opts.inclusive: cuts may lie exactly gap apart (STUTTER: "at least 16 ms"); otherwise they must be more than gap apart (MOTOR).
// opts.message: the validation text; opts.early: check the cuts before the fields.
// opts.ends: cuts may also lie at 0 and at the end of the source; opts.min: cuts needed (default 1); opts.init: the starting list;
// opts.unit(mode): the unit of the written file (see value() below) (SFEDIT TWIXT, SYLLABLES, ISOLATE, PACKET, RETIME).
CDP.modules.sourceCuts = function (ctx, opts) {
  const gap = opts.gap ?? .006, file = opts.file || '/data.txt', inc = !!opts.inclusive;
  const tooClose = (a, b) => inc ? b - a < gap - 1e-9 : b <= a + gap;   // MOTOR's form: t <= previous + gap, t >= d - gap
  const spacing = (inc ? 'at least ' : 'more than ') + fmt(gap * 1000, 3) + ' ms';
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  let panel = null;
  // The text field is the model: every view reads the cut times from it.
  const numbers = () => ($('list')?.value || '').trim().split(/\s+/).filter(Boolean).map(Number);
  const cutPlayer = document.createElement('audio');
  let chosenCut = -1, focusTime = 0, movingCut = null, lastSide = 1, sliceURL = '', shownSource = null, detailCache = null;
  function changed() { ctx.markChanged(); ctx.update(); ctx.redrawSource(); }
  function stopSlice() { cutPlayer.pause(); if (sliceURL) URL.revokeObjectURL(sliceURL); sliceURL = ''; }
  // Plays part of the source by building a small WAV from the original bytes, so that it sounds exactly as CDP will
  // read it.
  function audition(start, end) {
    const source = ctx.source; stopSlice(); $('sourceAudio').pause(); $('outAudio').pause();
    const first = Math.round(start * source.rate), last = Math.round(end * source.rate); if (first >= last) return;
    const {data, stride, bits, type, channels, rate, bytes} = source, length = (last - first) * stride;
    const buffer = new ArrayBuffer(44), view = new DataView(buffer);
    const tag = (at, name) => { for (let i = 0; i < 4; i++) view.setUint8(at + i, name.charCodeAt(i)); };
    tag(0, 'RIFF'); view.setUint32(4, 36 + length + (length % 2), true); tag(8, 'WAVE'); tag(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, type, true); view.setUint16(22, channels, true);
    view.setUint32(24, rate, true); view.setUint32(28, rate * stride, true); view.setUint16(32, stride, true);
    view.setUint16(34, bits, true); tag(36, 'data'); view.setUint32(40, length, true);
    sliceURL = blobURL([buffer, bytes.subarray(data + first * stride, data + last * stride), new Uint8Array(length % 2)], 'audio/wav');
    cutPlayer.src = sliceURL; cutPlayer.play().catch(e => { if (e.name !== 'AbortError') $('cutInfo').textContent = e.message; });
  }
  // Hears the material just before or just after the selected cut, as far as the next cut.
  function hearSide(side) {
    const cuts = numbers(), t = cuts[chosenCut], span = Number($('cutWindow').value);
    if (!ctx.source || !Number.isFinite(t)) return;
    lastSide = side;
    if (side < 0) audition(Math.max(cuts[chosenCut - 1] ?? 0, t - span), t); else audition(t, Math.min(cuts[chosenCut + 1] ?? ctx.source.d, t + span));
  }
  // The part of the source shown in a view: all of it, or a window around the point of interest.
  function cutView(id) {
    const d = ctx.source.d, width = id === 'source' ? d : Math.min(d, Number($('cutZoom').value) || d);
    return [clamp(focusTime - width / 2, 0, d - width), width];
  }
  function paintCuts(id, box, cuts) {
    const [start, width] = cutView(id);
    for (const [i, t] of cuts.entries()) {
      const x = (t - start) / width * box.w; if (x < 0 || x > box.w) continue;
      line(box.ctx, x, 0, x, box.h, i === chosenCut ? '#ffdf77' : '#ffae80', i === chosenCut ? 3 : 2);
    }
  }
  // Draws the cuts on the source and, when the detail view is on, a magnified waveform around the selected cut. The
  // detail overview is cached until the view changes.
  function drawSource(box) {
    if (!on()) return;
    const source = ctx.source;
    if (shownSource !== source) { stopSlice(); chosenCut = -1; focusTime = 0; detailCache = null; shownSource = source; movingCut = null; }
    const cuts = numbers(); if (chosenCut >= cuts.length) chosenCut = -1;
    paintCuts('source', box, cuts);
    const t = cuts[chosenCut], valid = Number.isFinite(t);
    for (const id of ['cutLeft', 'cutRight', 'cutDelete']) $(id).disabled = !valid;
    $('cutInfo').textContent = valid ? 'Cut ' + (chosenCut + 1) + ' · ' + seconds(t) : '';
    const zoom = Number($('cutZoom').value); $('cutDetail').hidden = !zoom; if (!zoom) return;
    const b = surface('cutDetail'); if (!b) return;
    const [start, width] = cutView('cutDetail');
    if (!detailCache || detailCache.start !== start || detailCache.width !== width || detailCache.w !== b.w) {
      const low = new Float32Array(b.w), high = new Float32Array(b.w), frames = source.samples.length;
      const chans = source.channels > 1 ? (source.allChannels ??= parseWave(source.bytes, false, true).pcm) : [source.samples];
      for (let x = 0; x < b.w; x++) {
        const a = Math.min(frames - 1, Math.floor((start + width * x / b.w) * source.rate));
        const end = Math.min(frames, Math.max(a + 1, Math.floor((start + width * (x + 1) / b.w) * source.rate)));
        for (let i = a; i < end; i++) for (const ch of chans) { const v = ch[i]; low[x] = Math.min(low[x], v); high[x] = Math.max(high[x], v); }
      }
      detailCache = {start, width, w: b.w, low, high};
    }
    b.ctx.fillStyle = '#203436'; b.ctx.fillRect(0, 0, b.w, b.h); waveform(b, detailCache); paintCuts('cutDetail', b, cuts);
  }
  // Writes the cut times back into the text field after a graphic edit.
  function writeCuts(cuts) { $('list').value = cuts.map(v => fmt(v, 10)).join(' '); changed(); }
  // Pointer editing, the same on the source display and in the detail view: press and drag a cut, click an element to
  // hear it, double-click to add a cut. ignoreClick suppresses the click that follows a drag.
  function bindCutView(id) {
    const canvas = $(id); let ignoreClick = false;
    const position = e => { const r = canvas.getBoundingClientRect(), [start, width] = cutView(id); return start + width * clamp((e.clientX - r.left) / r.width, 0, 1); };
    function hit(t) {
      const tolerance = 7 * cutView(id)[1] / canvas.getBoundingClientRect().width; let best = -1, distance = tolerance;
      numbers().forEach((v, i) => { if (Math.abs(v - t) <= distance) { best = i; distance = Math.abs(v - t); } });
      return best;
    }
    canvas.addEventListener('pointerdown', e => {
      if (!on() || !ctx.source || e.button !== 0) return;
      const t = position(e), i = hit(t); if (i < 0) return;
      ignoreClick = false; stopSlice(); chosenCut = i; if (id === 'source') focusTime = numbers()[i];
      movingCut = {pointer: e.pointerId, id, changed: false}; canvas.setPointerCapture(e.pointerId); ctx.redrawSource();
    });
    canvas.addEventListener('pointermove', e => {
      if (!movingCut || movingCut.id !== id || movingCut.pointer !== e.pointerId) return;
      // A dragged cut stays on a sample frame and keeps the required distance to its neighbours and to the ends.
      const source = ctx.source, cuts = numbers(), i = chosenCut;
      const lo = inc ? Math.ceil(((cuts[i - 1] ?? 0) + gap) * source.rate - 1e-7) : Math.floor(((cuts[i - 1] ?? 0) + gap) * source.rate + 1e-8) + 1;
      const hi = inc ? Math.floor(((cuts[i + 1] ?? source.d) - gap) * source.rate + 1e-7) : Math.ceil(((cuts[i + 1] ?? source.d) - gap) * source.rate - 1e-8) - 1;
      if (lo > hi) return;
      const t = clamp(Math.round(position(e) * source.rate), lo, hi) / source.rate;
      if (Math.abs(t - cuts[i]) < .5 / source.rate) return;
      movingCut.changed = true; cuts[i] = t; writeCuts(cuts);
    });
    canvas.addEventListener('pointerup', () => {
      if (!movingCut) return;
      ignoreClick = true; const moved = movingCut.changed; movingCut = null;
      focusTime = numbers()[chosenCut]; ctx.redrawSource();
      if (moved && $('cutReplay').checked) hearSide(lastSide);
    });
    canvas.addEventListener('lostpointercapture', () => { movingCut = null; });
    canvas.addEventListener('click', e => {
      if (ignoreClick) { ignoreClick = false; return; }
      if (!on() || !ctx.source || e.detail > 1) return;
      const t = position(e), cuts = numbers(), i = cuts.filter(v => v <= t).length;
      if (id === 'source') focusTime = t; ctx.redrawSource(); audition(cuts[i - 1] ?? 0, cuts[i] ?? ctx.source.d);
    });
    canvas.addEventListener('dblclick', e => {
      if (!on() || !ctx.source) return;
      const t = Math.round(position(e) * ctx.source.rate) / ctx.source.rate, cuts = numbers();
      if ([0, ...cuts, ctx.source.d].some(v => inc ? Math.abs(v - t) < gap - 1e-10 : Math.abs(v - t) <= gap + 1e-12)) { $('cutInfo').textContent = 'Leave ' + spacing + ' between cuts and at both ends.'; return; }
      stopSlice(); cuts.push(t); cuts.sort((a, b) => a - b); chosenCut = cuts.indexOf(t); focusTime = t; writeCuts(cuts);
    });
  }
  // The controls below the source: list of cuts, detail view, audition buttons.
  function mountSource(holder) {
    panel = el('div', {id: 'slices', hidden: true, html:
      '<label>' + opts.label + ' <input id="list"></label><button id="clearList">Clear cuts</button><p>Click an element to listen. Double-click to split. Drag a cut to move it.</p>' +
      '<div class="controls"><label>Detail view <select id="cutZoom"><option value="0">Off</option><option value="1">1 s</option><option value=".25">250 ms</option><option value=".05">50 ms</option></select></label>' +
      '<button id="cutLeft" disabled>Hear left end</button><button id="cutRight" disabled>Hear right start</button>' +
      '<label>Listen for <select id="cutWindow"><option value=".05">50 ms</option><option selected value=".15">150 ms</option><option value=".5">500 ms</option></select></label>' +
      '<label><input type="checkbox" id="cutReplay" checked> Replay on release</label>' +
      '<button id="cutDelete" disabled>Delete selected cut</button><button id="cutStop">Stop audition</button></div>' +
      '<canvas id="cutDetail" class="wave canvas" aria-label="Magnified source cuts" hidden></canvas><output id="cutInfo" aria-live="polite"></output>'});
    holder.append(panel);
    $('list').value = opts.init || ''; $('list').oninput = changed; $('clearList').onclick = () => { $('list').value = ''; changed(); };
    $('sourceAudio').addEventListener('play', stopSlice); $('outAudio').addEventListener('play', stopSlice);
    bindCutView('source'); bindCutView('cutDetail');
    $('cutZoom').onchange = () => { if (ctx.source) ctx.redrawSource(); };
    $('cutLeft').onclick = () => hearSide(-1); $('cutRight').onclick = () => hearSide(1); $('cutStop').onclick = stopSlice;
    $('cutDelete').onclick = () => { const cuts = numbers(); if (chosenCut < 0) return; stopSlice(); cuts.splice(chosenCut, 1); chosenCut = -1; writeCuts(cuts); };
  }
  function render() { if (panel) panel.hidden = !on(); }
  // Checks that there are enough cuts and that all of them keep the required distance.
  function problem() {
    if (!on() || !ctx.source) return '';
    const d = ctx.source.d, cuts = numbers();
    // opts.ends: a cut may lie at 0 and at the end of the source (SFEDIT TWIXT switch times).
    const bad = (t, i, a) => !Number.isFinite(t) || (opts.ends && !i ? t < 0 : tooClose(a[i - 1] ?? 0, t)) || (opts.ends ? t > d + 1e-9 : inc ? tooClose(t, d) : t >= d - gap);
    return cuts.length < (opts.min ?? 1) || cuts.some(bad) ? opts.message || 'Place at least ' + (opts.min > 1 ? opts.min + ' cuts' : 'one cut') + '. Leave ' + spacing + ' between boundaries.' : '';
  }
  // opts.unit(mode): 's' (default), 'samples' (whole frames × channels) or 'frames': the unit CDP reads (SFEDIT SYLLABLES).
  function value(t) {
    const u = opts.unit ? opts.unit(ctx.mode) : 's', src = ctx.source;
    if (u === 's' || !src) return t;
    return Math.round(t * src.rate) * (u === 'samples' ? src.channels : 1);
  }
  function argument(tables) { tables[file] = numbers().map(value).join('\n') + '\n'; return file; }
  // Each bank slot keeps its own cuts.
  function slotChange(bank, slot, source) {
    const former = bank.find(f => f.bytes === source?.bytes); if (former) former.cuts = $('list').value;
    $('list').value = bank[slot]?.cuts ?? '';
  }
  function sourceReplaced() { $('list').value = ''; }
  // opts.clearOnNewSource: a new WAV in a single-source page starts with no cuts (STUTTER).
  function sourceLoaded(had) { if (had && opts.clearOnNewSource) { $('list').value = ''; changed(); } }
  function save() { return {list: $('list').value}; }
  function restore(p) { $('list').value = p.list ?? ''; }
  return {mountSource, render, drawSource, ...(opts.early ? {earlyProblem: problem} : {problem}), argument, slotChange, sourceReplaced, sourceLoaded, save, restore, numbers};
};

// ---------------------------------------------------------------- MODULE: Source regions (start–end pairs on the waveform)
// opts: {modes, file ('/regions.txt'), label, min (regions needed, default 1), format (or format(mode)), unit(mode), overlap, title, hint, init,
// zero (with min 0: no regions writes the argument 0 instead of a file)}.
// format: 'pairs' (one "start end" per line, SFEDIT CUTMANY, EXCISES, MASKS, ZCUTS, ISOLATE 1), 'groups' (several pairs on a
// line; each line is one group, ISOLATE 2), 'timedur' (one "time duration" per line, MANYSIL).
// unit(mode): how CDP reads the times: 's' (seconds, default), 'samples' (sample count, rounded to whole frames × channels)
// or 'frames' (grouped-sample count, e.g. stereo pairs). The editor keeps seconds; the file is written in CDP's unit, and
// the Data files panel shows it. Drag across the waveform to add a region, drag an edge of the selected region to trim
// it, click a region to select it. Unless opts.overlap, regions must be in time order and must not overlap.
CDP.modules.sourceRegions = function (ctx, opts = {}) {
  const file = opts.file || '/regions.txt', min = opts.min ?? 1;
  const fmtOf = () => typeof opts.format === 'function' ? opts.format(ctx.mode) : opts.format || 'pairs';
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  const unit = () => opts.unit ? opts.unit(ctx.mode) : 's';
  // The text is the model, one line per region or per group of regions; comments after ; are ignored when reading.
  let panel = null, text = opts.init || '', selected = -1, gesture = null;
  const lines = () => text.split(/\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).map(l => l.split(/[\s,]+/).map(Number));
  // Regions with their line number; bad marks a line with the wrong number of values.
  function regions() {
    const out = [];
    lines().forEach((v, line) => {
      if (fmtOf() === 'timedur') out.push({line, a: v[0], b: v[0] + v[1], dur: v[1], bad: v.length !== 2});
      else for (let i = 0; i < v.length; i += 2) out.push({line, a: v[i], b: v[i + 1], bad: v.length % 2 !== 0 || (fmtOf() === 'pairs' && v.length !== 2)});
    });
    return out;
  }
  // Writes a changed list back as text and refreshes the page.
  function writeText(list) {
    const byLine = [];
    for (const r of list) (byLine[r.line] ||= []).push(fmtOf() === 'timedur' ? fmt(r.a, 6) + ' ' + fmt(r.b - r.a, 6) : fmt(r.a, 6) + ' ' + fmt(r.b, 6));
    text = byLine.filter(Boolean).map(l => l.join('  ')).join('\n'); if ($('regionText')) $('regionText').value = text;
    ctx.markChanged(); ctx.update(); ctx.redrawSource(); show();
  }
  // Checks each region (complete, inside the source, in order) with a message that names the region.
  function problem() {
    if (!on()) return '';
    const list = regions(), d = ctx.source?.d;
    if (list.length < min) return opts.message || 'Drag on the waveform to add ' + (min > 1 ? 'at least ' + min + ' regions' : 'a region') + ' (' + opts.label + ').';
    for (const [i, r] of list.entries()) {
      if (r.bad || !Number.isFinite(r.a) || !Number.isFinite(r.b)) return 'Region ' + (i + 1) + ': enter ' + (fmtOf() === 'timedur' ? 'a time and a duration' : 'a start and an end time') + (fmtOf() === 'groups' ? ' for each region; a line may hold several pairs' : ' on each line') + '.';
      if (r.a < 0 || r.b <= r.a) return 'Region ' + (i + 1) + ': ' + (fmtOf() === 'timedur' ? 'the duration must be above 0' : 'the end must be after the start') + '.';
      if (d !== undefined && fmtOf() !== 'timedur' && r.b > d + 1e-9) return 'Region ' + (i + 1) + ' ends after the end of the source (' + seconds(d) + ').';
      if (d !== undefined && fmtOf() === 'timedur' && r.a > d + 1e-9) return 'Silence ' + (i + 1) + ' starts after the end of the source (' + seconds(d) + ').';
      if (fmtOf() === 'groups') { const prev = list[i - 1]; if (prev && prev.line === r.line && r.a < prev.b) return 'Line ' + (r.line + 1) + ': the pairs on a line must be in time order.'; continue; }
      if (!opts.overlap && i && (fmtOf() === 'timedur' ? r.a <= list[i - 1].a : r.a < list[i - 1].b - 1e-9)) return fmtOf() === 'timedur' ? 'The insertion times must increase (silence ' + (i + 1) + ').' : 'Region ' + (i + 1) + ' must start after region ' + i + ' ends (times in increasing order, no overlaps).';
    }
    if (fmtOf() === 'groups') { const sorted = list.slice().sort((x, y) => x.a - y.a); if (sorted.some((r, i) => i && r.a < sorted[i - 1].b)) return 'Regions must not overlap, also across lines.'; }
    return '';
  }
  // CDP's unit: seconds, samples (whole frames × channels) or grouped samples (frames).
  function value(t) {
    const s = ctx.source, u = unit();
    if (u === 's' || !s) return fmt(t, 6);
    const frames = Math.round(t * s.rate);
    return String(u === 'samples' ? frames * s.channels : frames);
  }
  // The file for CDP, in the unit CDP reads.
  function argument(tables) {
    if (!on()) return null;   // a mode without the file (FOFEX EXTRACT 2)
    if (opts.zero && !regions().length) return '0';   // opts.zero: no regions is written as the word 0 (TWEET, FOFEX exclude)
    const byLine = [];
    for (const r of regions()) (byLine[r.line] ||= []).push(fmtOf() === 'timedur' ? value(r.a) + ' ' + value(r.dur) : value(r.a) + ' ' + value(r.b));
    tables[file] = byLine.filter(Boolean).map(l => l.join(' ')).join('\n') + '\n';
    return file;
  }
  // A file pasted in the Data files panel: CDP's unit back to seconds.
  function loadText(name, pasted) {
    if (name !== file || !on()) return undefined;
    const s = ctx.source, u = unit(), k = u === 's' || !s ? 1 : u === 'samples' ? 1 / (s.rate * s.channels) : 1 / s.rate;
    const rows = pasted.split(/\r?\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).map(l => l.split(/[\s,]+/).map(Number));
    if (!rows.length || rows.some(r => r.some(v => !Number.isFinite(v)))) throw Error('Each line needs numbers only.');
    text = rows.map(r => r.map(v => fmt(v * k, 6)).join(' ')).join('\n'); $('regionText').value = text; selected = -1;
    ctx.redrawSource(); show();
    return rows.length + ' lines';
  }
  // Refreshes the panel: number of regions, the selected region, labels and buttons.
  function show() {
    if (!panel) return;
    panel.hidden = !on();
    const list = regions(), r = list[selected];
    $('regionInfo').textContent = list.length + (list.length === 1 ? ' region' : ' regions') + (r && Number.isFinite(r.b) ? ' · selected ' + (selected + 1) + ': ' + seconds(r.a) + ' to ' + seconds(r.b) + ' (' + seconds(r.b - r.a) + ')' : '') +
      (unit() !== 's' ? ' · the file gives the times as ' + (unit() === 'samples' ? 'sample counts' : 'grouped-sample counts') : '');
    for (const id of ['regionHear', 'regionDelete']) $(id).disabled = !r;
    $('regionLabel').textContent = opts.label + ' (seconds' + (fmtOf() === 'timedur' ? ': time and duration' : ': start and end') + (fmtOf() === 'groups' ? ' pairs; one line per output file)' : ', one per line)');
    $('regionJoin').hidden = fmtOf() !== 'groups'; $('regionJoin').disabled = !r || !selected || list[selected - 1]?.line === r.line;
  }
  // Panel with the text field and buttons. The pointerup handler ends a drag on the waveform: a short movement
  // selects, a longer one adds or trims a region.
  function mountSource(holder) {
    panel = el('div', {id: 'regionPanel', class: 'data-text', hidden: true});
    panel.append(el('p', {html: '<b>' + (opts.title || 'Source regions') + '</b> <span class="subtle">· ' + (opts.hint || 'drag across the waveform to add a region; drag an edge of the selected region to trim it; click a region to select it') + '</span>'}),
      el('label', {}, el('span', {id: 'regionLabel'}), ' ',
        el('textarea', {id: 'regionText', rows: 4, cols: 40, oninput: e => { text = e.target.value; ctx.markChanged(); ctx.update(); ctx.redrawSource(); show(); }})),
      el('div', {class: 'controls'},
        el('button', {id: 'regionHear', onclick: () => { const r = regions()[selected], a = $('sourceAudio'); if (!r) return; a.currentTime = r.a; a.play(); const stop = () => { if (a.currentTime >= r.b) a.pause(); else if (!a.paused) requestAnimationFrame(stop); }; stop(); }}, 'Audition selected'),
        el('button', {id: 'regionJoin', title: 'Put the selected region on the line of the region before it (same output file)', onclick: () => { const list = regions(); list[selected].line = list[selected - 1].line; writeText(list); }}, 'Join to previous line'),
        el('button', {id: 'regionDelete', onclick: () => { const list = regions(); list.splice(selected, 1); selected = -1; writeText(list); }}, 'Delete selected'),
        el('button', {onclick: () => { selected = -1; writeText([]); }}, 'Clear all')),
      el('div', {class: 'subtle', id: 'regionInfo', role: 'status'}));
    holder.append(panel); $('regionText').value = text;
    $('source').addEventListener('pointerup', e => {
      if (!gesture || gesture.id !== e.pointerId) return;
      const g = gesture, t = time(e); gesture = null;
      const list = regions();
      if (Math.abs(t - g.t) < 2 * g.radius && !g.edge) { selected = list.findIndex(r => t >= r.a && t <= r.b); ctx.redrawSource(); show(); return; }
      const [a, b] = bounds(g, t);
      if (g.edge) { list[selected].a = a; list[selected].b = b; }
      else {
        const line = fmtOf() === 'groups' ? lines().length : list.length;
        list.push({line: fmtOf() === 'groups' ? line : 0, a, b}); if (fmtOf() !== 'groups') list.forEach((r, i) => { r.line = i; });
      }
      list.sort((x, y) => x.a - y.a); if (fmtOf() !== 'groups') list.forEach((r, i) => { r.line = i; });
      selected = list.findIndex(r => r.a === a && r.b === b); writeText(list);
    });
  }
  const time = e => { const rect = $('source').getBoundingClientRect(); return clamp((e.clientX - rect.left) / rect.width, 0, 1) * ctx.source.d; };
  // Region edges lie on sample frames.
  const snap = t => Math.round(t * ctx.source.rate) / ctx.source.rate;
  function bounds(g, t) {
    t = snap(t);
    if (g.edge === 'a') return [Math.min(t, g.b), g.b];
    if (g.edge === 'b') return [g.a, Math.max(t, g.a)];
    return [Math.min(t, snap(g.t)), Math.max(t, snap(g.t))];
  }
  // Press on the waveform: near an edge of the selected region it trims, elsewhere it starts a new region. Returning
  // true tells the page that this module has taken the pointer.
  function pointerDown(e) {
    if (!on() || !ctx.source || e.button !== 0) return false;
    const t = time(e), radius = 6 * ctx.source.d / $('source').getBoundingClientRect().width, r = regions()[selected];
    let edge = null;
    if (r) { if (Math.abs(t - r.a) <= radius) edge = 'a'; else if (Math.abs(t - r.b) <= radius) edge = 'b'; }
    gesture = {id: e.pointerId, t, radius, edge, a: r?.a, b: r?.b}; $('source').setPointerCapture(e.pointerId); return true;
  }
  function pointerMove(e) { if (!gesture || gesture.id !== e.pointerId) return false; gesture.preview = bounds(gesture, time(e)); ctx.redrawSource(); return true; }
  function pointerLost(e) { if (!gesture || gesture.id !== e.pointerId) return false; return true; }
  // Draws the regions as bands with their numbers; during a drag also the region being made.
  function drawSource(box) {
    if (!on()) return;
    const d = ctx.source.d, c = box.ctx, x = t => clamp(t / d, 0, 1) * box.w;
    const band = (a, b, active, label) => {
      c.fillStyle = active ? 'rgba(255,177,120,.30)' : 'rgba(154,193,184,.20)'; c.fillRect(x(a), 0, x(b) - x(a), box.h);
      c.fillStyle = active ? '#ffb178' : '#9ac1b8'; for (const p of [x(a), x(b)]) c.fillRect(p - 1, 0, 2, box.h);
      if (label) { c.font = '11px system-ui'; c.fillText(label, x(a) + 3, 12); }
    };
    regions().forEach((r, i) => { if (Number.isFinite(r.a) && Number.isFinite(r.b) && !(gesture?.edge && i === selected)) band(r.a, r.b, i === selected, fmtOf() === 'groups' ? String(r.line + 1) : String(i + 1)); });
    if (gesture?.preview) band(...gesture.preview, true, '');
  }
  return {mountSource, render: show, update: show, drawSource, pointerDown, pointerMove, pointerLost, earlyProblem: problem, argument, loadText,
    regions, save: () => ({regionText: text}), restore(p) { if (typeof p.regionText === 'string') { text = p.regionText; if ($('regionText')) $('regionText').value = text; selected = -1; } }};
};

// ---------------------------------------------------------------- MODULE: File or auxiliary table (plain text)
// opts: {file, label, init, rows, key, modes, activeWhen, flag, inline(text), check(text, ctx)}.
// The optional key names both the module argument and the preset value.
function textFileControls(loadId, saveId) {
  return '<label class="button">Load TXT<input id="' + loadId + '" type="file" accept=".txt,text/plain"></label>' +
    '<button id="' + saveId + '">Save TXT</button>';
}

// Reads a chosen text file. ticket discards a file that arrives after a newer choice; the returned function cancels a
// load that is still running.
function wireTextLoad(input, accept, onError) {
  let ticket = 0;
  input.onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    const request = ++ticket;
    try { const text = await file.text(); if (request === ticket) accept(text); }
    catch (err) { if (request === ticket) onError(err.message); }
  };
  return () => { ticket++; };
}

// Load and Save buttons of a text field.
function wireTextFile(loadId, saveId, accept, exportText, filename, onError) {
  $(saveId).onclick = () => {
    try { download(filename, exportText(), 'text/plain'); }
    catch (err) { onError(err.message); }
  };
  return wireTextLoad($(loadId), accept, onError);
}

// A text area for a data file that has no graphic editor. The text goes to CDP unchanged.
CDP.modules.textFile = function (ctx, opts) {
  const {file, label, init = '', rows = 6, key, modes, flag = '', inline, activeWhen, loadFromPanel} = opts;
  const stateKey = key || 'dataText';
  const suffix = key ? '-' + key : '';
  const active = () => (!modes || modes.includes(ctx.mode)) && (!activeWhen || activeWhen(ctx.state, ctx));
  let panel, input, message, invalidateLoad, shownMode = ctx.mode;
  const fileName = file.split('/').at(-1);
  // opts.initFor(mode): a starting text per mode; an unedited text follows the mode (PSOW SYNTH Hz / MIDI / varibank).
  function followMode() {
    if (!opts.initFor || ctx.mode === shownMode) return;
    if (input.value === opts.initFor(shownMode) && active()) input.value = opts.initFor(ctx.mode);
    if (active()) shownMode = ctx.mode;
  }
  const text = () => input.value;
  function changed() { message.textContent = ''; ctx.markChanged(); ctx.update(); }
  function mount(holder) {
    const loadId = 'loadDataText' + suffix, saveId = 'saveDataText' + suffix;
    input = el('textarea', {id: 'dataText' + suffix, rows, spellcheck: 'false'});
    input.value = opts.initFor ? opts.initFor(ctx.mode) : init;
    input.oninput = () => { invalidateLoad(); changed(); };
    message = el('div', {class: 'msg', role: 'status'});
    panel = el('div', {class: 'data-text'},
      el('label', {for: input.id, text: label}), input,
      el('div', {class: 'controls', html: textFileControls(loadId, saveId)}), message);
    holder.append(panel);
    invalidateLoad = wireTextFile(loadId, saveId,
      value => { input.value = value; changed(); }, text, fileName,
      error => { message.textContent = error; });
  }
  // A file path, or the value itself when opts.inline recognises a single number.
  function argument(tables) {
    if (!active()) return null;
    const raw = text(), literal = inline?.(raw);
    if (literal != null) return flag + literal;
    tables[file] = raw;
    return flag + file;
  }
  function setText(value) { invalidateLoad(); input.value = value; changed(); }
  // opts.check(text, ctx) → message: validation of the text before rendering (SFEDIT JOINSEQ pattern …).
  const problem = () => active() && opts.check ? opts.check(text(), ctx) || '' : '';
  return {mount, update: () => { followMode(); panel.hidden = !active(); }, text, setText, argument, problem, save: () => ({[stateKey]: text()}),
    ...(loadFromPanel ? {loadText(name, value) {
      if (name !== file || !active()) return undefined;
      setText(value);
      return fileName;
    }} : {}),
    restore(preset) {
      if (typeof preset[stateKey] !== 'string') throw Error('Invalid text-file preset.');
      invalidateLoad(); input.value = preset[stateKey]; message.textContent = '';
    }};
};

// ---------------------------------------------------------------- MODULE: Spectrum editor (partial levels, static or at timepoints)
// Edits a partial-level datafile graphically and as text. The text box is the datafile CDP reads; it stays in sync both
// ways: an edit in the graphic rewrites the text, and typed or loaded text redraws the graphic when it can be read.
// File format, timed (NEWSYNTH): lines of "time partial level partial level ...", the same number of pairs on every line,
// times from 0 and increasing, partial numbers ≥ 1 and increasing along each line, signed levels (a negative level
// inverts the phase of that partial). Lines whose first character is ';' are comments; text after ';' at the end of a
// data line is kept as a trailing comment. CDP's reader takes digits, '-' and one '.', no '+' and no exponent.
// Untimed (opts.timed false): one "partial level" pair per line (a fixed spectrum).
// Views: a multislider for one timepoint (one bar per partial, drag up or down to set the level, below the zero line =
// negative level; Add or Remove a partial; type a partial number such as 2.76 to make it inharmonic), presets (saw,
// square / odd partials, formant peak, bell). Timed: a timepoint strip (click to add a timepoint, drag to move it in
// time) and a time × partial heat map below, with values interpolated linearly between timepoints and held after the
// last one, as CDP reads them.
// opts: {key, file, native, label, init, modes, rows, timed (true), firstPartial(ctx) → required first partial number
// or null, partialMin (1), levelRange ([lo, hi], or none for any value), fundamental(ctx, t) → Hz (shows and checks
// the Nyquist limit), rate(ctx) → sample rate, help (extra caption text), unipolar (levels 0 and up only: zero line at
// the bottom, no negative drawing; DISTORT HARMONIC), compact (lower bars and the text behind a “Show the text” click)}
CDP.modules.spectrum = function (ctx, opts) {
  const timed = opts.timed !== false, key = opts.key || 'spectrum', file = opts.file, fileName = file.split('/').at(-1);
  const P = 'spec-' + key + '-';
  const active = () => !opts.modes || opts.modes.includes(ctx.mode);
  const partialMin = opts.partialMin ?? 1, uni = !!opts.unipolar;
  const num = /^-?(?:\d+\.?\d*|\.\d+)$/;
  // ---- model: timepoints [{t, pairs: [[partial, level]], pre: [comment lines], note}] and comment lines after the last one
  let tps = [], tail = [], textError = '', sel = 0, slot = 0, drag = null, view = null, copied = null, frozenRange = 0, panel, input, message, invalidateLoad, frame = 0;
  const n = () => tps[0]?.pairs.length || 0;
  const out = v => { const s = cdpNumber(Number(v.toFixed(5))); return s.replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0'); };
  // Reads the text into timepoints. Errors name the line and say what CDP expects there.
  function parse(src) {
    const list = [], comments = [];
    src.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      if (line.startsWith(';')) { comments.push(raw); return; }
      const cut = line.indexOf(';'), body = (cut < 0 ? line : line.slice(0, cut)).trim(), note = cut < 0 ? '' : line.slice(cut);
      const words = body.split(/\s+/);
      for (const w of words) if (!num.test(w)) throw Error('Line ' + (i + 1) + ': CDP cannot read “' + w + '” as a number (digits, one point and a leading minus only).');
      const v = words.map(Number);
      if (timed) {
        if (v.length < 3 || v.length % 2 === 0) throw Error('Line ' + (i + 1) + ' has ' + v.length + ' numbers: CDP needs a time followed by partial and level pairs.');
        const pairs = []; for (let k = 1; k < v.length; k += 2) pairs.push([v[k], v[k + 1]]);
        list.push({t: v[0], pairs, pre: comments.splice(0), note, line: i + 1});
      } else {
        if (v.length !== 2) throw Error('Line ' + (i + 1) + ' needs one ratio (partial number) and one level.');
        list.push({pair: v, pre: comments.splice(0), note, line: i + 1});
      }
    });
    if (!timed) {
      if (!list.length) throw Error('The file holds no partials.');
      return {tps: [{t: 0, pairs: list.map(r => r.pair), pre: [], notes: list.map(r => r.note), pres: list.map(r => r.pre)}], tail: comments};
    }
    if (!list.length) throw Error('The file holds no timepoints.');
    const count = list[0].pairs.length, bad = list.find(r => r.pairs.length !== count);
    if (bad) throw Error('Line ' + bad.line + ' has ' + bad.pairs.length + ' partials; the first timepoint has ' + count + '. CDP needs the same number on every line.');
    return {tps: list, tail: comments};
  }
  // Writes the model back as text, with the user's comment lines in place.
  function format() {
    if (!timed) {
      const t = tps[0];
      return t.pairs.map(([p, l], i) => [...(t.pres?.[i] || []), out(p) + ' ' + out(l) + (t.notes?.[i] ? ' ' + t.notes[i] : '')].join('\n')).join('\n') + (tail.length ? '\n' + tail.join('\n') : '') + '\n';
    }
    return tps.map(t => [...t.pre, [t.t, ...t.pairs.flat()].map(out).join(' ') + (t.note ? ' ' + t.note : '')].join('\n')).join('\n') + (tail.length ? '\n' + tail.join('\n') : '') + '\n';
  }
  // Typed text: take it over when it can be read, otherwise keep the last readable graphic and remember the error.
  function readText(src) {
    try { const r = parse(src); tps = r.tps; tail = r.tail; textError = ''; sel = Math.min(sel, tps.length - 1); slot = Math.min(slot, n() - 1); $(P + 'same') && ($(P + 'same').checked = sameNumbers()); }
    catch (e) { textError = e.message; }
  }
  // A graphic edit: rewrite the text box from the model.
  function written(status) { input.value = format(); textError = ''; say(status || ''); schedule(); ctx.markChanged(); ctx.update(); }
  function say(text, error) { message.textContent = text; message.className = error ? 'msg' : 'subtle'; }
  // ---- CDP's rules for the file (handle_the_special_data in dev/science/synthesis.c), with the mode's first-partial rule
  function rules() {
    const first = opts.firstPartial?.(ctx) ?? null, lr = opts.levelRange;
    let peak = 0;
    for (const [i, t] of tps.entries()) {
      const where = timed ? 'Timepoint ' + (i + 1) + ' (' + fmt(t.t, 5) + ' s)' : 'Partial list';
      if (timed && i === 0 && t.t !== 0) return 'The first timepoint must be at 0 s.';
      if (timed && i > 0 && !(t.t > tps[i - 1].t)) return where + ': times must increase.';
      for (const [k, [p, l]] of t.pairs.entries()) {
        if (p < partialMin) return where + ': partial ' + (k + 1) + ' is ' + fmt(p, 5) + '; ratios (partial numbers) start at ' + partialMin + '.';
        if (k === 0 && first !== null && p !== first) return where + ': the first partial must be ' + first + ' in this mode.';
        if (k > 0 && !(p > t.pairs[k - 1][0])) return where + ': ratios (partial numbers) must increase (' + fmt(t.pairs[k - 1][0], 5) + ', then ' + fmt(p, 5) + ').';
        if (lr && (l < lr[0] || l > lr[1])) return where + ': levels go from ' + lr[0] + ' to ' + lr[1] + '.';
        peak = Math.max(peak, Math.abs(l));
      }
    }
    if (!(peak > 0)) return 'Every level is zero: CDP needs at least one partial with a level.';
    const sr = opts.rate?.(ctx), nyq = sr / 2;
    if (opts.fundamental && sr > 0) for (const t of tps) {
      const f0 = opts.fundamental(ctx, t.t); if (!(f0 > 0)) continue;
      const hit = t.pairs.find(([p]) => p * f0 >= nyq);
      if (hit) return 'Partial ' + fmt(hit[0], 5) + (timed ? ' at ' + fmt(t.t, 5) + ' s' : '') + ' is at ' + fmt(hit[0] * f0, 2) + ' Hz, above the Nyquist frequency (' + fmt(nyq, 2) + ' Hz).';
    }
    return '';
  }
  function problem() {
    if (!active()) return '';
    const name = 'Spectrum datafile (' + opts.native + '): ', r = textError || rules();
    return r ? name + r : '';
  }
  // ---- values between timepoints: linear in time, held before the first and after the last (incr_sinptr)
  function pairsAt(t) {
    if (t <= tps[0].t || tps.length === 1) return tps[0].pairs.map(p => [...p]);
    const j = tps.findIndex(x => x.t >= t); if (j < 0) return tps.at(-1).pairs.map(p => [...p]);
    const a = tps[j - 1], b = tps[j], f = (t - a.t) / (b.t - a.t);
    return a.pairs.map(([p, l], k) => [p + (b.pairs[k][0] - p) * f, l + (b.pairs[k][1] - l) * f]);
  }
  const sameNumbers = () => tps.every(t => t.pairs.every(([p], k) => p === tps[0].pairs[k][0]));
  // Ranges of the displays: highest level, time span, and the level at the top of the bars.
  const peakLevel = () => Math.max(0, ...tps.flatMap(t => t.pairs.map(([, l]) => Math.abs(l))));
  const span = () => Math.max(ctx.duration || 0, tps.at(-1)?.t || 0, .001);
  const levelSpan = () => opts.levelRange ? Math.max(Math.abs(opts.levelRange[0]), Math.abs(opts.levelRange[1])) : Math.max(1, Math.ceil(peakLevel() * 4 - 1e-9) / 4);
  // ---- presets: partial numbers and levels for one timepoint
  const PRESETS = {
    saw: c => Array.from({length: c}, (_, i) => [i + 1, 1 / (i + 1)]),
    odd: c => Array.from({length: c}, (_, i) => [2 * i + 1, 1 / (2 * i + 1)]),
    formant: c => { const centre = Math.max(2, Math.round(c * .4)), width = Math.max(1, c / 6); return Array.from({length: c}, (_, i) => [i + 1, Math.max(.02, Math.exp(-(((i + 1 - centre) / width) ** 2)))]); },
    bell: () => [[1, 1], [2.76, .6], [5.4, .4], [8.93, .3], [13.34, .2], [18.64, .1]]
  };
  const r4 = v => Number(v.toFixed(4));
  // A new partial list on one timepoint: the other timepoints take the same partial numbers and keep the level of
  // a partial they already have with that number (otherwise 0), so the pair count stays equal on every line.
  function applyPairs(pairs) {
    pairs = pairs.map(([p, l]) => [r4(p), r4(l)]);
    for (const [i, t] of tps.entries()) {
      if (i === sel) { t.pairs = pairs.map(p => [...p]); continue; }
      t.pairs = pairs.map(([p]) => [p, t.pairs.find(q => Math.abs(q[0] - p) < 1e-9)?.[1] ?? 0]);
    }
    if (!timed) tps[0].notes = tps[0].pres = null;
    slot = Math.min(slot, n() - 1);
  }
  function example() {   // 12 harmonics, five timepoints over 8 s: saw, odd partials, a formant peak, a high peak, saw
    const c = 12, saw = PRESETS.saw(c), lv = [saw.map(p => p[1]), PRESETS.odd(6).reduce((a, [p, l]) => { a[p - 1] = l; return a; }, Array(c).fill(0)),
      PRESETS.formant(c).map(p => p[1]), saw.map((_, i) => r4(Math.exp(-(((i + 1 - 9) / 2) ** 2)))), saw.map(p => p[1])];
    return lv.map((levels, i) => ({t: i * 2, pairs: saw.map(([p], k) => [p, r4(levels[k])]), pre: [], note: ''}));
  }
  // ---- geometry
  const PAD = {l: 38, r: 12, t: 8, b: 18};
  // Position of the bars. frozenRange keeps the vertical scale still during a drag.
  function barGeom(w, h) { const iw = w - PAD.l - PAD.r, ih = h - PAD.t - PAD.b, sw = iw / Math.max(1, n()); return {iw, ih, sw, x: k => PAD.l + (k + .5) * sw, y: l => uni ? PAD.t + ih - l / (frozenRange || levelSpan()) * ih : PAD.t + ih / 2 - l / (frozenRange || levelSpan()) * ih / 2}; }
  const point = (canvas, e) => { const b = canvas.getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; };
  // ---- drawing
  function schedule() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); }
  function draw() {
    if (!panel || panel.hidden) return;
    drawBars(); if (timed) { drawStrip(); drawHeat(); }
    refreshControls();
  }
  // Bars: one per partial at the selected timepoint, or at the viewed time between two timepoints. Red marks partials
  // at or above the Nyquist frequency or out of order.
  function drawBars() {
    const box = surface(P + 'bars'); if (!box || !tps.length) return; const {ctx: c, w, h} = box, g = barGeom(w, h), R = frozenRange || levelSpan();
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9fb3ad';
    for (const v of uni ? [R, R / 2, 0] : [R, R / 2, 0, -R / 2, -R]) { const y = g.y(v); line(c, PAD.l, y, w - PAD.r, y, v ? '#2c4a4d' : '#7f9c97', v ? 1 : 1.5); c.fillText(fmt(v, 3), 2, y + 3); }
    // view: a time between timepoints, shown read-only with the values CDP interpolates there
    const t = view === null ? tps[sel] : {t: view, pairs: pairsAt(view)}, sr = opts.rate?.(ctx), f0 = opts.fundamental?.(ctx, t.t), nyq = sr / 2, every = Math.ceil(n() / Math.max(1, Math.floor(g.iw / 34)));
    for (const [k, [p, l]] of t.pairs.entries()) {
      const x = g.x(k), bw = Math.max(2, Math.min(28, g.sw * .7)), y0 = g.y(0), y = clamp(g.y(l), PAD.t, h - PAD.b), on = k === slot && view === null;
      const over = f0 > 0 && sr > 0 && p * f0 >= nyq, bad = (k > 0 && !(p > t.pairs[k - 1][0])) || p < partialMin;
      c.fillStyle = over || bad ? '#e07a6a' : l < 0 ? (on ? '#ffd0a8' : '#ffb178') : (on ? '#d8ffff' : '#9cc5d6');
      c.globalAlpha = view === null ? 1 : .6; c.fillRect(x - bw / 2, Math.min(y, y0), bw, Math.max(1, Math.abs(y - y0))); c.globalAlpha = 1;
      if (on) { c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.strokeRect(x - bw / 2 - 1.5, Math.min(y, y0) - 1.5, bw + 3, Math.max(1, Math.abs(y - y0)) + 3); }
      if (k % every === 0 || on) { c.fillStyle = on ? '#ffffff' : Number.isInteger(p) ? '#9fb3ad' : '#ffd27a'; c.textAlign = 'center'; c.fillText(fmt(p, 3), x, h - 5); c.textAlign = 'left'; }
    }
    let caption = (view !== null ? 'Read-only view at ' + fmt(view, 4) + ' s: the spectrum CDP interpolates between timepoints. Click a timepoint (◆) to edit it. ' : '') +
      'Bars: level of each partial' + (timed && view === null ? ' at timepoint ' + (sel + 1) + ' (' + fmt(t.t, 4) + ' s)' : '') + (uni ? '. Levels from 0 up (no negative levels). Yellow numbers: inharmonic partials.' : '. Below the zero line: negative level (phase inverted). Yellow numbers: inharmonic partials.');
    if (f0 > 0 && sr > 0) caption += ' Fundamental ' + fmt(f0, 3) + ' Hz: the Nyquist frequency (' + fmt(nyq, 1) + ' Hz) is partial ' + fmt(nyq / f0, 2) + '; red bars are above it.';
    if (opts.help) caption += ' ' + opts.help;
    $(P + 'barInfo').textContent = caption;
  }
  // Timepoint strip: a diamond per timepoint, the timeline cursor, and the viewed time. The part after the output
  // duration is shaded.
  function drawStrip() {
    const box = surface(P + 'strip'); if (!box) return; const {ctx: c, w, h} = box, S = span(), x = t => PAD.l + t / S * (w - PAD.l - PAD.r);
    c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h); line(c, PAD.l, h / 2, w - PAD.r, h / 2, '#9ea99d');
    if (ctx.duration > 0) { const xd = x(ctx.duration); c.fillStyle = '#d6dbcf'; c.fillRect(xd, 0, w - PAD.r - xd, h); }
    c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50625b'; c.fillText('time', 2, h / 2 + 3);
    if (ctx.curves) { const xc = x(ctx.curves.cursor); line(c, xc, 0, xc, h, '#b96341', 1.5); }
    for (const [i, t] of tps.entries()) {
      const px = x(t.t), on = i === sel && view === null;
      c.fillStyle = on ? '#172e31' : '#416957'; c.beginPath(); c.moveTo(px, h / 2 - (on ? 9 : 7)); c.lineTo(px + (on ? 7 : 5), h / 2); c.lineTo(px, h / 2 + (on ? 9 : 7)); c.lineTo(px - (on ? 7 : 5), h / 2); c.closePath(); c.fill();
      if (on || tps.length < 16) { c.fillStyle = '#172e31'; c.textAlign = 'center'; c.fillText(fmt(t.t, 3), px, h - 2); c.textAlign = 'left'; }
    }
    if (view !== null) { const xv = x(view); line(c, xv, 0, xv, h, '#356981', 2); c.fillStyle = '#356981'; c.fillText(fmt(view, 3) + ' s', xv + 4, 10); }
  }
  // Heat map: level of every partial over time. The image is computed at one pixel per screen point and then placed.
  function drawHeat() {
    const box = surface(P + 'heat'); if (!box) return; const {ctx: c, w, h} = box, S = span(), iw = Math.max(1, Math.round(w - PAD.l - PAD.r)), ih = Math.max(1, Math.round(h - PAD.t - PAD.b)), rows = n(), peak = peakLevel() || 1;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    const img = c.createImageData(iw, ih), bg = [23, 46, 49], pos = [156, 197, 214], neg = [255, 177, 120];
    for (let px = 0; px < iw; px++) {
      const levels = pairsAt((px + .5) / iw * S).map(p => p[1]);
      for (let py = 0; py < ih; py++) {
        const k = Math.min(rows - 1, Math.floor((ih - 1 - py) / ih * rows)), v = levels[k] / peak, a = Math.sqrt(Math.min(1, Math.abs(v))), ink = v < 0 ? neg : pos, o = (py * iw + px) * 4;
        img.data[o] = bg[0] + (ink[0] - bg[0]) * a; img.data[o + 1] = bg[1] + (ink[1] - bg[1]) * a; img.data[o + 2] = bg[2] + (ink[2] - bg[2]) * a; img.data[o + 3] = 255;
      }
    }
    // putImageData ignores the canvas transform: place it in device pixels through a scratch canvas.
    const tmp = document.createElement('canvas'); tmp.width = iw; tmp.height = ih; tmp.getContext('2d').putImageData(img, 0, 0);
    c.imageSmoothingEnabled = false; c.drawImage(tmp, PAD.l, PAD.t, iw, ih);
    const x = t => PAD.l + t / S * iw;
    for (const [i, t] of tps.entries()) line(c, x(t.t), PAD.t, x(t.t), PAD.t + ih, i === sel && view === null ? '#ffffff' : '#ffffff55', i === sel && view === null ? 1.5 : 1);
    if (view !== null) line(c, x(view), PAD.t, x(view), PAD.t + ih, '#d8ffff', 2);
    if (ctx.curves) line(c, x(ctx.curves.cursor), PAD.t, x(ctx.curves.cursor), PAD.t + ih, '#b96341', 1.5);
    const k = slot, yk = PAD.t + ih - (k + .5) / rows * ih; c.fillStyle = '#d8ffff'; c.fillRect(PAD.l - 5, yk - 1, 4, 2);
    c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9fb3ad';
    const step = Math.ceil(rows / Math.max(1, Math.floor(ih / 12)));
    if (!curveOn()) for (let r = 0; r < rows; r += step) c.fillText(fmt(tps[sel].pairs[r][0], 2), 2, PAD.t + ih - (r + .5) / rows * ih + 3);
    c.fillText('0 s', PAD.l, h - 5); c.textAlign = 'right'; c.fillText(fmt(S, 3) + ' s', w - PAD.r, h - 5); c.textAlign = 'left';
    if (curveOn()) drawCurve(c, x, ih);
  }
  // ---- experimental: the selected partial's number over time, drawn over the heat map with its own vertical scale.
  // Faint lines: the partials below and above it, which bound it at every timepoint. A dot per timepoint, draggable.
  const curveOn = () => timed && $(P + 'curve')?.checked;
  // Vertical range of the ratio curve: the selected partial and its neighbours, with a margin. It stays fixed during
  // a drag.
  function curveRange() {
    if (drag?.range) return drag.range;
    const k = slot, vals = tps.flatMap(t => [t.pairs[k][0], t.pairs[k - 1]?.[0] ?? partialMin, t.pairs[k + 1]?.[0] ?? t.pairs[k][0] + 1]);
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * .06 || .5; return [Math.max(0, lo - pad), hi + pad];
  }
  function drawCurve(c, x, ih) {
    const [lo, hi] = curveRange(), y = v => PAD.t + (1 - (v - lo) / (hi - lo)) * ih, k = slot;
    const trace = (col, ink, width) => { if (col < 0 || col >= n()) return; c.beginPath(); tps.forEach((t, i) => { const px = x(t.t), py = y(t.pairs[col][0]); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.lineTo(x(span()), y(tps.at(-1).pairs[col][0])); c.strokeStyle = ink; c.lineWidth = width; c.stroke(); };
    c.save(); c.fillStyle = '#172e31aa'; c.fillRect(PAD.l, PAD.t, x(span()) - PAD.l, ih);
    trace(k - 1, '#ffffff66', 1); trace(k + 1, '#ffffff66', 1); trace(k, '#ffd27a', 2);
    for (const [i, t] of tps.entries()) { c.fillStyle = i === sel && view === null ? '#ffffff' : '#ffd27a'; c.beginPath(); c.arc(x(t.t), y(t.pairs[k][0]), 4.5, 0, 7); c.fill(); }
    c.fillStyle = '#ffd27a'; c.font = '10px ui-monospace,monospace'; c.textAlign = 'right';
    c.fillText('partial ' + (k + 1) + ' ratio · ' + fmt(hi, 3), x(span()) - 3, PAD.t + 10); c.fillText(fmt(lo, 3), x(span()) - 3, PAD.t + ih - 3); c.textAlign = 'left'; c.restore();
  }
  // The timepoint whose dot is under the pointer, or −1.
  function curveHit(pt) {
    const iw = pt.w - PAD.l - PAD.r, ih = pt.h - PAD.t - PAD.b, S = span(), [lo, hi] = curveRange();
    let best = -1, dist = 9;
    for (const [i, t] of tps.entries()) { const d = Math.hypot(PAD.l + t.t / S * iw - pt.x, PAD.t + (1 - (t.pairs[slot][0] - lo) / (hi - lo)) * ih - pt.y); if (d < dist) { dist = d; best = i; } }
    return best;
  }
  // Refreshes the fields beside the graphics. A field that has the focus is left alone while the user types.
  function refreshControls() {
    const viewing = view !== null, t = viewing ? {t: view, pairs: pairsAt(view)} : tps[sel], pair = t?.pairs[slot]; if (!pair) return;
    for (const id of ['p', 'l', 'add', 'remove', 'apply', 'copyAll', 'dropTp']) if ($(P + id)) $(P + id).disabled = viewing;
    const busy = id => document.activeElement === $(P + id);
    if (!busy('p')) $(P + 'p').value = r4(pair[0]); if (!busy('l')) $(P + 'l').value = r4(pair[1]);
    // partial selector: one entry per bar, "position · partial number"
    const pick = $(P + 'slotPick'), labels = t.pairs.map(([q], k) => 'Partial ' + (k + 1) + ' of ' + n() + ' · ratio ' + fmt(q, 4));
    if (pick.options.length !== n() || [...pick.options].some((o, k) => o.text !== labels[k])) pick.replaceChildren(...labels.map((text, k) => new Option(text, k)));
    if (document.activeElement !== pick) pick.value = String(slot);
    $(P + 'flat').disabled = viewing;
    $(P + 'remove').disabled = viewing || n() < 2;
    if (timed) {
      if (!busy('t')) $(P + 't').value = r4(t.t);
      $(P + 't').disabled = viewing || (sel === 0 && t.t === 0);
      $(P + 'tpName').textContent = viewing ? 'Viewing ' + fmt(view, 4) + ' s (' + tps.length + ' timepoints)' : 'Timepoint ' + (sel + 1) + ' of ' + tps.length;
      $(P + 'dropTp').disabled = viewing || tps.length < 2 || (sel === 0 && t.t === 0);
      $(P + 'clearTps').disabled = tps.length < 2; $(P + 'pasteTp').disabled = !copied;
      $(P + 'dropTp').title = sel === 0 && t.t === 0 ? 'CDP needs a timepoint at 0 s' : 'Remove this timepoint';
    }
    $(P + 'stale').hidden = !textError;
  }
  // ---- edits
  function setLevel(k, l) {
    const R = frozenRange || levelSpan(), lr = opts.levelRange;
    tps[sel].pairs[k][1] = r4(lr ? clamp(l, lr[0], lr[1]) : clamp(l, uni ? 0 : -R, R));
  }
  // A new partial number keeps each line in increasing order. With the same numbers at every timepoint, the bars are
  // re-ordered (the same order on every line); otherwise the number must lie between its neighbours on this timepoint.
  function setPartial(k, p) {
    if (!Number.isFinite(p)) return 'Enter a ratio.';
    p = r4(p);
    if (p < partialMin) return 'Ratios (partial numbers) start at ' + partialMin + '.';
    const here = tps[sel].pairs;
    if (here.some(([q], j) => j !== k && q === p)) return 'Partial ' + fmt(p, 4) + ' is already in the list.';
    if (!$(P + 'same').checked) {
      const lo = here[k - 1]?.[0], hi = here[k + 1]?.[0];
      if ((lo !== undefined && p <= lo) || (hi !== undefined && p >= hi)) return 'At this timepoint partial ' + (k + 1) + ' must lie between ' + (lo === undefined ? partialMin : fmt(lo, 4)) + ' and ' + (hi === undefined ? 'any higher number' : fmt(hi, 4)) + ', because CDP needs increasing ratios on every line. Turn on “Same ratios” to re-order the bars.';
      here[k][0] = p; return '';
    }
    for (const t of tps) t.pairs[k][0] = p;
    const order = here.map((_, j) => j).sort((a, b) => here[a][0] - here[b][0]);
    for (const t of tps) t.pairs = order.map(j => t.pairs[j]);
    const moved = order.indexOf(k); if (moved !== k) { slot = moved; return 'moved'; }
    return '';
  }
  // Add or remove a partial on every timepoint, because CDP needs the same number of partials on each line.
  function addPartial() {
    const k = slot;
    for (const [i, t] of tps.entries()) {
      const here = t.pairs[k][0], next = t.pairs[k + 1]?.[0], p = next === undefined ? Math.floor(here) + 1 : r4((here + next) / 2);
      t.pairs.splice(k + 1, 0, [p, i === sel ? r4((t.pairs[k][1] || .5) / 2) : 0]);
    }
    if (!timed) tps[0].notes = tps[0].pres = null;
    slot = k + 1; written('Partial added after partial ' + (k + 1) + '.');
  }
  function removePartial() {
    if (n() < 2) return;
    for (const t of tps) t.pairs.splice(slot, 1);
    if (!timed) tps[0].notes = tps[0].pres = null;
    slot = Math.min(slot, n() - 1); written('Partial removed.');
  }
  // A new timepoint takes the spectrum interpolated at its time, so adding it does not change the sound.
  function addTimepoint(t) {
    t = r4(clamp(t, 0, span()));
    if (tps.some(x => Math.abs(x.t - t) < 1e-4)) { sel = tps.findIndex(x => Math.abs(x.t - t) < 1e-4); view = null; schedule(); return; }
    const tp = {t, pairs: pairsAt(t).map(([p, l]) => [r4(p), r4(l)]), pre: [], note: ''};
    tps.push(tp); tps.sort((a, b) => a.t - b.t); sel = tps.indexOf(tp); view = null;
    written('Timepoint added at ' + fmt(t, 4) + ' s with the spectrum interpolated there.');
  }
  function moveTimepoint(i, t) {
    if (i === 0 && tps[0].t === 0) return;
    const lo = i > 0 ? tps[i - 1].t + 1e-4 : 0, hi = i < tps.length - 1 ? tps[i + 1].t - 1e-4 : Infinity;
    tps[i].t = r4(clamp(t, lo, hi));
  }
  // ---- mount
  // Builds the panel: timepoint controls and strip, bars, partial fields, presets, heat map, text; then connects the
  // pointer and key handlers.
  function mount(holder) {
    const loadId = P + 'load', saveId = P + 'save';
    const presetOptions = '<option value="">Preset…</option><optgroup label="This timepoint"><option value="saw">Saw: every partial, level 1/n</option><option value="odd">Square: odd partials, level 1/n</option>' +
      '<option value="formant">Formant peak: harmonics with a peak</option><option value="bell">Bell: six inharmonic partials</option></optgroup>' +
      (timed ? '<optgroup label="Whole file"><option value="example">Changing spectrum: 12 partials, 5 timepoints over 8 s</option></optgroup>' : '');
    panel = el('div', {class: 'filterbank spectrum', html:
      '<h3>' + (opts.title || 'Spectrum') + '</h3>' +
      (timed ? '<div class="controls"><b id="' + P + 'tpName" class="mono"></b><label>Time (s) <input id="' + P + 't" type="number" step="any" min="0"></label>' +
        '<button id="' + P + 'prevTp" title="Previous timepoint">◀</button><button id="' + P + 'nextTp" title="Next timepoint">▶</button><button id="' + P + 'dropTp">Remove timepoint</button>' +
        '<button id="' + P + 'copyAll" title="Give every timepoint the levels and ratios of this one">Copy to all timepoints</button>' +
        '<button id="' + P + 'copyTp" title="Copy the spectrum shown in the bars (Ctrl/⌘ + C on the strip, bars or heat map)">Copy spectrum</button>' +
        '<button id="' + P + 'pasteTp" title="Paste into the selected timepoint, or at the viewed time as a new timepoint (Ctrl/⌘ + V)">Paste spectrum</button>' +
        '<button id="' + P + 'clearTps" title="Remove every timepoint except the first (0 s), which keeps its spectrum">Clear timepoints</button></div>' +
        '<canvas id="' + P + 'strip" class="canvas specstrip paper-plot" tabindex="0" aria-label="Timepoints: drag to view, Shift-click to add or remove, drag a timepoint to move it"></canvas>' +
        '<div class="subtle">Timepoints (◆): click one to edit it, drag it to move it. Click or drag anywhere else (here or in the heat map) to view the spectrum CDP interpolates at that time; the view is read-only. Shift-click adds a timepoint (with the spectrum interpolated there), or removes the one you click on. The first timepoint stays at 0 s. Copy spectrum and Paste spectrum (Ctrl/⌘ + C and V after clicking the strip, bars or heat map) copy one spectrum to the selected timepoint, or to a new timepoint at the viewed time. Clear timepoints keeps only the timepoint at 0 s. Shaded: after the output duration. Orange line: timeline cursor; blue line: view.</div>' : '') +
      '<canvas id="' + P + 'bars" class="canvas specbars" tabindex="0" aria-label="Partial levels: drag a bar up or down"' + (opts.compact ? ' style="height:140px"' : '') + '></canvas>' +
      '<div class="subtle" id="' + P + 'barInfo"></div><div class="mono readout" id="' + P + 'read" role="status"></div>' +
      '<div class="controls"><select id="' + P + 'slotPick" aria-label="Partial to edit"></select><label title="CDP calls this the partial number: frequency = ratio × fundamental frequency">Ratio (× f₀) <input id="' + P + 'p" type="number" step="any" min="' + partialMin + '"></label>' +
        '<label>Level <input id="' + P + 'l" type="number" step="any"></label><button id="' + P + 'add">Add partial</button><button id="' + P + 'remove">Remove partial</button>' +
        '<button id="' + P + 'flat" title="Give every partial the level of the selected partial">Flatten levels</button>' +
        (timed ? '<label><input type="checkbox" id="' + P + 'flatOne" checked> only this timepoint</label>' : '') +
        '<label' + (timed ? '' : ' hidden') + '><input type="checkbox" id="' + P + 'same" checked> Same ratios at every timepoint (off: a changed ratio glides between timepoints)</label></div>' +
      '<div class="controls"><select id="' + P + 'preset" aria-label="Spectrum preset">' + presetOptions + '</select><label>Partials <input id="' + P + 'count" type="number" min="1" max="200" step="1" value="12"></label>' +
        '<button id="' + P + 'apply">Apply preset</button></div>' +
      '<p class="subtle">Drag across the bars to draw levels. Option/Alt-drag a bar sideways to change its ratio (one bar width = 1; with Shift = 0.1); it stops just before its neighbours, because CDP needs increasing ratios on every line. Click a bar to select it; ←/→ select, ↑/↓ change its level by 0.01 (Shift: 0.1). Ratio (× f₀) is what CDP calls the partial number: the partial’s frequency divided by the fundamental. Type a ratio such as 2.76 for an inharmonic partial. A preset with a different partial count gives every timepoint the new ratios; partials that a timepoint already had keep their level, new ones start at 0.</p>' +
      (timed ? '<canvas id="' + P + 'heat" class="canvas specheat" tabindex="0" aria-label="Levels over time, one row per partial; click to select the nearest timepoint"></canvas>' +
        '<label class="subtle"><input type="checkbox" id="' + P + 'curve"> Experimental: draw the selected partial’s ratio over time on the heat map (drag a dot up or down to change it at that timepoint; Shift: finer)</label>' +
        '<div class="subtle">Heat map: time across, one row per partial (first partial at the bottom; ratios of the selected timepoint at the left). Blue: positive level, orange: negative, brighter = louder relative to the loudest level in the file (CDP normalises to it). Between timepoints CDP moves partial numbers and levels in a straight line; after the last timepoint it holds them. Click or drag to view the spectrum at that time; click on a timepoint line to edit that timepoint.</div>' : '') +
      '<p class="msg" id="' + P + 'stale" hidden>The text below cannot be read; the graphic shows the last readable version. Correct the text, or edit the graphic to replace the text.</p>'});
    input = el('textarea', {id: 'dataText-' + key, rows: opts.rows || 6, spellcheck: 'false'});
    message = el('div', {class: 'subtle', role: 'status'});
    const textBox = el('div', {class: 'data-text'}, el('label', {for: input.id, text: opts.label}), input,
      el('div', {class: 'controls', html: textFileControls(loadId, saveId)}), message);
    if (opts.compact) { const box = el('details', {}, el('summary', {text: 'Show the ' + (opts.native || 'data') + ' text (load, save, edit)'}), textBox); panel.append(box); }
    else panel.append(textBox);
    holder.append(panel);
    input.value = opts.init || '';
    readText(input.value);
    if (!tps.length) { tps = [{t: 0, pairs: [[1, 1]], pre: [], note: ''}]; }
    input.oninput = () => { invalidateLoad(); readText(input.value); say(''); schedule(); ctx.markChanged(); ctx.update(); };
    invalidateLoad = wireTextFile(loadId, saveId, value => { input.value = value; readText(value); say(textError ? '' : 'Loaded.'); schedule(); ctx.markChanged(); ctx.update(); },
      () => input.value, fileName, error => { say(error, true); });
    // multislider
    // Bars: a press or drag sets levels; Option/Alt-drag changes a ratio; the arrow keys select and adjust.
    const bars = $(P + 'bars');
    const slotAt = pt => clamp(Math.floor((pt.x - PAD.l) / barGeom(pt.w, pt.h).sw), 0, n() - 1);
    const levelAt = pt => { const g = barGeom(pt.w, pt.h); return uni ? (PAD.t + g.ih - pt.y) / g.ih * (frozenRange || levelSpan()) : (PAD.t + g.ih / 2 - pt.y) / (g.ih / 2) * (frozenRange || levelSpan()); };
    bars.onpointerdown = e => {
      if (!tps.length) return; if (view !== null) { say('This is a read-only view at ' + fmt(view, 4) + ' s. Click a timepoint (◆) to edit it, or Shift-click the timeline to add one here.'); return; }
      const pt = point(bars, e);
      // Option/Alt-drag sideways: detune the partial, clamped between its neighbours so every line stays increasing.
      if (e.altKey) { slot = slotAt(pt); drag = {detune: slot, x: pt.x, p: tps[sel].pairs[slot][0], sw: barGeom(pt.w, pt.h).sw}; bars.setPointerCapture(e.pointerId); schedule(); return; }
      frozenRange = levelSpan(); slot = slotAt(pt); drag = {k: slot};
      setLevel(slot, levelAt(pt)); bars.setPointerCapture(e.pointerId); written();
    };
    bars.onpointermove = e => {
      const pt = point(bars, e), k = slotAt(pt), lv = levelAt(pt);
      if (!drag) { const p = (view === null ? tps[sel]?.pairs : pairsAt(view))?.[k]; if (p) $(P + 'read').textContent = 'Partial ' + (k + 1) + ' · ratio ' + fmt(p[0], 4) + ' · level ' + fmt(p[1], 4) + ' · pointer level ' + fmt(lv, 3); return; }
      if (drag.detune !== undefined) {
        const k = drag.detune, step = e.shiftKey ? .1 : 1, want = drag.p + (pt.x - drag.x) / drag.sw * step, lines = $(P + 'same').checked ? tps : [tps[sel]];
        let lo = partialMin, hi = Infinity;
        for (const t of lines) { if (k > 0) lo = Math.max(lo, Math.ceil((t.pairs[k - 1][0] + .001) * 1000 - 1e-6) / 1000); if (k < n() - 1) hi = Math.min(hi, Math.floor((t.pairs[k + 1][0] - .001) * 1000 + 1e-6) / 1000); }
        const v = clamp(Number(want.toFixed(e.shiftKey ? 3 : 2)), lo, hi);   // rounded, then clamped, so it never meets a neighbour
        for (const t of lines) t.pairs[k][0] = v;
        $(P + 'read').textContent = 'Partial ' + (k + 1) + ' · ratio ' + fmt(v, 4) + ' (between ' + fmt(lo - .001, 4) + ' and ' + (hi === Infinity ? '…' : fmt(hi + .001, 4)) + ')'; written(); return;
      }
      // fill the partials between the last and the current pointer position (a fast drag skips bars)
      const a = drag.k, la = tps[sel].pairs[a][1];
      for (let j = Math.min(a, k); j <= Math.max(a, k); j++) setLevel(j, a === k ? lv : la + (lv - la) * (j - a) / (k - a));
      drag.k = k; slot = k; $(P + 'read').textContent = 'Partial ' + (k + 1) + ' · ratio ' + fmt(tps[sel].pairs[k][0], 4) + ' · level ' + fmt(tps[sel].pairs[k][1], 4); written();
    };
    bars.onpointerup = bars.onpointercancel = () => { drag = null; frozenRange = 0; schedule(); };
    bars.onpointerleave = () => { if (!drag) $(P + 'read').textContent = ''; };
    bars.onkeydown = e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { slot = clamp(slot + (e.key === 'ArrowLeft' ? -1 : 1), 0, n() - 1); schedule(); e.preventDefault(); }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && view === null) { setLevel(slot, tps[sel].pairs[slot][1] + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? .1 : .01)); written(); e.preventDefault(); }
    };
    // Fields and buttons for the selected partial, and the presets.
    $(P + 'p').onchange = () => {
      const from = slot, r = setPartial(slot, $(P + 'p').valueAsNumber);
      if (r && r !== 'moved') { say(r, true); $(P + 'p').value = r4(tps[sel].pairs[slot][0]); return; }
      written(r === 'moved' ? 'Bars re-ordered: partial ' + fmt(tps[sel].pairs[slot][0], 4) + ' moved from position ' + (from + 1) + ' to ' + (slot + 1) + ' on every timepoint.' : '');
    };
    $(P + 'slotPick').onchange = () => { slot = clamp(Number($(P + 'slotPick').value), 0, n() - 1); schedule(); };
    $(P + 'flat').onclick = () => {
      const lv = tps[sel].pairs[slot][1], only = !timed || $(P + 'flatOne').checked;
      for (const t of only ? [tps[sel]] : tps) for (const q of t.pairs) q[1] = lv;
      written('Every partial ' + (only ? (timed ? 'at timepoint ' + (sel + 1) : '') : 'at every timepoint') + ' now has level ' + fmt(lv, 4) + '.');
    };
    $(P + 'l').onchange = () => { const v = $(P + 'l').valueAsNumber; if (!Number.isFinite(v)) return; tps[sel].pairs[slot][1] = r4(opts.levelRange ? clamp(v, ...opts.levelRange) : uni ? Math.max(0, v) : v); written(); };
    $(P + 'add').onclick = addPartial; $(P + 'remove').onclick = removePartial;
    $(P + 'apply').onclick = () => {
      const which = $(P + 'preset').value, c = clamp(Math.round($(P + 'count').valueAsNumber) || 12, 1, 200);
      if (!which) { say('Choose a preset.', true); return; }
      if (which === 'example') { tps = example(); tail = []; sel = 0; slot = 0; $(P + 'same').checked = true; written('Example loaded: 12 partials at 0, 2, 4, 6 and 8 s. Set the output duration to 8 s or more to hear all of it.'); return; }
      // Partials below partialMin are left out (DISTORT HARMONIC starts at harmonic 2: the source is harmonic 1).
      const chosen = PRESETS[which](c).filter(([q]) => q >= partialMin), others = tps.length > 1 && chosen.length !== n();
      applyPairs(chosen); if (timed) $(P + 'same').checked = sameNumbers();
      written('Preset applied' + (timed ? ' to timepoint ' + (sel + 1) : '') + (others ? '; the other timepoints now have the same ratios.' : '.'));
    };
    if (timed) {
      $(P + 't').onchange = () => { const v = $(P + 't').valueAsNumber; if (!Number.isFinite(v)) return; const tp = tps[sel]; moveTimepoint(sel, v); sel = tps.indexOf(tp); written(); };
      // ◀ ▶ from a view go to the timepoint before or after the viewed time
      $(P + 'prevTp').onclick = () => { sel = view === null ? Math.max(0, sel - 1) : Math.max(0, tps.findLastIndex(x => x.t < view)); view = null; schedule(); };
      $(P + 'nextTp').onclick = () => { const j = view === null ? sel + 1 : tps.findIndex(x => x.t > view); sel = j < 0 ? tps.length - 1 : Math.min(tps.length - 1, j); view = null; schedule(); };
      // Copy / paste one spectrum: paste replaces the selected timepoint, or makes a new timepoint at the viewed time.
      const copyTp = () => { copied = (view === null ? tps[sel].pairs : pairsAt(view)).map(([p, l]) => [r4(p), r4(l)]); say('Spectrum copied from ' + (view === null ? 'timepoint ' + (sel + 1) : fmt(view, 4) + ' s') + ' (' + copied.length + ' partials).'); schedule(); };
      const pasteTp = () => {
        if (!copied) return;
        if (view !== null) { const t = r4(view), same = tps.findIndex(x => Math.abs(x.t - t) < 1e-4); if (same >= 0) sel = same; else { const tp = {t, pairs: copied.map(p => [...p]), pre: [], note: ''}; tps.push(tp); tps.sort((a, b) => a.t - b.t); sel = tps.indexOf(tp); } view = null; }
        const others = tps.length > 1 && copied.length !== n();
        applyPairs(copied); $(P + 'same').checked = sameNumbers();
        written('Spectrum pasted into timepoint ' + (sel + 1) + ' (' + fmt(tps[sel].t, 4) + ' s)' + (others ? '; the other timepoints now have the same ratios.' : '.'));
      };
      $(P + 'copyTp').onclick = copyTp; $(P + 'pasteTp').onclick = pasteTp;
      for (const c of panel.querySelectorAll('canvas')) c.addEventListener('keydown', e => {
        if (!(e.metaKey || e.ctrlKey) || e.altKey) return; const k = e.key.toLowerCase();
        if (k === 'c') { copyTp(); e.preventDefault(); } else if (k === 'v' && copied) { pasteTp(); e.preventDefault(); }
      });
      $(P + 'clearTps').onclick = () => { if (tps.length < 2) return; const keep = tps[0]; keep.pre = tps.flatMap(x => x.pre); tps = [keep]; sel = 0; view = null; written('Timepoints cleared: only the one at ' + fmt(keep.t, 4) + ' s is left, with its spectrum.'); };
      $(P + 'dropTp').onclick = () => { if (tps.length < 2 || (sel === 0 && tps[0].t === 0)) return; const gone = tps.splice(sel, 1)[0]; if (gone.pre.length) (tps[sel] || {pre: tail}).pre.unshift(...gone.pre); sel = Math.min(sel, tps.length - 1); written('Timepoint removed.'); };
      $(P + 'copyAll').onclick = () => { const src = tps[sel].pairs; for (const t of tps) t.pairs = src.map(p => [...p]); $(P + 'same').checked = true; written('Every timepoint now has the spectrum of timepoint ' + (sel + 1) + '.'); };
      const strip = $(P + 'strip'), tOf = pt => (pt.x - PAD.l) / (pt.w - PAD.l - PAD.r) * span();
      strip.onpointerdown = e => {
        const pt = point(strip, e), S = span(), xs = t => PAD.l + t / S * (pt.w - PAD.l - PAD.r);
        let best = -1, dist = 9; for (const [i, t] of tps.entries()) { const d = Math.abs(xs(t.t) - pt.x); if (d < dist) { dist = d; best = i; } }
        if (e.shiftKey) {   // Shift-click: add a timepoint, or remove the one under the pointer
          if (best < 0) { addTimepoint(tOf(pt)); return; }
          if (best === 0 && tps[0].t === 0) { say('The timepoint at 0 s stays: CDP needs it.', true); return; }
          const gone = tps.splice(best, 1)[0]; if (gone.pre.length) (tps[best] || {pre: tail}).pre.unshift(...gone.pre);
          sel = Math.min(best, tps.length - 1); view = null; written('Timepoint at ' + fmt(gone.t, 4) + ' s removed.'); return;
        }
        if (best < 0) { view = clamp(tOf(pt), 0, S); drag = {scrub: true, S}; strip.setPointerCapture(e.pointerId); schedule(); return; }
        sel = best; view = null; drag = {tp: tps[best], S}; strip.setPointerCapture(e.pointerId); schedule();
      };
      strip.onpointermove = e => {
        if (!drag) return; const pt = point(strip, e), t = (pt.x - PAD.l) / (pt.w - PAD.l - PAD.r) * drag.S;
        if (drag.scrub) { view = clamp(t, 0, drag.S); schedule(); return; }
        if (!drag.tp) return; moveTimepoint(tps.indexOf(drag.tp), t); written();
      };
      strip.onpointerup = strip.onpointercancel = () => { drag = null; schedule(); };
      strip.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { (e.key === 'ArrowLeft' ? $(P + 'prevTp') : $(P + 'nextTp')).onclick(); e.preventDefault(); } };
      const heat = $(P + 'heat');
      // Click on a timepoint line edits that timepoint; click or drag elsewhere views the interpolated spectrum.
      heat.onpointerdown = e => {
        if (curveOn()) {
          const pt = point(heat, e), i = curveHit(pt);
          if (i >= 0) {
            if ($(P + 'same').checked) { $(P + 'same').checked = false; say('“Same ratios” is now off, so each timepoint can have its own ratio for this partial.'); }
            sel = i; view = null; drag = {curve: i, y: pt.y, p: tps[i].pairs[slot][0], range: curveRange(), ih: pt.h - PAD.t - PAD.b}; heat.setPointerCapture(e.pointerId); schedule(); return;
          }
          // with the curve on, clicks away from its dots only view or select a timepoint; the selected partial stays
          const keep = slot; heatDown(e); slot = keep; schedule(); return;
        }
        heatDown(e);
      };
      function heatDown(e) {
        const pt = point(heat, e), iw = pt.w - PAD.l - PAD.r, S = span(), t = clamp((pt.x - PAD.l) / iw, 0, 1) * S;
        let best = 0; for (const [i, x] of tps.entries()) if (Math.abs(x.t - t) < Math.abs(tps[best].t - t)) best = i;
        const ih = pt.h - PAD.t - PAD.b; slot = clamp(Math.floor((PAD.t + ih - pt.y) / ih * n()), 0, n() - 1);
        if (Math.abs(tps[best].t - t) / S * iw <= 5) { sel = best; view = null; } else { view = t; drag = {scrub: true, S}; heat.setPointerCapture(e.pointerId); }
        schedule();
      }
      heat.onpointerup = heat.onpointercancel = () => { if (drag?.scrub || drag?.curve !== undefined) { drag = null; schedule(); } };
      heat.onpointermove = e => {
        if (drag?.curve !== undefined) {   // drag a dot: that timepoint's number, between its neighbours there (Shift: ten times finer)
          const pt = point(heat, e), [lo, hi] = drag.range, t = tps[drag.curve], k = slot;
          const want = drag.p + (drag.y - pt.y) / drag.ih * (hi - lo) * (e.shiftKey ? .1 : 1);
          const a = k > 0 ? Math.ceil((t.pairs[k - 1][0] + .001) * 1000 - 1e-6) / 1000 : partialMin, b = k < n() - 1 ? Math.floor((t.pairs[k + 1][0] - .001) * 1000 + 1e-6) / 1000 : Infinity;
          t.pairs[k][0] = clamp(Number(want.toFixed(3)), a, b);
          $(P + 'read').textContent = 'Timepoint ' + (drag.curve + 1) + ' (' + fmt(t.t, 4) + ' s) · partial ' + (k + 1) + ' · ratio ' + fmt(t.pairs[k][0], 4) + ' (between ' + fmt(a - .001, 4) + ' and ' + (b === Infinity ? '…' : fmt(b + .001, 4)) + ')'; written(); return;
        }
        if (drag?.scrub) { const pt = point(heat, e); view = clamp((pt.x - PAD.l) / (pt.w - PAD.l - PAD.r), 0, 1) * drag.S; schedule(); }
        const pt = point(heat, e), iw = pt.w - PAD.l - PAD.r, ih = pt.h - PAD.t - PAD.b, t = clamp((pt.x - PAD.l) / iw, 0, 1) * span(), k = clamp(Math.floor((PAD.t + ih - pt.y) / ih * n()), 0, n() - 1), p = pairsAt(t)[k];
        $(P + 'read').textContent = fmt(t, 4) + ' s · partial ' + (k + 1) + ' · ratio ' + fmt(p[0], 4) + ' · level ' + fmt(p[1], 4);
      };
      heat.onpointerleave = () => { $(P + 'read').textContent = ''; };
      $(P + 'curve').onchange = schedule;
    }
    $(P + 'same').checked = sameNumbers();
    for (const c of panel.querySelectorAll('canvas')) new ResizeObserver(schedule).observe(c);
  }
  // The datafile is the text exactly as shown.
  function argument(tables) { if (!active()) return null; tables[file] = input.value; return file; }
  // loadText(name, text): the Data files panel loads a pasted datafile into the editor; returns a status line.
  function loadText(name, src) {
    if (name !== file) return null;
    parse(src); input.value = src; readText(src); say(''); schedule();
    return timed ? tps.length + ' timepoints, ' + n() + ' partials' : n() + ' partials';
  }
  // Output duration changed with “stretch”: timepoint times scale with the curves (the output clock).
  function timeStretch(ratio) {
    if (!timed || !active() || textError || !(ratio > 0) || tps.length < 2) return;
    for (const t of tps) t.t = r4(t.t * ratio);
    if (view !== null) view *= ratio;
    written('Timepoints rescaled with the output duration (× ' + fmt(ratio, 4) + ').');
  }
  return {mount, problem, argument, loadText, text: () => input.value, timeStretch, timeBound: () => timed && active() && !textError && tps.length > 1,
    update: () => { panel.hidden = !active(); schedule(); }, render: schedule, laneOverlay: schedule,
    save: () => ({[key]: input.value}),
    restore(preset) {
      if (typeof preset[key] !== 'string') throw Error('Invalid ' + opts.native + ' preset text.');
      invalidateLoad(); input.value = preset[key]; say(''); readText(input.value); schedule();
    },
    get timepoints() { return tps; }, pairsAt};
};

// ---------------------------------------------------------------- MODULE: Analysis files
// CDP .ana uses float32 WAVE with sfif properties. PVOC-EX uses the PVOC GUID and an 80-byte fmt chunk.
// sourceFile: CDP.analysisSource adds a single analysis-file input through the ordinary source shell.
const PVOCEX_GUID = [0xc2, 0xb9, 0x12, 0x83, 0x6e, 0x2e, 0xd4, 0x11, 0xa8, 0x24, 0xde, 0x5b, 0x96, 0xc3, 0xab, 0x21];
// Reads the header of an analysis file: channels, FFT size, window, hop, frame count and rate. The frames themselves
// are not converted.
function parseAnalysis(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = at => view.getUint16(at, true), u32 = at => view.getUint32(at, true);
  const tag = at => String.fromCharCode(...bytes.subarray(at, at + 4));
  const incompatible = () => Error('Choose a CDP analysis file (.ana or .pvx).');
  if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw incompatible();
  let fmtAt, fmtSize, dataAt, dataBytes;
  const properties = new Map(), decode = new TextDecoder();
  // Walk the chunks. CDP keeps its analysis properties in a note inside a LIST chunk, as name and value lines; each
  // value is eight hexadecimal digits, least significant byte first.
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = u32(at + 4), start = at + 8, end = start + size;
    if (end > bytes.length) throw Error('The analysis file ends inside a RIFF chunk.');
    if (tag(at) === 'fmt ') { fmtAt = start; fmtSize = size; }
    if (tag(at) === 'data') { dataAt = start; dataBytes = size; }
    if (tag(at) === 'LIST' && size >= 4 && tag(start) === 'adtl') {
      for (let p = start + 4; p + 8 <= end;) {
        const length = u32(p + 4), limit = p + 8 + length;
        if (limit > end) break;
        if (tag(p) === 'note' && length >= 4 && tag(p + 8) === 'sfif') {
          const lines = decode.decode(bytes.subarray(p + 12, limit)).split('\n');
          for (let i = 0; i + 1 < lines.length; i += 2) {
            const hex = lines[i + 1];
            if (!/^[\da-f]{8}$/i.test(hex)) continue;
            const value = new Uint8Array(hex.match(/../g).map(s => parseInt(s, 16)));
            properties.set(lines[i], new DataView(value.buffer).getUint32(0, true));
          }
        }
        p = limit + (length % 2);
      }
    }
    at = end + (size % 2);
  }
  if (fmtAt === undefined || fmtSize < 16 || dataBytes === undefined) throw incompatible();
  const pc = Array.from(bytes.subarray(fmtAt + 24, fmtAt + 40));
  const pvx = fmtSize >= 80 && u16(fmtAt) === 65534 &&
    pc.every((v, i) => v === PVOCEX_GUID[i]);
  // PVOC-EX has its data in the format chunk; a CDP .ana has it in the properties. A CDP file with a "blocksize"
  // holds single values instead of amplitude and frequency pairs.
  let rate, channels, bins, width, hop, window, originalSampleType, paired = true;
  if (pvx) {
    rate = u32(fmtAt + 4); channels = u16(fmtAt + 2);
    bins = u32(fmtAt + 56); width = u32(fmtAt + 68) * channels;
    hop = u32(fmtAt + 64); window = u32(fmtAt + 60);
    originalSampleType = u16(fmtAt + 52);
    if (u16(fmtAt + 48) !== 0 || u16(fmtAt + 50) !== 0 || width !== bins * 8 * channels) {
      throw Error('Choose an amplitude/frequency float32 PVOC-EX file.');
    }
  } else {
    const kind = u16(fmtAt) === 65534 && fmtSize >= 40 ? u16(fmtAt + 24) : u16(fmtAt);
    if (kind !== 3 || u16(fmtAt + 14) !== 32) throw incompatible();
    rate = properties.get('original sample rate'); channels = 1;
    originalSampleType = properties.get('original sampsize');
    const blockSize = properties.get('blocksize');
    paired = !blockSize;
    bins = blockSize || u16(fmtAt + 2) / 2;
    width = bins * (paired ? 8 : 4);
    hop = properties.get('decfactor'); window = properties.get('analwinlen');
  }
  if (!rate || !hop || !window || !Number.isInteger(bins) || bins < 2 || !channels || !width) throw incompatible();
  if (!dataBytes || dataBytes % width) throw Error('The analysis file contains no complete frames or has a truncated frame.');
  const frames = dataBytes / width, frameRate = rate / hop;
  // The original sound's sample type as CDP numbers it in a .ana (sfsys.h): 0 = 16 bit, 1 = float, 2 = 8, 3 = 32, 4 = 24 bit.
  const sampleCode = !pvx ? originalSampleType : originalSampleType === 3 ? 1 : ({8: 2, 24: 4, 32: 3})[u16(fmtAt + 14)] ?? 0;
  return {bytes, dataAt, dataBytes, sampleCode, ext: pvx ? 'pvx' : 'ana', paired, rate, channels, bins, points: 2 * (bins - 1), window, hop, originalSampleType, frames, frameRate, d: frames / frameRate};
}
// One line that describes an analysis file to the user.
function analysisSummary(a) {
  return (a.ext === 'pvx' ? 'PVOC-EX' : a.paired ? 'CDP analysis' : 'CDP value data') + ' · ' +
    a.points + ' FFT points · ' + a.bins + ' analysis channels · ' + a.frames + ' frames · ' + seconds(a.d) + ' · ' +
    a.window + ' sample window · ' + a.hop + ' sample hop · ' + a.rate + ' Hz source';
}
// The same frames in the other container. CDP writes identical frames to .ana and .pvx (float32 amplitude and frequency
// pairs), so only the header is new; it equals the header CDP itself writes. A .ana holds at most 8192 points (BLUR-002).
function convertAnalysis(a, ext) {
  if (a.ext === ext) return a.bytes;
  if (!a.paired || a.channels !== 1) throw Error('Only mono amplitude/frequency analysis can be converted.');
  if (ext === 'ana' && a.points > 8192) throw Error('A CDP .ana file holds at most 8192 FFT points.');
  const frames = a.bytes.subarray(a.dataAt, a.dataAt + a.dataBytes), chunks = [], ascii = t => new TextEncoder().encode(t);
  // block writes one fixed-size part; chunk adds a RIFF chunk with its length.
  const block = (size, fill) => { const b = new Uint8Array(size); fill(new DataView(b.buffer)); return b; };
  const chunk = (id, body) => chunks.push(ascii(id), block(4, v => v.setUint32(0, body.length, true)), body);
  // Header of a .pvx.
  if (ext === 'pvx') {
    const bits = ({1: 32, 2: 8, 3: 32, 4: 24})[a.sampleCode] ?? 16;
    chunk('fmt ', block(80, v => {
      [65534, 1].forEach((x, i) => v.setUint16(i * 2, x, true));
      v.setUint32(4, a.rate, true); v.setUint32(8, a.rate * 4, true);
      [4, bits, 62, bits].forEach((x, i) => v.setUint16(12 + i * 2, x, true));
      PVOCEX_GUID.forEach((x, i) => v.setUint8(24 + i, x));
      v.setUint32(40, 1, true); v.setUint32(44, 32, true);                          // version, size of the PVOC-EX fields
      v.setUint16(52, a.sampleCode === 1 ? 3 : 1, true); v.setUint16(54, 2, true);   // source format, window type as CDP writes it
      [a.bins, a.window, a.hop, a.bins * 8].forEach((x, i) => v.setUint32(56 + i * 4, x, true));
      v.setFloat32(72, a.frameRate, true);
    }));
  // Header of a .ana, with the property note CDP looks for.
  } else {
    const rate = Math.trunc(a.frameRate), width = a.bins * 8;
    const hex = (set, x) => Array.from(block(4, v => v[set](0, x, true)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const note = [['original sampsize', hex('setUint32', a.sampleCode ?? 0)], ['original sample rate', hex('setUint32', a.rate)],
      ['arate', hex('setFloat32', a.frameRate)], ['analwinlen', hex('setUint32', a.window)], ['decfactor', hex('setUint32', a.hop)],
      ['DATE', hex('setUint32', Math.floor(Date.now() / 1000))]].map(p => p.join('\n') + '\n').join('');
    chunk('fmt ', block(18, v => {
      v.setUint16(0, 3, true); v.setUint16(2, a.bins * 2, true); v.setUint32(4, rate, true); v.setUint32(8, rate * width, true);
      v.setUint16(12, width, true); v.setUint16(14, 32, true);
    }));
    chunk('LIST', block(2016, v => {   // CDP reserves this size for the properties and pads it with line feeds
      const b = new Uint8Array(v.buffer); b.fill(10); b.set(ascii('adtlnote')); v.setUint32(8, 2004, true); b.set(ascii('sfif' + note), 12);
    }));
  }
  // The frames are copied unchanged, then the RIFF header is put in front.
  chunk('data', frames);
  const size = chunks.reduce((n, c) => n + c.length, 12), out = new Uint8Array(size);
  out.set(ascii('RIFF')); new DataView(out.buffer).setUint32(4, size - 8, true); out.set(ascii('WAVE'), 8);
  chunks.reduce((at, c) => { out.set(c, at); return at + c.length; }, 12);
  return out;
}
CDP.convertAnalysis = convertAnalysis;
// sourceFile record for an ordinary analysis input: button texts, reader, summary and the path used in the command.
CDP.analysisSource = {
  label: 'Load analysis file', prompt: 'Load a .ana or .pvx file', accept: '.ana,.pvx',
  parse(bytes) {
    const analysis = parseAnalysis(bytes);
    if (!analysis.paired) throw Error('Load amplitude/frequency analysis from PVOC ANAL mode 1.');
    if (analysis.channels !== 1) throw Error('Load mono analysis. Use one analysis file per source channel.');
    return analysis;
  },
  summary: analysisSummary, path: file => '/in.' + file.ext
};

// ---------------------------------------------------------------- MODULE: WAV as a spectral source
// A spectral page takes a mono WAV wherever it takes a native file: the page runs the CDP programs that make that file.
//   CDP.wavInput(source, kind) → the same sourceFile, which also accepts a WAV. CDP.analysisSource.wav is the usual one.
//   CDP.wavAnalysis.slot(ctx, {…}) → the same for a second input with its own Load button (pitch data, formants …).
// kind: analysis (.ana), pitch (.frq), formants (.for), oneform (one formant frame) or envelope (window loudness, .evl).
// The page must load the engines the kind needs; without them wavInput returns the source unchanged.
// The Source section shows the two pvoc anal settings (-c, -o). A second input always takes the settings of the source.
// A WAV is told from a native file by its content: CDP also writes pitch and formant files with the extension .wav.
const WAV_KINDS = {
  analysis: {ext: 'ana', steps: []},
  pitch: {ext: 'frq', steps: [['repitch', a => ['getpitch', '1', a.path, '/tone.ana', '/out.frq'], 'repitch getpitch 1']]},
  envelope: {ext: 'evl', steps: [['repitch', a => ['analenv', a.path, '/out.evl'], 'repitch analenv']]},
  formants: {ext: 'for', steps: [['formants', a => ['get', a.path, '/out.for', '-f' + Math.min(4, Math.floor((a.bins - 1) / 2))], 'formants get -f4']]},
};
WAV_KINDS.oneform = {ext: 'for', steps: [...WAV_KINDS.formants.steps,
  ['oneform', a => ['get', '/in.for', '/out.for', cdpNumber(a.d / 2)], 'oneform get (middle of the sound)']]};
const wavOrigins = new WeakMap();   // file made on the page → {name, bytes, kind, points, overlap, text} of its WAV
// available: are the engines for this kind loaded? origin: the WAV a file was made from. isSound: is this a sound and
// not a native spectral file?
CDP.wavAnalysis = {
  points: 1024, overlap: 3,
  available: kind => ['pvoc', ...WAV_KINDS[kind].steps.map(s => s[0])].every(n => window.CDP_ENGINE?.[n + '.wasm']),
  origin: bytes => wavOrigins.get(bytes) || null,
  isSound(bytes) {
    if (bytes.length < 44) return false;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), latin = new TextDecoder('latin1');
    const tag = at => latin.decode(bytes.subarray(at, at + 4));
    if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return false;
    for (let at = 12; at + 8 <= bytes.length;) {
      const size = v.getUint32(at + 4, true), body = bytes.subarray(at + 8, at + 8 + size);
      if (tag(at) === 'fmt ' && size >= 80 && PVOCEX_GUID.every((x, i) => body[24 + i] === x)) return false;
      if (tag(at) === 'LIST' && /\n?(original sample rate|analwinlen|is an? [a-z ]+|window size)\n[\da-f]{8}/i.test(latin.decode(body))) return false;
      at += 8 + size + size % 2;
    }
    return true;
  },
  // The pvoc anal settings behind a loaded native file, for a second input that must match it.
  settingsOf(source) {
    const points = 2 * (source.bins - 1), overlap = Math.log2(points / source.hop);
    if (!(points >= 2) || ![1, 2, 3, 4].includes(overlap)) throw Error('The source has analysis settings that pvoc anal cannot repeat for a WAV. Load a native file.');
    return {points, overlap, ext: source.ext};
  },
  // Makes the native file: runs pvoc anal, then the further programs of the kind, each in its own run, and remembers
  // the WAV and settings.
  async make(kind, wave, name, settings = CDP.wavAnalysis) {
    if (!CDP.wavAnalysis.available(kind)) throw Error('This page cannot analyse a WAV. Load a native file.');
    if (parseWave(wave).channels !== 1) throw Error('Load a mono WAV: pvoc anal analyses one channel.');
    const {points, overlap} = settings, flags = ['-c' + points, ...(overlap === 3 ? [] : ['-o' + overlap])];
    let ext = settings.ext === 'pvx' || points > 8192 ? 'pvx' : 'ana', path = '/in.wav', bytes = wave;
    const run = async (program, argv, out) => {
      bytes = (await CDP.batch([program], [argv], {[path]: bytes}, null, {outPattern: '^out\\.' + out + '$'}).done)[0].bytes; path = '/in.' + out;
    };
    await run('pvoc', ['anal', '1', path, '/out.' + ext, ...flags], ext);
    const {bins, d} = parseAnalysis(bytes);
    for (const [program, argv] of WAV_KINDS[kind].steps) await run(program, argv({path, bins, d}), ext = WAV_KINDS[kind].ext);
    wavOrigins.set(bytes, {name, bytes: wave, kind, points, overlap,
      text: ['pvoc anal 1 ' + flags.join(' '), ...WAV_KINDS[kind].steps.map(s => s[2])].join(', then ')});
    return {bytes, name: name.replace(/\.wave?$/i, '') + '.' + ext};
  },
  // A file made from a WAV must be made again when the source has other analysis settings.
  stale(bytes, source) {
    const o = wavOrigins.get(bytes); if (!o || !source) return false;
    const s = CDP.wavAnalysis.settingsOf(source);
    return s.points !== o.points || s.overlap !== o.overlap;
  },
  // CDP refuses inputs whose headers name different sample types of the original sounds (16 and 24 bit), although every
  // analysis holds float32 frames. Files made from a WAV on the page take the type of the first native file, or of file 1.
  // files: [{bytes, sampleCode or originalSampleType, ext}] → the bytes to give to CDP. A native file is never changed.
  sameType(files) {
    const code = f => f.sampleCode ?? f.originalSampleType, first = files.find(f => !wavOrigins.has(f.bytes)) || files[0];
    return files.map(f => {
      const want = code(first);
      if (!wavOrigins.has(f.bytes) || want === undefined || code(f) === undefined || code(f) === want) return f.bytes;
      const out = f.bytes.slice(), v = new DataView(out.buffer);
      if (f.ext === 'pvx') {   // pvoc anal puts the fmt chunk first, at byte 12
        const bits = ({1: 32, 2: 8, 3: 32, 4: 24})[want] ?? 16;
        v.setUint16(34, bits, true); v.setUint16(38, bits, true); v.setUint16(72, want === 1 ? 3 : 1, true);
      } else {
        const head = new TextDecoder('latin1').decode(out), at = head.indexOf('original sampsize\n');
        if (at >= 0) out.set(new TextEncoder().encode(want.toString(16).padStart(2, '0') + '000000'), at + 18);
      }
      return out;
    });
  },
  // A second input with its own Load button. parse(bytes) reads the native file; use(info, name) stores it; say(text) shows
  // its state. auto: when the source itself was made from a WAV, this input is made from the same WAV without a second load.
  slot(ctx, {kind, parse, use, say, auto = false}) {
    // current is the file in use, mainWav the WAV behind the page's source, pending a text that blocks the render
    // while an analysis runs.
    let request = 0, pending = '', current = null, mainWav = null;
    async function take(job, busy, note = '') {
      const n = ++request; if (busy) { pending = busy; say(busy); ctx.update(); }
      try {
        const {bytes, name} = await job(), info = parse(bytes);
        if (n !== request) return;
        current = bytes; use(info, name); say(name + note); pending = ''; ctx.markChanged(); ctx.update();
      } catch (e) { if (n === request) { pending = ''; say(e.message); ctx.update(); } }
    }
    const busy = name => 'Analysing ' + name + '…', made = ' · made from the WAV: ' + WAV_KINDS[kind].steps.map(s => s[2]).join(', then ');
    const settings = () => ctx.source ? CDP.wavAnalysis.settingsOf(ctx.source) : undefined;
    return {
      load: file => take(async () => {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!CDP.wavAnalysis.isSound(bytes)) return {bytes, name: file.name};
        say(busy(file.name));
        return CDP.wavAnalysis.make(kind, bytes, file.name, settings());
      }),
      // After a new source: remake this input from the same WAV when auto is set, clear it when it came from the
      // former WAV, or analyse it again when the settings no longer match.
      sourceLoaded() {
        const o = wavOrigins.get(ctx.source.bytes), wav = o?.bytes || null, fresh = wav !== mainWav; mainWav = wav;
        if (auto && fresh && wav) return take(() => CDP.wavAnalysis.make(kind, wav, o.name, settings()), busy(o.name), made);
        const own = current && wavOrigins.get(current);
        if (auto && fresh && !wav && own) { request++; current = null; pending = ''; use(null, ''); say('Choose a file.'); ctx.markChanged(); ctx.update(); return; }
        if (!own) return;
        try { if (!CDP.wavAnalysis.stale(current, ctx.source)) return; } catch (e) { say(e.message); return; }
        take(() => CDP.wavAnalysis.make(kind, own.bytes, own.name, settings()), busy(own.name), auto ? made : '');
      },
      get pending() { return pending; }
    };
  }
};
// Turns a sourceFile into one that also takes a WAV. convert runs before parse in the page's loadSource.
CDP.wavInput = (source, kind, label = source.label.replace(/^Load (native |binary )?/, 'Load WAV or ')) => !CDP.wavAnalysis.available(kind) ? source : {
  ...source, label, wavKind: kind,
  prompt: 'Load a mono WAV (' + ['pvoc anal 1', ...WAV_KINDS[kind].steps.map(s => s[2])].join(', then ') + '), or ' + source.prompt.replace(/^Load /, ''),
  accept: ['.wav', '.wave', ...source.accept.split(',').filter(x => x !== '.wav')].join(','),
  converting: (name, bytes) => CDP.wavAnalysis.isSound(bytes) ? 'Analysing ' + name + '…' : '',
  convert: async (bytes, name) => CDP.wavAnalysis.isSound(bytes) ? CDP.wavAnalysis.make(kind, bytes, name) : {bytes, name}
};
CDP.analysisSource.wav = CDP.wavInput(CDP.analysisSource, 'analysis');

// ---------------------------------------------------------------- MODULE: Binary pitch file
// opts: {assetPath}. The loaded pitch bytes are staged as a second input alongside the analysis.
// A source made from a WAV gets its pitch data from the same WAV.
CDP.modules.specBarePitch = (ctx, opts) => {
  // slot does the loading and, for a WAV source, the analysis; this module only stores the parsed pitch data and adds
  // it to the input files.
  let pitch, status;
  const slot = CDP.wavAnalysis.slot(ctx, {kind: 'pitch', auto: true, say: text => { status.textContent = text; }, use: info => { pitch = info; },
    parse(bytes) {
      if (!bytes.length) throw Error('The pitch file is empty.');
      const data = CDP_PITCH_DATA.parse(bytes);
      if (data.transposition) throw Error('This is a transposition file. Load binary pitch data from REPITCH GETPITCH mode 1.');
      return data;
    }});
  return {
    mountSource(holder) {
      const label = document.createElement('label');
      label.textContent = 'Binary pitch data (pitchfile, REPITCH GETPITCH mode 1; made here when the source is a WAV) ';
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.id = 'specPitchFile';
      status = document.createElement('span');
      status.setAttribute('role', 'status');
      picker.onchange = () => { if (picker.files[0]) slot.load(picker.files[0]); };
      label.append(picker);
      holder.append(label, status);
    },
    sourceLoaded: slot.sourceLoaded,
    earlyProblem: () => slot.pending || (pitch ? '' : 'Load binary pitch data from REPITCH GETPITCH mode 1.'),
    inputFiles() {
      const [main, second] = CDP.wavAnalysis.sameType([ctx.source, ...(pitch ? [pitch] : [])]);
      const inputs = {[CDP.analysisSource.path(ctx.source)]: main};
      if (pitch) inputs[opts.assetPath || '/pitch.wav'] = second;
      return inputs;
    }
  };
};

// ---------------------------------------------------------------- MODULE: Analysis file result
// Register as key: 'textResult' with textResult: true to use the file result slot. label(mode) names its data.
CDP.modules.analysisResult = (ctx, opts) => {
  // Saving: the file CDP wrote, unchanged, and the same frames in the other container (convertAnalysis).
  // Listening: a page that loads the PVOC engine gets a player. The first Listen or Download WAV resynthesises the result
  // once with pvoc synth; the WAV is kept, so the player replays and seeks it until the next render. The CDP command is unchanged.
  let asset = null, label, info, save, other, listen, player, wavSave, note, wav = null, wavURL = '', synth = null;
  const canListen = () => opts.listen !== false && !!window.CDP_ENGINE?.['pvoc.wasm'];
  const otherExt = () => asset.analysis.ext === 'ana' ? 'pvx' : 'ana', stem = () => asset.name.replace(/\.[^.]+$/, '');
  const soundLength = bytes => { try { return parseWave(bytes, true).d; } catch { return 0; } };
  // Drops the listening copy of the previous result.
  function forget() {
    synth?.cancel(); synth = null; wav = null;
    if (player) { player.pause(); player.removeAttribute('src'); player.load(); player.hidden = true; }
    if (wavURL) URL.revokeObjectURL(wavURL); wavURL = '';
    if (note) note.textContent = '';
  }
  async function resynth() {   // true when the WAV of the current result is ready
    if (!asset || synth) return false;
    if (wav) return true;
    const a = asset, ext = a.analysis.ext, path = '/in.' + ext;
    listen.disabled = wavSave.disabled = true; note.textContent = 'Resynthesising with pvoc synth…';
    try {
      // PVOC-004: -f selects a writable output format for PVOC-EX with float source samples.
      const job = synth = CDP.batch(['pvoc'], [['synth', path, ext === 'pvx' ? '-f/out.wav' : '/out.wav']], {[path]: a.analysis.bytes});
      const bytes = (await job.done)[0].bytes;
      if (asset !== a) return false;
      if (!soundLength(bytes)) throw Error('CDP wrote a WAV without sound' + (a.analysis.frames === 1 ? ': one analysis window is too short to resynthesise.' : '.'));
      wav = bytes; wavURL = blobURL([bytes], 'audio/wav'); player.src = wavURL; player.hidden = false;
      note.textContent = 'pvoc synth ' + a.name + ' · kept until the next render.';
      return true;
    } catch (err) {
      if (!err.cancelled && asset === a) note.textContent = 'pvoc synth failed: ' + err.message;
      return false;
    } finally { if (asset === a) { synth = null; listen.disabled = wavSave.disabled = false; } }
  }
  return {
    // Panel: file information, the two download buttons and, when the PVOC engine is loaded, the player.
    mountResult(holder) {
      label = el('h3', {text: opts.label(ctx.mode)});
      info = el('p', {class: 'subtle', text: 'Analyse a source to see its frame information.'});
      save = el('button', {id: 'analysisSave', text: 'Download analysis file', disabled: true, onclick: () =>
        download(asset.name, asset.analysis.bytes, 'application/octet-stream')});
      other = el('button', {id: 'analysisSaveOther', hidden: true, onclick: () =>
        download(stem() + '.' + otherExt(), convertAnalysis(asset.analysis, otherExt()), 'application/octet-stream')});
      const box = el('div', {}, label, info, el('div', {class: 'controls'}, save, other));
      if (canListen()) {
        listen = el('button', {id: 'analysisListen', type: 'button', text: 'Listen (pvoc synth)', disabled: true, onclick: async () => {
          const kept = !!wav; if (await resynth()) { if (kept) player.currentTime = 0; player.play().catch(() => {}); }
        }});
        wavSave = el('button', {id: 'analysisWav', type: 'button', text: 'Download WAV', disabled: true, onclick: async () => {
          if (await resynth()) download(stem() + '.wav', wav, 'audio/wav');
        }});
        player = el('audio', {id: 'analysisAudio', controls: true, hidden: true});
        note = el('span', {class: 'subtle', role: 'status'});
        box.append(el('div', {class: 'controls'}, listen, wavSave, note), player);
      }
      holder.append(box);
    },
    // After a render: read the header of the new file, name it after the source and offer it in both formats.
    rendered(data) {
      forget();
      const analysis = parseAnalysis(data.out), source = ctx.source.name.replace(/\.[^.]+$/, '');
      asset = {analysis, name: source + '-' + (opts.suffix?.(ctx.mode) || 'analysis') + '.' + analysis.ext};
      label.textContent = opts.label(ctx.mode); info.textContent = analysisSummary(analysis);
      save.disabled = false; save.textContent = 'Download ' + asset.name;
      const tooWide = analysis.ext === 'pvx' && analysis.points > 8192;
      other.hidden = !analysis.paired; other.textContent = 'Download as .' + otherExt(); other.disabled = tooWide;
      other.title = tooWide ? 'A CDP .ana file holds at most 8192 FFT points.' : 'The same frames in a ' + (otherExt() === 'pvx' ? 'PVOC-EX' : 'CDP analysis') + ' file';
      if (listen) listen.disabled = wavSave.disabled = !analysis.paired;   // PVOC-003: value files cannot be resynthesised
      return 'Rendered · ' + analysis.frames + ' frames';
    },
    hasData: () => asset !== null,
    get bytes() { return asset?.analysis.bytes; },
    get analysis() { return asset?.analysis; },
    get wav() { return wav; }
  };
};

// ---------------------------------------------------------------- MODULE: Formant reference
// opts: {source: parser, label, missing, check(formants, primary)}. Stages the envelope at /in2.for.
// kind: what a WAV is turned into here ('formants', or 'oneform' for one frame).
CDP.modules.formantReference = (ctx, opts) => {
  let envelope, status;
  const slot = CDP.wavAnalysis.slot(ctx, {kind: opts.kind || 'formants', say: text => { status.textContent = text; },
    use: info => { envelope = info; }, parse: opts.source.parse});
  const madeHere = () => [envelope, ctx.source].some(f => CDP.wavAnalysis.origin(f.bytes));
  return {
    mountSource(holder) {
      const picker = el('input', {id: 'formantReference', type: 'file', accept: opts.source.accept});
      status = el('span', {role: 'status'});
      holder.append(el('div', {class: 'controls'},
        el('label', {for: picker.id}, opts.label), picker, status));
      picker.onchange = async () => {
        const file = picker.files[0];
        if (!file) return;
        picker.value = '';
        const before = envelope; await slot.load(file);
        if (envelope !== before) status.textContent = file.name + ' · ' + opts.source.summary(envelope);
      };
    },
    sourceLoaded: slot.sourceLoaded,
    // The sample type of a file made from a WAV is set to match (CDP.wavAnalysis.sameType), so it is not compared.
    // The envelope must match the source (opts.check): same window size, same number of bands and so on.
    earlyProblem: () => slot.pending || (envelope ? opts.check(ctx.source && madeHere() ? {...envelope, originalSampleType: ctx.source.originalSampleType} : envelope, ctx.source) : opts.missing),
    inputFiles() {
      if (!ctx.source) return {};
      const [main, second] = CDP.wavAnalysis.sameType([ctx.source, ...(envelope ? [envelope] : [])]);
      const inputs = {[opts.mainPath?.(ctx.source) || CDP.analysisSource.path(ctx.source)]: main};
      if (envelope) inputs['/in2.for'] = second;
      return inputs;
    }
  };
};

// ---------------------------------------------------------------- MODULE: Formant display
// opts: {suffix} names the native pseudo-WAV download. Display one waveform across the
// source analysis duration and show CDP's INFO lines when SEE prints the band centres.
CDP.modules.formantDisplay = (ctx, opts) => {
  let result, plot, caption, messages, save;
  // The file is drawn as a waveform, because that is how CDP writes formant data for viewing.
  function draw() {
    const box = surface(plot);
    if (!box) return;
    box.ctx.fillStyle = '#283334';
    box.ctx.fillRect(0, 0, box.w, box.h);
    if (result) waveform(box, result.view);
  }
  return {
    mountResult(holder) {
      plot = el('canvas', {class: 'canvas wave', role: 'img', 'aria-label': 'Formant pseudo-waveform'});
      messages = el('pre', {class: 'subtle', hidden: true, style: 'white-space:pre-wrap'});
      caption = el('p', {class: 'subtle', text: 'CDP writes a pseudo-WAV for visual inspection.'});
      save = el('button', {text: 'Download data WAV', disabled: true, onclick: () =>
        download(result.name, result.bytes, 'audio/wav')});
      holder.append(plot, messages, caption, save);
      new ResizeObserver(draw).observe(plot);
    },
    rendered(data) {
      const {d, frames, name} = ctx.source;
      result = {bytes: data.out, name: name.replace(/\.[^.]+$/, '') + '-' + opts.suffix + '.wav', view: parseWave(data.out)};
      caption.textContent = '0 s to ' + seconds(d) + ' of source analysis · inspection only.';
      messages.textContent = (data.stdout || '').split(/[\r\n]+/).filter(line => line.startsWith('INFO:')).join('\n');
      messages.hidden = !messages.textContent;
      save.disabled = false;
      draw();
      return 'Rendered · ' + frames + ' analysis frames';
    },
    hasData: () => !!result,
    get bytes() { return result?.bytes; }
  };
};

// ---------------------------------------------------------------- Files passed between pages
// Every "Open in …" button hands one package to the page it opens: the files with their real names and exact bytes, the
// place each one takes there, and which file refers to which (archive/working-papers/design-notes/page-package-design.md).
//   files:    [{id, name, type, bytes, refs?: {name as written in the text: file id}, madeBy?: {key, mode, preset, inputs}}]
//   inputs:   [{slot, file}]: slot 'source' (Source player), 'mixfile' (maquette) or the path of a datafile ('/times.txt')
//   settings: {parameter id: value, or the whole curve of a curve parameter}, for values both pages must share
//   missing:  names of files the target needs and the first page does not have
// Rule: a package carries everything the first page has that the target needs. The user never loads a file twice.
const PACKAGE_TYPES = ['sound', 'ambisonic', 'analysis', 'pitch', 'transposition', 'formants', 'mixfile', 'mixfile-multichannel', 'breakpoints', 'times', 'soundlist', 'text'];
const PACKAGE_AGE = 24 * 3600000, PACKAGE_COUNT = 10;   // what the browser keeps, so that a reload finds its files again
function packageStore(mode, use) {   // one IndexedDB transaction; resolves with the value `use` returns through its callback
  return new Promise((ok, no) => {
    const open = indexedDB.open('cdp-packages', 1); let value;
    open.onupgradeneeded = () => open.result.createObjectStore('packages');
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const db = open.result, t = db.transaction('packages', mode);
      t.oncomplete = () => { db.close(); ok(value); };
      t.onabort = () => { db.close(); no(t.error || Error('browser storage failed')); };
      use(t.objectStore('packages'), v => { value = v; });
    };
  });
}
CDP.package = {
  // The page's own name, as its index entry shows it.
  pageTitle: () => document.title.replace(/\s*·\s*CDP Toolbox\s*$/, ''),
  // The sound behind a source: the source itself, or the WAV a spectral page analysed; null when only an analysis was loaded.
  soundOf: source => !source ? null : source.samples ? {name: source.name, bytes: source.bytes} : CDP.wavAnalysis.origin(source.bytes),
  // Builds and checks a package: every file has a unique id, a name, bytes and a known type, and every reference
  // points to a file in the package.
  make({from = {}, to, files, inputs, settings = {}, missing = []}) {
    const ids = new Set(files.map(f => f.id));
    if (ids.size !== files.length) throw Error('Two files in the package share an id.');
    for (const f of files) {
      if (!f.name || !(f.bytes instanceof Uint8Array)) throw Error('A file in the package has no name or no content.');
      if (!PACKAGE_TYPES.includes(f.type)) throw Error('Unknown file type ' + f.type + '.');
      for (const id of Object.values(f.refs || {})) if (!ids.has(id)) throw Error(f.name + ' refers to a file that is not in the package.');
    }
    for (const i of inputs) if (!ids.has(i.file)) throw Error('The package has no file for ' + i.slot + '.');
    const made = Date.now();
    return {format: 'cdp-package', version: 1, id: made + '-' + Math.random().toString(36).slice(2, 10), made,
      from: {title: CDP.package.pageTitle(), ...from}, to, inputs, settings, missing,
      // A view into a larger buffer is copied, or the whole buffer would be stored with it.
      files: files.map(f => ({...f, bytes: f.bytes.byteLength === f.bytes.buffer.byteLength ? f.bytes : f.bytes.slice()}))};
  },
  // Opens the page with the package. Resolves with '' or the reason it failed. The tab opens first, inside the click
  // (Safari can block a tab opened after a wait); the new page then waits for its package.
  async send(pkg) {
    const tab = window.open(pkg.to.page + '?package=' + pkg.id, '_blank');
    if (!tab) return 'The browser blocked the new tab. Allow pop-ups for this page, then try again.';
    try {
      // Store the package; packages that are too old, or beyond the number kept, are deleted in the same transaction.
      await packageStore('readwrite', store => {
        const keys = store.getAllKeys();
        keys.onsuccess = () => {
          const old = keys.result.sort((a, b) => parseInt(b, 10) - parseInt(a, 10)).filter((k, i) => i >= PACKAGE_COUNT - 1 || Date.now() - parseInt(k, 10) > PACKAGE_AGE);
          for (const k of old) store.delete(k);
          store.put(pkg, pkg.id);
        };
      });
      return '';
    } catch (e) { tab.close(); return 'The files could not be handed over (' + (e?.message || 'browser storage failed') + ').'; }
  },
  // send, with the outcome written into `box`. When it fails, the same files are offered as a ZIP.
  async open(pkg, box, done) {
    const failed = await CDP.package.send(pkg);
    box.textContent = failed || done || '';
    if (failed) box.append(' ', el('button', {class: 'packageZip', text: 'Download the files (ZIP)', onclick: () => download(pkg.files[0].name.replace(/\.[^.]*$/, '') + '.zip', CDP.package.zip(pkg), 'application/zip')}));
    return !failed;
  },
  zip(pkg) {   // a file that others refer to takes the name they use for it
    const names = new Map(pkg.files.flatMap(f => Object.entries(f.refs || {}).map(([name, id]) => [id, name])));
    return zipFiles(Object.fromEntries(pkg.files.map(f => [names.get(f.id) || f.name, f.bytes])));
  },
  // The package with this id; null when it does not arrive within 15 s. It stays stored, so a reload finds it again.
  async take(id) {
    for (const until = Date.now() + 15000; ; await new Promise(ok => setTimeout(ok, 100))) {
      const p = await packageStore('readonly', (store, done) => { const g = store.get(id); g.onsuccess = () => done(g.result || null); });
      if (p && (p.format !== 'cdp-package' || p.version !== 1)) throw Error('this page cannot read this kind of package');
      if (p || Date.now() > until) return p;
    }
  }
};
// ---------------------------------------------------------------- MODULE: Text result
// opts: {label, name, summary(text), userbank, set, modes, from, openIn: [{label, page, file, mode, type, sound, settings, convert}]}.
// The worker returns a text file as its first output (all of them with set). openIn: buttons that hand the shown file to
// another page's editor (CDP.package), with the sound it was made from. type: the kind of text (default 'text'). sound: false
// when the target takes no sound. settings: ids of parameters the target must share. convert(text, source) → {name, text}:
// the file in the form the target reads. The package holds the sound and settings of the render, not later changes.
CDP.modules.textResult = function (ctx, opts) {
  let text = null, preview, save, box, openMsg, made = null;
  // Panel with the text, the save buttons, a menu when there are several files, and the "Open in …" buttons.
  function mountResult(holder) {
    preview = el('pre', {id: 'textOut', class: 'textresult', text: 'Render to see the file CDP writes.'});
    save = el('button', {id: 'textSave', text: 'Save text file', disabled: true,
      onclick: () => download(opts.set ? files[Number(menu.value) || 0].name : opts.name || 'cdp-output.txt', text, 'text/plain')});
    const buttons = el('div', {class: 'controls'}, save);
    if (opts.set) {
      menu = el('select', {id: 'textFile', onchange: () => show(Number(menu.value))}); buttons.prepend(el('label', {hidden: true}, 'File ', menu));
      buttons.append(el('button', {id: 'textZip', hidden: true, text: 'Download all as ZIP', onclick: () => downloadAll(zipName(ctx, ctx.key || 'files'), files)}));
    }
    if (opts.userbank) {
      buttons.append(el('button', {id: 'textUserbank', disabled: true, text: 'Save as USERBANK datafile (level 1 per band)',
        onclick: () => download((opts.name || 'bank').replace(/\.txt$/, '') + '-userbank.txt',
          text.split(/\r?\n/).filter(line => line.trim()).map(line => line.trim() + ' 1').join('\n') + '\n', 'text/plain')}));
    }
    for (const o of opts.openIn || []) buttons.append(el('button', {class: 'openIn', disabled: true, text: o.label, onclick: () => {
      const name = opts.set ? files[Number(menu.value) || 0].name : opts.name || 'out.txt';
      CDP.package.open(packageFor(o, name), openMsg, 'Opened in a new tab.');
    }}));
    box = el('div', {}, el('h3', {text: opts.label || 'Text file written by CDP'}), preview, buttons);
    if (opts.openIn) box.append(openMsg = el('div', {class: 'subtle openMsg', role: 'status'}));
    holder.append(box);
  }
  // The package for one "Open in …" button, made from the state at the time of the render.
  function packageFor(o, name) {
    const {source, preset} = made, sound = o.sound === false ? null : CDP.package.soundOf(source), needsSound = o.sound !== false && source && !sound;
    const out = o.convert ? o.convert(text, source) : {name, text};
    const files = [{id: 'f1', name: out.name, type: o.type || 'text', bytes: new TextEncoder().encode(out.text), madeBy: {key: ctx.key, mode: preset.mode, preset, inputs: sound ? ['f2'] : []}}];
    if (sound) files.push({id: 'f2', name: sound.name, type: 'sound', bytes: sound.bytes});
    return CDP.package.make({from: {key: ctx.key, mode: preset.mode, ...(opts.from ? {title: opts.from} : {})}, to: {page: o.page, mode: o.mode ?? null}, files,
      inputs: [...(sound ? [{slot: 'source', file: 'f2'}] : []), {slot: o.file, file: 'f1'}],
      settings: Object.fromEntries((o.settings || []).map(id => [id, preset.automation?.parameters[id] ?? preset.parameters[id]])),
      missing: needsSound ? ['the sound behind ' + source.name] : []});
  }
  // opts.modes: the modes that write a text file (the other modes write a sound).
  const update = () => { if (box && opts.modes) box.hidden = !opts.modes.includes(ctx.mode); };
  // opts.set: the process writes several text files (all outputs matching outPattern); a menu picks the one shown.
  let files = [], menu = null;
  function show(i) { const f = files[i]; text = new TextDecoder().decode(f.bytes); preview.textContent = text || '(empty file)'; if (opts.set) save.textContent = 'Save ' + f.name; }
  // Takes the files of the render, shows the first one and enables the buttons.
  function rendered(data, source) {
    if (opts.modes && !opts.modes.includes(ctx.mode)) return;   // a sound mode: the Result player shows the render
    if (opts.openIn) made = {source, preset: CDP.page.preset()};
    files = (opts.set ? data.outs.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true})) : [{name: opts.name || 'out.txt', bytes: data.out}]);
    if (menu) { menu.replaceChildren(...files.map((f, i) => new Option(f.name, i))); menu.parentElement.hidden = files.length < 2; $('textZip').hidden = files.length < 2; $('textZip').textContent = 'Download all ' + files.length + ' files as ZIP'; }
    show(0);
    save.disabled = false;
    if ($('textUserbank')) $('textUserbank').disabled = false;
    for (const b of document.querySelectorAll('button.openIn')) b.disabled = false;
    return opts.summary ? opts.summary(text, files) : 'Rendered · ' + text.split(/\r?\n/).filter(line => line.trim()).length + ' lines';
  }
  return {mountResult, rendered, update, get text() { return text; }, files: () => files, hasData: () => text !== null};
};

// ---------------------------------------------------------------- MODULE: Result file set (numbered audio)
// opts: {label}. List all WAVs in numeric filename order, audition and download the selected result.
CDP.modules.numberedWavs = function (ctx, opts) {
  let results = [], menu, panel;
  // A menu of the numbered WAVs; the chosen one goes to the page's result player.
  function mountResult(holder) {
    menu = el('select', {id: 'resultFile', onchange: choose});
    panel = el('div', {class: 'controls', hidden: true}, el('label', {}, (opts.label || 'Result file') + ' ', menu),
      el('button', {id: 'resultZip', text: 'Download all as ZIP', onclick: () => downloadAll(zipName(ctx, ctx.key || 'files'), results)}));
    holder.append(panel);
  }
  function choose() {
    const file = results[Number(menu.value)];
    ctx.showResult(file.bytes, {filename: file.name});
  }
  // Sorts the files by number and shows the first one.
  function rendered({outs}) {
    if (opts.modes && !opts.modes.includes(ctx.mode)) { panel.hidden = true; return; }   // opts.modes: the modes that write a numbered set (MODIFY LOUDNESS 8)
    const stem = name => name.replace(/\.wav$/i, '');   // out.wav before out_001.wav (PSOW CHOP)
    results = outs.slice().sort((a, b) => stem(a.name).localeCompare(stem(b.name), undefined, {numeric: true}));
    menu.replaceChildren(...results.map((file, index) => new Option(file.name, index)));
    panel.hidden = results.length < 2; $('resultZip').textContent = 'Download all ' + results.length + ' files as ZIP'; choose();
    return 'Rendered · ' + results.length + ' WAV ' + (results.length === 1 ? 'file' : 'files');
  }
  return {mountResult, rendered, files: () => results};
};

// ---------------------------------------------------------------- MODULE: Source sequence (ordered bank slots)
// A sequence of bank slot numbers, with repeats, edited as text or step buttons. Moving or removing a bank slot
// renumbers the sequence. opts: {modes, file, label, init, rotate (steps to rotate the written file)}. From Madrid.html.
CDP.modules.sourceSequence = function (ctx, opts) {
  const on = () => opts.modes.includes(ctx.mode);
  const numbers = () => ($('list')?.value || '').trim().split(/\s+/).filter(Boolean).map(Number);
  let orderIndex = -1, previous = '';
  function changed() { ctx.markChanged(); ctx.update(); ctx.redrawSource(); }
  // The sequence is a list of slot numbers in a text field; the step buttons edit the same list.
  function mount(holder) {
    holder.append(el('div', {id: 'orderPanel', hidden: true, html:
      '<label>' + opts.label + ' <input id="list" value="' + (opts.init || '') + '"></label>' +
      '<div id="orderSteps" class="tabs"></div><div class="controls"><button id="addStep">Append selected source</button><button id="earlierStep">Earlier step</button><button id="laterStep">Later step</button><button id="removeStep">Delete step</button><button id="clearList">Clear sequence</button></div>'}));
    $('list').oninput = changed; $('clearList').onclick = () => { $('list').value = ''; changed(); };
    function changeSteps(action) {
      const steps = numbers();
      if (action === 'add') { steps.push(ctx.slot + 1); orderIndex = steps.length - 1; }
      else if (action === 'remove') { steps.splice(orderIndex, 1); orderIndex = Math.min(orderIndex, steps.length - 1); }
      else { const next = orderIndex + action; [steps[next], steps[orderIndex]] = [steps[orderIndex], steps[next]]; orderIndex = next; }
      $('list').value = steps.join(' '); changed();
    }
    for (const [id, action] of [['addStep', 'add'], ['earlierStep', -1], ['laterStep', 1], ['removeStep', 'remove']]) $(id).onclick = () => changeSteps(action);
  }
  // Redraws the steps when the list, the bank or the selection has changed.
  function update() {
    const panel = $('orderPanel'); panel.hidden = !on(); if (panel.hidden) return;
    const steps = numbers(), bank = ctx.bank, slot = ctx.slot, signature = JSON.stringify([steps, bank.map(f => f.name), orderIndex, slot]);
    if (signature === previous) return; previous = signature;
    $('orderSteps').replaceChildren(...steps.map((n, i) => {
      const b = el('button', {text: (i + 1) + '. ' + (bank[n - 1]?.name ?? 'Slot ' + n), 'aria-pressed': String(i === orderIndex)});
      b.onclick = () => { orderIndex = i; update(); }; return b;
    }));
    $('addStep').disabled = !bank[slot]; $('addStep').textContent = 'Append ' + (bank[slot]?.name ?? 'selected source');
    $('earlierStep').disabled = orderIndex <= 0 || orderIndex >= steps.length;
    $('laterStep').disabled = orderIndex < 0 || orderIndex >= steps.length - 1;
    $('removeStep').disabled = orderIndex < 0 || orderIndex >= steps.length;
  }
  function earlyProblem() {
    const a = numbers(), bank = ctx.bank;
    return on() && (bank.length < 2 || !a.length || a.some(v => !Number.isInteger(v) || v < 1 || v > bank.length)) ? 'Load at least two sources and enter valid source slot numbers.' : '';
  }
  // opts.rotate allows for a program that starts reading the sequence at another step than the first.
  function argument(tables) {
    const steps = numbers(), k = (opts.rotate || 0) % Math.max(1, steps.length);
    tables[opts.file] = [...steps.slice(steps.length - k), ...steps.slice(0, steps.length - k)].join('\n') + '\n';
    return opts.file;
  }
  // When a bank slot moves or disappears, the numbers in the sequence follow it.
  function bankMove(from, to) { $('list').value = numbers().map(v => v === from + 1 ? to + 1 : v === to + 1 ? from + 1 : v).join(' '); }
  function bankDrop(index) { $('list').value = numbers().filter(n => n !== index + 1).map(n => n > index + 1 ? n - 1 : n).join(' '); orderIndex = -1; }
  function save() { return {list: $('list').value}; }
  function restore(p) { $('list').value = p.list ?? ''; }
  return {mount, update, earlyProblem, argument, bankMove, bankDrop, save, restore};
};

// ---------------------------------------------------------------- MODULE: Transposition set (ITERLINEF)
// 25 slots, one per semitone from −12 to +12; slot 13 is the reference. CDP picks the file nearest to the
// transposition line (rounded to the semitone) and transposes it by the remainder. Inputs are /in1.wav … /in25.wav.
CDP.modules.transpositionSet = function (ctx, opts = {}) {
  if (opts.generate) return generatedSet(ctx);
  // set holds the 25 files; shown is the slot in the source display.
  const SET_SIZE = 25, REF_SLOT = 12, set = new Array(SET_SIZE).fill(null);
  let shown = REF_SLOT, request = 0;
  const offsetText = i => { const o = i - REF_SLOT; return (o > 0 ? '+' : o < 0 ? '−' : '±') + Math.abs(o) + ' st'; };
  const wavePeak = w => { let p = 0; for (let i = 0; i < w.low.length; i++) p = Math.max(p, -w.low[i], w.high[i]); return p; };
  // Reads a file for a slot. All files must share rate and channels; the peak is kept because CDP refuses a silent
  // file.
  function slotEntry(bytes, name) {
    const wav = parseWave(bytes), other = set.find(Boolean);
    if (other && (other.rate !== wav.rate || other.channels !== wav.channels)) throw Error(name + ': every file in the set must have the same sample rate and channel count (' + other.rate + ' Hz, ' + other.channels + ' ch).');
    return {name, bytes, rate: wav.rate, channels: wav.channels, d: wav.d, peak: wavePeak(wav)};
  }
  function showSetSlot(i) {
    shown = i; const f = set[i];
    if (f) ctx.setSource(f.bytes, 'File ' + (i + 1) + ' (' + offsetText(i) + ') · ' + f.name);
    else ctx.clearSource('File ' + (i + 1) + ' (' + offsetText(i) + ') is empty');
    drawSet();
  }
  // The grid of 25 buttons with name and length, and the summary line.
  function drawSet() {
    $('setGrid').replaceChildren(...set.map((f, i) => {
      const b = el('button', {type: 'button', class: 'slot' + (i === REF_SLOT ? ' ref' : '') + (i === shown ? ' on' : '') + (f ? '' : ' empty'), 'aria-pressed': String(i === shown)},
        el('b', {text: (i + 1) + ' · ' + offsetText(i) + (i === REF_SLOT ? ' · reference' : '')}), el('span', {text: f ? f.name : 'empty'}),
        el('span', {class: 'subtle', text: f ? fmt(f.d, 3) + ' s' + (f.peak === 0 ? ' · silent' : '') : ''}));
      b.onclick = () => showSetSlot(i); return b;
    }));
    const loaded = set.filter(Boolean), ds = loaded.map(f => f.d);
    $('setinfo').textContent = loaded.length + ' of 25 loaded' + (loaded.length ? ' · ' + loaded[0].rate + ' Hz · ' + loaded[0].channels + ' ch · lengths ' + fmt(Math.min(...ds), 3) + '–' + fmt(Math.max(...ds), 3) + ' s' : '');
    $('replaceLabel').firstChild.textContent = 'Replace file ' + (shown + 1) + ' ';
    $('clearSlot').disabled = !set[shown];
  }
  // The page's bank is filled only when the set is complete.
  function setChanged() { ctx.setBank(set.every(Boolean) ? set.slice() : []); drawSet(); ctx.markChanged(); ctx.update(); }
  function problem() {
    const missing = set.map((f, i) => f ? 0 : i + 1).filter(Boolean);
    if (missing.length) return 'Load all 25 files of the transposition set. Missing: ' + (missing.length > 8 ? missing.length + ' files' : 'file' + (missing.length > 1 ? 's ' : ' ') + missing.join(', ')) + '.';
    const silent = set.findIndex(f => f.peak === 0);
    return silent >= 0 ? 'File ' + (silent + 1) + ' is silent. CDP stops with “No significant level in input sound” when any file of the set is silent.' : '';
  }
  // Built-in test set: a plucked harmonic tone at 25 semitone steps around 220 Hz, all the same length.
  function toneWave(semis) {
    const sr = 48000, n = Math.round(.5 * sr), f = 220 * Math.pow(2, semis / 12), data = new Int16Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; data[i] = Math.round(9000 * v * Math.exp(-t / .12) * Math.min(1, i / 96)); }
    const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf), w = (o, s) => { for (let k = 0; k < 4; k++) dv.setUint8(o + k, s.charCodeAt(k)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
    new Int16Array(buf, 44).set(data); return new Uint8Array(buf);
  }
  // File buttons: 25 files fill the set in name order, fewer fill from the selected slot. The names are sorted with
  // numbers in numeric order.
  function mountSource() {
    const natural = (a, b) => a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: 'base'});
    $('file').onchange = async e => {
      const files = [...e.target.files].sort(natural); e.target.value = ''; if (!files.length) return; const n = ++request;
      try {
        const start = files.length === SET_SIZE ? 0 : shown;
        if (start + files.length > SET_SIZE) throw Error('Too many files: ' + files.length + ' files from slot ' + (start + 1) + ' would pass slot 25. Select 25 files to fill the whole set, or fewer to fill from the selected slot.');
        if (files.length === SET_SIZE) set.fill(null);
        const entries = []; for (const f of files) entries.push(slotEntry(new Uint8Array(await f.arrayBuffer()), f.name));
        if (n !== request) return;
        entries.forEach((x, k) => set[start + k] = x);
        setChanged(); showSetSlot(files.length === SET_SIZE ? REF_SLOT : start);
        $('filemsg').textContent = files.length === SET_SIZE ? 'Loaded 25 files in filename order. Check that file 1 is the lowest and file 25 the highest transposition.' : 'Loaded ' + files.length + ' file' + (files.length > 1 ? 's' : '') + ' into slot' + (files.length > 1 ? 's ' + (start + 1) + '–' + (start + files.length) : ' ' + (start + 1)) + '.';
      } catch (err) { if (n === request) $('filemsg').textContent = err.message; }
    };
    $('replaceFile').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { const i = shown, prev = set[i]; set[i] = null; try { set[i] = slotEntry(new Uint8Array(await f.arrayBuffer()), f.name); } catch (err) { set[i] = prev; throw err; }
        $('filemsg').textContent = ''; setChanged(); showSetSlot(i); }
      catch (err) { $('filemsg').textContent = err.message; }
    };
    $('clearSlot').onclick = () => { set[shown] = null; setChanged(); showSetSlot(shown); };
    $('clearSet').onclick = () => { set.fill(null); $('filemsg').textContent = ''; setChanged(); showSetSlot(REF_SLOT); };
    $('testSet').onclick = () => {
      set.fill(null);
      for (let i = 0; i < SET_SIZE; i++) { const o = i - REF_SLOT; set[i] = slotEntry(toneWave(o), 'test-tone ' + (o > 0 ? '+' : '') + o + '.wav'); }
      setChanged(); showSetSlot(REF_SLOT);
      $('filemsg').textContent = 'Built-in test set: one harmonic tone at 25 semitone steps from 110 to 440 Hz.';
    };
    drawSet();
  }
  // noSourceProblem gives a message while the page has no source but some slots are filled.
  return {mountSource, earlyProblem: problem, noSourceProblem: () => set.some(Boolean) ? problem() : '',
    inputFiles: () => Object.fromEntries(set.map((f, i) => ['/in' + (i + 1) + '.wav', f.bytes])),
    downloadBase: () => (set[REF_SLOT]?.name || 'set').replace(/\.wav$/i, '').replace(/[^\w.-]+/g, '-')};
};
CDP.modules.transpositionSet.sourceHTML = opts => opts.generate ? generatedSetHTML :
  '<div class="head"><h2>Transposition set (25 files)</h2><div class="controls"><label class="button">Load WAVs<input type="file" id="file" multiple accept=".wav,.wave,audio/wav" aria-label="Load transposition set WAVs"></label><button id="testSet">Built-in test set</button><button id="clearSet">Clear set</button></div></div>' +
  '<p class="subtle">One file per semitone from −12 to +12, in ascending order. File 13 is the reference: the transposition line is measured from it. Select all 25 files at once to fill the set in filename order, or fewer to fill from the selected slot.</p>' +
  '<div id="setGrid" class="setgrid"></div><div class="axis"><span id="setinfo"></span></div>' +
  '<div class="controls"><label class="button" id="replaceLabel">Replace file 13 <input type="file" id="replaceFile" accept=".wav,.wave,audio/wav" aria-label="Replace the selected file"></label><button id="clearSlot">Empty this slot</button><select id="sourceView" aria-label="Display"><option value="wave">Waveform</option><option value="spectrum">Spectrogram</option></select></div>' +
  '<div class="axis"><span id="filename">Load the 25 files or use the built-in test set</span><span id="srcinfo"></span></div>' +
  '<div class="sourceplot"><input id="sourceSeek" type="range" aria-label="Source playback position" title="Move playback cursor · Space plays or pauses" min="0" max="1" step="any" value="0" disabled><canvas id="source" class="wave canvas" tabindex="-1" aria-label="Source audio display"></canvas><span id="playline" hidden></span></div>' +
  '<div class="axis"><span>0 s</span><span id="playread" aria-label="Source playhead"></span><span id="locread"></span><span id="sourceend"></span></div><audio controls hidden id="sourceAudio"></audio><div role="alert" class="msg" id="filemsg"></div><div id="sourceModules"></div>' +
  '<div id="sourceChoice" hidden><span id="fitdesc"></span> <button id="fitLoc">Fit locations to new source</button> <button id="keepLoc">Keep absolute seconds</button></div>';

// Generated set (RTX IterlineF, opts.generate): one source in, 25 files out, made with CDP MODIFY SPEED mode 2
// (semitones, varispeed: pitch and length change together). File 13 is the source at 0 semitones.
// The page must load the modify engine (cdp-lib/engines/modify.js).
const generatedSetHTML =
  '<div class="head"><h2>Source and transposition set</h2><div class="controls"><select id="sourceView" aria-label="Display"><option value="wave">Waveform</option><option value="spectrum">Spectrogram</option></select><button id="testTone">Built-in test sound</button><label class="button">Load WAV<input type="file" id="file" accept=".wav,.wave,audio/wav" aria-label="Load source WAV"></label></div></div>' +
  '<p class="subtle">Load one sound. The page makes 25 transpositions of it, one per semitone from −12 to +12, with CDP MODIFY SPEED mode 2. These are varispeed transpositions: pitch and length change together, so −12 is twice as long and +12 half as long. File 13 is the source at 0 semitones. Click a file to see and play it.</p>' +
  '<div id="setGrid" class="setgrid"></div><div class="axis"><span id="setinfo"></span></div><details class="help"><summary>CDP commands for the set</summary><pre id="genCommands"></pre></details>' +
  '<div class="axis"><span id="filename">Load a WAV to begin</span><span id="srcinfo"></span></div>' +
  '<div class="sourceplot"><input id="sourceSeek" type="range" aria-label="Source playback position" title="Move playback cursor · Space plays or pauses" min="0" max="1" step="any" value="0" disabled><canvas id="source" class="wave canvas" tabindex="-1" aria-label="Source audio display"></canvas><span id="playline" hidden></span></div>' +
  '<div class="axis"><span>0 s</span><span id="playread" aria-label="Source playhead"></span><span id="locread"></span><span id="sourceend"></span></div><audio controls hidden id="sourceAudio"></audio><div role="alert" class="msg" id="filemsg"></div><div id="sourceModules"></div>' +
  '<div id="sourceChoice" hidden><span id="fitdesc"></span> <button id="fitLoc">Fit locations to new source</button> <button id="keepLoc">Keep absolute seconds</button></div>';
// As above, but the 25 files are made on the page from one source.
function generatedSet(ctx) {
  const SET_SIZE = 25, REF_SLOT = 12, set = new Array(SET_SIZE).fill(null);
  let shown = REF_SLOT, original = null, genJob = null, genRequest = 0, genState = '', request = 0;
  const offsetText = i => { const o = i - REF_SLOT; return (o > 0 ? '+' : o < 0 ? '−' : '±') + Math.abs(o) + ' st'; };
  const wavePeak = w => { let p = 0; for (let i = 0; i < w.low.length; i++) p = Math.max(p, -w.low[i], w.high[i]); return p; };
  function slotEntry(bytes, name) { const wav = parseWave(bytes); return {name, bytes, rate: wav.rate, channels: wav.channels, d: wav.d, peak: wavePeak(wav)}; }
  function showSetSlot(i) { shown = i; const f = set[i]; if (f) ctx.setSource(f.bytes, 'File ' + (i + 1) + ' (' + offsetText(i) + ') · ' + f.name); drawSet(); }
  function drawSet() {
    $('setGrid').replaceChildren(...set.map((f, i) => {
      const b = el('button', {type: 'button', class: 'slot' + (i === REF_SLOT ? ' ref' : '') + (i === shown && f ? ' on' : '') + (f ? '' : ' empty'), 'aria-pressed': String(i === shown)},
        el('b', {text: (i + 1) + ' · ' + offsetText(i) + (i === REF_SLOT ? ' · source' : '')}), el('span', {class: 'subtle', text: f ? fmt(f.d, 3) + ' s' : '—'}));
      b.disabled = !f; b.onclick = () => showSetSlot(i); return b;
    }));
    const ds = set.filter(Boolean).map(f => f.d);
    $('setinfo').textContent = genState || (ds.length ? '25 files · ' + set[0].rate + ' Hz · ' + set[0].channels + ' ch · lengths ' + fmt(Math.min(...ds), 3) + ' s (+12) to ' + fmt(Math.max(...ds), 3) + ' s (−12)' : 'No source loaded');
    $('genCommands').textContent = original ? Array.from({length: SET_SIZE}, (_, i) => 'modify speed 2 ' + original.name + ' t' + String(i + 1).padStart(2, '0') + '.wav ' + (i - REF_SLOT)).join('\n') : 'Load a source to see the commands.';
  }
  function setChanged() { ctx.setBank(set.every(Boolean) ? set.slice() : []); drawSet(); ctx.markChanged(); ctx.update(); }
  function problem() {
    if (genJob) return 'Making the transposition set…';
    if (!set.every(Boolean)) return genState || 'Load a source to make the transposition set.';
    if (set.some(f => f.peak === 0)) return 'The source is silent. CDP stops with “No significant level in input sound”.';
    return '';
  }
  // Makes the set with 25 runs of MODIFY SPEED in one worker. genRequest discards the result when another source was
  // loaded meanwhile.
  function makeSet(bytes, name) {
    genJob?.cancel(); genJob = null; const n = ++genRequest;
    set.fill(null); original = {bytes, name}; genState = 'Making 25 transpositions with MODIFY SPEED 2 · 0 of 25';
    try { ctx.setSource(bytes, name); } catch (err) { original = null; genState = ''; $('filemsg').textContent = err.message; setChanged(); return; }
    setChanged();
    const batch = Array.from({length: SET_SIZE}, (_, i) => ['speed', '2', '/in.wav', '-f/out.wav', String(i - REF_SLOT)]);
    const job = CDP.batch(['modify'], batch, {'/in.wav': bytes}, k => {
      if (n !== genRequest) return;
      genState = 'Making 25 transpositions with MODIFY SPEED 2 · ' + k + ' of 25'; drawSet(); $('validation').textContent = problem();
    });
    genJob = job;
    job.done.then(outs => {
      if (n !== genRequest) return; genJob = null;
      try { outs.forEach((out, i) => set[i] = slotEntry(out.bytes, 'speed ' + (i - REF_SLOT > 0 ? '+' : '') + (i - REF_SLOT))); genState = ''; }
      catch (err) { set.fill(null); genState = 'Could not read a transposed file: ' + err.message; }
      setChanged(); if (set[REF_SLOT]) showSetSlot(REF_SLOT);
    }, err => {
      if (n !== genRequest || err.cancelled) return; genJob = null; genState = 'MODIFY SPEED failed: ' + err.message; setChanged();
    });
  }
  // Built-in test sound: a plucked harmonic tone at 220 Hz.
  function toneWave() {
    const sr = 48000, n = Math.round(.5 * sr), f = 220, data = new Int16Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * f * h * t) / h; data[i] = Math.round(9000 * v * Math.exp(-t / .12) * Math.min(1, i / 96)); }
    const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf), w = (o, s) => { for (let k = 0; k < 4; k++) dv.setUint8(o + k, s.charCodeAt(k)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
    new Int16Array(buf, 44).set(data); return new Uint8Array(buf);
  }
  function mountSource() {
    $('file').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return; const r = ++request;
      try { const bytes = new Uint8Array(await f.arrayBuffer()); if (r === request) makeSet(bytes, f.name); }
      catch (err) { if (r === request) $('filemsg').textContent = err.message; }
    };
    $('testTone').onclick = () => makeSet(toneWave(), 'test-tone.wav');
    drawSet();
  }
  return {mountSource, earlyProblem: problem, noSourceProblem: () => set.some(Boolean) ? problem() : '',
    inputFiles: () => Object.fromEntries(set.map((f, i) => ['/in' + (i + 1) + '.wav', f.bytes])),
    downloadBase: () => (set[REF_SLOT]?.name || 'set').replace(/\.wav$/i, '').replace(/[^\w.-]+/g, '-')};
}

// ---------------------------------------------------------------- MODULE: Segment boundaries · syllables (ENVSPEAK)
// Detection is a port of envspeak.c (extract_env_from_sndfile + envtrofsget), checked against the engine.
// Cut lists (modes 13–24) and silence points (mode 25) are edited on the waveform. A curve value applies to a
// syllable at the syllable's end (Per-segment curve reading). The module is engine-neutral: engine faults are
// not handled here but in a separate layer passed as opts.faults (the ENVSPEAK CDP page installs ENVSPEAK_FAULTS,
// RTX EnvSpeak leaves it out). opts.rtx (ENVSPEAK_RTX) changes the mode note and the render job for RTX EnvSpeak.
// Options for a process other than ENVSPEAK (EXTSPEAK): kind(mode) → 'env' | 'cut' | 'gap', cutMode(mode) → the cut-list
// mode for “Edit these boundaries as cuts” (null hides it), check({n, T, seg, state, mode, source}) replaces the
// ENVSPEAK count and parameter checks, modeText(mode) → [parameters, description], offset(ctx) → first processed syllable,
// readTime(i, bounds, n) → the time CDP reads the curves for syllable i, cutsText(cuts, ctx) → the cut file CDP reads,
// source(ctx) → the parsed file that holds the syllables, when it is not the file shown.
CDP.modules.syllables = function (ctx, opts) {
  const FAULTS = opts.faults || null, RTX = !!opts.rtx, state = ctx.state;
  const base = m => m > 12 && m < 25 ? m - 12 : m;
  const kind = () => opts.kind ? opts.kind(ctx.mode) : ctx.mode === 25 ? 'gap' : ctx.mode > 12 ? 'cut' : 'env';
  const isCutMode = () => kind() === 'cut', isGapMode = () => kind() === 'gap', isEnvMode = () => kind() === 'env';
  // markers are the cuts and silences the gap points, in seconds. segCache keeps the last segmentation, because
  // detection reads the whole source.
  let markers = [], silences = [], segCache = {key: '', seg: null}, dragCut = null, extracted = [];
  // opts.source(ctx): the file the syllables belong to (EXTSPEAK: bank slot 1); drawing and editing only on that file.
  const src = () => opts.source ? opts.source(ctx) : ctx.source, shown = () => !!src() && ctx.source === src();
  // All channels interleaved, as CDP reads a file.
  function interleaved() {
    const source = src(); if (!source) return null; if (source.channels === 1) return source.samples;
    if (source.inter) return source.inter;
    const w = parseWave(source.bytes, false, true), n = w.samples.length, ch = w.channels, out = new Float32Array(n * ch);
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) out[i * ch + c] = c ? w.pcm[c][i] : w.samples[i];
    source.inter = out; return out;
  }
  // CDP's own detection: the peak of each window gives an envelope; a boundary is a local minimum of it, if it lies
  // at least two splices after the previous one.
  function detectSyllables() {
    const source = src(), pcm = interleaved(), ch = source.channels, rate = source.rate, insams = pcm.length;
    const win = Math.round(state.wsize * .001 * rate) * ch, gp = Math.round(state.splice * .001 * rate), minseglen = gp * 2 * ch;
    const envcnt = Math.ceil(insams / win), env = new Float32Array(envcnt + 1);
    for (let w = 0; w < envcnt; w++) { let m = 0; const e = Math.min(insams, (w + 1) * win); for (let i = w * win; i < e; i++) { const v = Math.abs(pcm[i]); if (v > m) m = v; } env[w] = m; }
    const trough = q => { for (let r = Math.max(0, q - 1); r <= Math.min(envcnt - 1, q + 1); r++) if (env[q] > env[r]) return false; return true; };
    const trofs = []; let up = envcnt > 1 && env[1] > env[0], last = 0;
    for (let q = 0; q + 1 < envcnt; q++) {
      const p = q + 1;
      if (up) { if (env[p] < env[q]) up = false; }
      else if (env[p] > env[q]) { if (trough(q)) { const at = q * win; if (at - last > minseglen) { trofs.push(at / ch); last = at; } } up = true; }
    }
    return trofs;
  }
  // Boundaries in frames: interior boundaries plus the end of file, as CDP stores them.
  function segments() {
    const source = src(); if (!source || isGapMode()) return null;
    const k = JSON.stringify([source.name, source.d, ctx.mode > 12, state.wsize, state.splice, markers]);
    if (segCache.key === k) return segCache.seg;
    const frames = source.samples.length, gp = Math.round(state.splice * .001 * source.rate);
    let trofs;
    if (isEnvMode()) trofs = detectSyllables();
    else { trofs = markers.map(t => Math.trunc(t * source.rate)); if (trofs.length && trofs[trofs.length - 1] >= frames - 1) trofs.pop(); }
    const seg = {trofs, frames, gp, minseg: 2 * gp + 1}; segCache = {key: k, seg}; return seg;
  }
  function sylBounds() { const s = segments(); if (!s) return null; return [0, ...s.trofs, s.frames].map(f => f / src().rate); }
  // Snap a curve point to the read time of the syllable under the pointer: its end, unless the fault layer
  // moves the read to the syllable start (ENVSPEAK-002).
  function sylSnap(t, id) {
    const b = sylBounds(); if (!b) return t; let i = 1;
    if (FAULTS?.readsAtStart(id)) { while (i < b.length - 1 && b[i] <= t + 1e-9) i++; return b[i - 1]; }
    while (i < b.length - 1 && b[i] < t - 1e-9) i++; return b[i];
  }
  const snapshotLane = id => ctx.curves?.snapshot()?.parameters?.[id];
  // Does the lane really change its value? The fault layer needs to know, because some faults appear only with a
  // varying value.
  const repetVaries = () => { const p = snapshotLane('repet'); return !!(p && p.curve && p.points?.length && new Set(p.points.map(x => Math.round(x[1]))).size > 1); };
  const curveVaries = id => { const p = snapshotLane(id); return !!(p && p.curve && p.points?.length && new Set(p.points.map(x => x[1])).size > 1); };
  const faultEnv = {base, get mode() { return ctx.mode; }, repetVaries, curveVaries};
  // The value each syllable (or Nwise group) receives. val(t) returns the curve value at t.
  function sylSpans(id, val) {
    const b = sylBounds(); if (!b) return []; const n = b.length - 1, bm = base(ctx.mode), off = opts.offset ? opts.offset(ctx) : [1, 5, 6, 7, 8, 9].includes(bm) ? state.offset : 0, out = [];
    if (id === 'nwise') { let k = 0, t = 0; while (k < n) { const g = Math.max(1, Math.round(val(t))); out.push({a: b[k], e: b[Math.min(n, k + g)], v: g}); t = b[k + 1]; k += g; } return out; }
    for (let i = off; i < n; i++) {
      const t = opts.readTime ? opts.readTime(i, b, n) : FAULTS?.readTime(id, i, off, b) ?? b[i + 1];
      let v = val(t); if (FAULTS) v = FAULTS.heard(faultEnv, id, i, off, v, val, b);
      out.push({a: b[i], e: b[i + 1], v});
    }
    return out;
  }
  // Draws on each lane the value that every syllable receives.
  function laneOverlay(c, w, h, id, lane) {
    const spans = sylSpans(id, t => { const v = lane.value(t); return lane.integer ? Math.round(v) : v; });
    c.save(); c.font = '10px ui-monospace,monospace'; c.textAlign = 'center';
    for (const s of spans) {
      const x0 = s.a / lane.duration * w, x1 = s.e / lane.duration * w, y = lane.y(s.v);
      c.fillStyle = lane.color + '40'; c.fillRect(x0 + 2, y - 3, Math.max(1, x1 - x0 - 4), 6);
      c.fillStyle = lane.color; if (x1 - x0 > 18) c.fillText(fmt(s.v, 3), (x0 + x1) / 2, y > 18 ? y - 6 : y + 15);
    }
    c.restore();
  }
  // Single values of a curve that the checks need: highest, lowest above zero, and first.
  const curveMax = id => { const p = snapshotLane(id); if (!p) return null; return p.curve && p.points?.length ? Math.max(...p.points.map(x => x[1])) : p.value; };
  const curveMinPositive = id => { const p = snapshotLane(id); if (!p) return null; const vs = p.curve && p.points?.length ? p.points.map(x => x[1]) : [p.value]; const pos = vs.filter(v => v > 0); return pos.length ? Math.min(...pos) : 0; };
  const curveStart = id => { const p = snapshotLane(id); if (!p) return null; return p.curve && p.points?.length ? p.points[0][1] : p.value; };
  // Stretches of exact digital silence of at least 1 ms.
  function zeroRuns() {
    const source = src(), pcm = interleaved(), ch = source.channels, n = source.samples.length, min = Math.max(1, Math.round(.001 * source.rate)), runs = [];
    let start = -1;
    for (let i = 0; i <= n; i++) {
      let z = i < n; if (z) for (let c = 0; c < ch; c++) if (pcm[i * ch + c] !== 0) { z = false; break; }
      if (z && start < 0) start = i; else if (!z && start >= 0) { if (i - start >= min) runs.push([start, i]); start = -1; }
    }
    return runs;
  }
  // Conditions under which CDP would stop, hang or give a wrong result, each as a message to the user.
  function problem() {
    const source = src(); if (!source) return '';
    const b = base(ctx.mode), mode = ctx.mode;
    if (isGapMode()) {
      if (!silences.length) return 'Place at least one point inside a silent gap (click the waveform, or use Mark silent gaps).';
      const pcm = interleaved(), ch = source.channels;
      for (const t of silences) { const i = Math.trunc(t * source.rate) * ch; if (i >= pcm.length || pcm[i] !== 0) return 'The point at ' + seconds(t) + ' is not on a zero sample. CDP only removes gaps of exact digital silence.'; }
      return '';
    }
    if (isCutMode()) {
      if (!markers.length) return 'Place the cut times on the waveform (click to add, Shift-click to remove), or copy the detected syllables.';
      if (markers.some(t => t < 0 || t > source.d)) return 'Cut times must lie within the source.';
    }
    const s = segments(); if (!s) return '';
    const T = [...s.trofs, s.frames], n = s.trofs.length;
    if (isEnvMode() && n === 0) return 'No syllable boundaries found. CDP stops with “Failed to find any envelope troughs”. Try a smaller window (wsize).';
    if (opts.check) return opts.check({n, T, seg: s, state, mode, source, ctx}) || '';
    // ENVSPEAK-003 (engine fault): a segment shorter than 2 splices + 1 frame hangs CDP, or errors if it is the last one.
    let last = 0;
    for (let i = 1; i <= n; i++) {
      const size = T[i] - last;
      if (size < s.minseg) {
        if (i < n) return 'Syllable ' + (i + 1) + ' is shorter than two splices (' + fmt(2 * state.splice, 3) + ' ms). CDP would hang. Move the cuts apart or shorten the splice.';
        return 'The last syllable is shorter than two splices (' + fmt(2 * state.splice, 3) + ' ms). CDP stops with “No long-enough segments found”. Shorten the splice or move the last cut.';
      }
      last = T[i];
    }
    // ENVSPEAK-007: seed and Nwise share the offset slot and its check.
    const slot = b === 11 ? state.seed : b === 12 ? Math.round(curveStart('nwise') ?? 2) : b === 10 ? 0 : state.offset;
    if (slot >= n - 2) {
      const what = b === 11 ? 'Seed' : b === 12 ? 'Group size (Nwise) at the start' : 'Offset';
      return n < 3 ? 'CDP needs at least 4 syllables. Found ' + (n + 1) + '.' : what + ' (' + slot + ') must be smaller than the number of syllables minus 3 (' + (n - 2) + '). CDP stores ' + (b === 11 || b === 12 ? 'this value in the offset slot and checks it as an offset.' : 'the offset this way.');
    }
    if ((b === 3 || b === 4) && n < 1 + state.offset + state.attencnt) return 'Too few syllables (' + (n + 1) + ') for this group size and offset.';
    if (RTX && source.samples.length >= 2 ** 24) return 'RTX EnvSpeak handles sources up to ' + fmt(2 ** 24 / source.rate, 4) + ' s at this sample rate.';
    if (b === 10 && n + 1 >= 1000) return 'Mode ' + mode + ' writes one file per syllable. CDP stops at 1000 files.';
    if (b === 7 && Math.round(curveMax('which')) > Math.round(curveMax('div'))) return 'Which fraction (which) cannot exceed the number of divisions (div).';
    // ENVSPEAK-005 (engine fault): a rand that rounds to under 2 samples of variation can loop forever.
    if ([1, 5, 6, 7, 8, 9].includes(b)) {
      const r = curveMinPositive('rand');
      if (r > 0) { let shortest = Infinity, l = 0; for (const t of T) { shortest = Math.min(shortest, t - l); l = t; } if (Math.round(shortest * r) < 2) return 'Length variation (rand) is so small that CDP can loop forever on the shortest syllable. Use 0 or at least ' + fmt(2 / shortest, 4) + '.'; }
    }
    return '';
  }
  // Number and lengths of the syllables, for the line under the source.
  function readoutText() {
    const source = src(); if (!source) return '';
    if (isGapMode()) { const runs = zeroRuns(); return silences.length + ' point' + (silences.length === 1 ? '' : 's') + ' · ' + runs.length + ' silent gap' + (runs.length === 1 ? '' : 's') + ' of exact zero longer than 1 ms in the source.'; }
    const s = segments(); if (!s) return '';
    const lens = []; let l = 0; for (const t of [...s.trofs, s.frames]) { lens.push((t - l) / source.rate); l = t; }
    return (s.trofs.length + 1) + ' syllables' + (isEnvMode() ? ' detected' : ' from the cut list') + ' · ' + fmt(Math.min(...lens), 3) + '–' + fmt(Math.max(...lens), 3) + ' s long.';
  }
  // Syllables as alternating bands with numbers, or the silent gaps with their points.
  function drawSource(box) {
    if (!shown()) return;
    const source = src(), {ctx: c, w, h} = box;
    if (isGapMode()) {
      for (const [a, b] of zeroRuns()) { c.fillStyle = '#9fd3ff33'; c.fillRect(a / source.samples.length * w, 0, Math.max(1, (b - a) / source.samples.length * w), h); }
      for (const t of silences) { const x = t / source.d * w; line(c, x, 0, x, h, '#7fc4ff', 2); }
      return;
    }
    const s = segments(); if (!s) return;
    const T = [0, ...s.trofs, s.frames];
    for (let i = 0; i + 1 < T.length; i++) if (i % 2) { c.fillStyle = '#ffdc7022'; c.fillRect(T[i] / s.frames * w, 0, (T[i + 1] - T[i]) / s.frames * w, h); }
    for (const t of s.trofs) { const x = t / s.frames * w; line(c, x, 0, x, h, isCutMode() ? '#ffb178' : '#ffdc70', 2); }
    c.fillStyle = '#e9ece2'; c.font = '11px ui-monospace,monospace';
    for (let i = 0; i + 1 < T.length && T.length < 80; i++) c.fillText(String(i + 1), T[i] / s.frames * w + 3, 12);
  }
  const MODE_TEXT = {
    1: ['offset, repet, rand', 'Each syllable plays repet times in a row. rand varies the length of the repeats.'],
    2: ['offset', 'Each syllable plays forwards, then backwards.'],
    3: ['offset, attencnt, dbatten', 'In every group of attencnt+1 syllables, attencnt are lowered by dbatten.'],
    4: ['offset, attencnt, dbatten', 'In every group of attencnt+1 syllables, all but attencnt are lowered by dbatten.'],
    5: ['offset, repet, rand', 'Each syllable plays repet times. Each repeat loses a further 1/repet of the syllable from its end, so the last one is 1/repet long. The amount is set by repet; there is no ratio in this mode (ratio is in modes 8–9 and 20–21).'],
    6: ['offset, repet, rand', 'Each syllable plays repet times. Each repeat loses a further 1/repet of the syllable from its start, so the last one is 1/repet long. The amount is set by repet; there is no ratio in this mode (ratio is in modes 8–9 and 20–21).'],
    7: ['offset, div, rand, which, -z', 'Each syllable is divided into div parts, and part number which is repeated div times. With -z the repeats do not grow in size.'],
    8: ['offset, repet, rand, ratio', 'Each syllable plays repet times. Each repeat is ratio times the length of the one before, cut from the end.'],
    9: ['offset, repet, rand, ratio', 'Each syllable plays repet times. Each repeat is ratio times the length of the one before, cut from the start.'],
    10: ['', 'Each syllable is written to its own file.'],
    11: ['seed', 'The syllables are played in random order.'],
    12: ['Nwise', 'The order of the syllables is reversed within groups of Nwise.'],
    25: ['timesfile (points on the waveform)', 'Each marked silent gap is removed.']};
  // Buttons, hints and mode description for the current mode.
  function syncSegControls() {
    $('copyCuts').hidden = !isEnvMode() || (opts.cutMode && !opts.cutMode(ctx.mode)); $('clearCuts').hidden = !isCutMode(); $('markGaps').hidden = !isGapMode(); $('clearGaps').hidden = !isGapMode();
    $('segHint').textContent = isEnvMode() ? 'Yellow lines: syllable boundaries CDP finds with this window and splice. Drag a line to move it (this switches to the cut-list mode).' : isCutMode() ? 'Click to add a cut, drag a cut to move it, Shift-click to remove the nearest. ' + markers.length + ' cut' + (markers.length === 1 ? '' : 's') + '.' : 'Click inside a silent gap (blue) to mark it for removal, drag a point to move it, Shift-click to remove the nearest.';
    $('segRead').textContent = readoutText();
    const b = base(ctx.mode), mt = opts.modeText ? opts.modeText(ctx.mode) : MODE_TEXT[b];
    if (mt) {
      const first = isGapMode() ? '' : (isEnvMode() ? 'wsize' : 'cut list') + ', splice' + (mt[0] ? ', ' : '');
      let note = '';
      if (RTX) note = ' Each syllable is rendered by ENVSPEAK with its own fixed values, read from the curves at the end of the syllable.';
      else if (FAULTS) note = FAULTS.note(faultEnv, b);
      $('modeParams').textContent = 'Mode ' + ctx.mode + ' uses ' + first + mt[0] + '. ' + mt[1] + note;
    }
  }
  // After an edit of cuts or points: forget the segmentation and refresh everything.
  function afterEdit() { segCache.key = ''; ctx.markChanged(); ctx.update(); ctx.redrawSource(); syncSegControls(); }
  // Buttons below the source.
  function mountSource(holder) {
    holder.append(el('div', {class: 'controls segbar', html: '<span id="segHint" class="subtle"></span><button id="copyCuts" title="Switch to the cut-list version of this mode with these boundaries as cuts">Edit these boundaries as cuts</button><button id="clearCuts">Clear cuts</button><button id="markGaps">Mark silent gaps</button><button id="clearGaps">Clear points</button>'}),
      el('div', {id: 'segRead', class: 'subtle'}));
    $('copyCuts').onclick = () => { const s = segments(); if (!s) return; markers = s.trofs.map(f => f / src().rate); segCache.key = ''; ctx.setMode(opts.cutMode ? opts.cutMode(ctx.mode) : ctx.mode + 12); };
    $('clearCuts').onclick = () => { markers = []; afterEdit(); };
    $('markGaps').onclick = () => { silences = zeroRuns().filter(([a, b]) => a > 0 && b < src().samples.length).map(([a, b]) => Math.floor((a + b) / 2) / src().rate); afterEdit(); };
    $('clearGaps').onclick = () => { silences = []; afterEdit(); };
  }
  function mount(holder) { holder.append(el('p', {id: 'modeParams', class: 'subtle'})); }
  function mountResult(holder) { holder.append(el('div', {id: 'extracted', hidden: true})); }
  // Source waveform editing: click adds a cut or gap point, drag moves it, Shift-click removes the nearest.
  // Dragging a detected boundary (modes 1–12) switches to the cut-list version of the mode first.
  const editList = () => isGapMode() ? silences : markers;
  const pointerTime = e => { const b = $('source').getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 1) * src().d; };
  const frameTime = e => Math.round(pointerTime(e) * src().rate) / src().rate;
  function nearIndex(times, e, px = 6) {
    const r = $('source').getBoundingClientRect(), x = e.clientX - r.left; let best = -1, bd = px;
    times.forEach((t, i) => { const d = Math.abs(t / src().d * r.width - x); if (d <= bd) { bd = d; best = i; } }); return best;
  }
  // Pointer: move the cut under it, add one, or remove one with Shift.
  function pointerDown(e) {
    const source = src(); if (!source || !shown() || e.button !== 0) return false;
    if (isEnvMode()) {
      const s = segments(), i = s ? nearIndex(s.trofs.map(f => f / source.rate), e) : -1;
      if (i < 0 || e.shiftKey) return false;
      $('copyCuts').onclick(); dragCut = {i}; $('source').setPointerCapture(e.pointerId); return true;
    }
    const list = editList(), t = frameTime(e), i = nearIndex(list, e);
    if (e.shiftKey) {
      if (list.length) { const near = i >= 0 ? i : list.indexOf(list.reduce((a, b) => Math.abs(t - a) <= Math.abs(t - b) ? a : b)); list.splice(near, 1); }
      afterEdit(); return true;
    }
    if (i >= 0) { dragCut = {i}; $('source').setPointerCapture(e.pointerId); return true; }
    if (t > 0 && t < source.d && !list.includes(t)) { list.push(t); list.sort((a, b) => a - b); dragCut = {i: list.indexOf(t)}; $('source').setPointerCapture(e.pointerId); }
    afterEdit(); return true;
  }
  function pointerMove(e) {
    if (!dragCut) return false;
    if (!$('source').hasPointerCapture(e.pointerId)) return true;
    const list = editList(), i = dragCut.i, step = 1 / src().rate;
    const lo = (i > 0 ? list[i - 1] : 0) + step, hi = (i + 1 < list.length ? list[i + 1] : src().d) - step;
    list[i] = Math.min(hi, Math.max(lo, frameTime(e)));
    segCache.key = ''; ctx.redrawSource(); syncSegControls(); ctx.curves?.redraw(); return true;
  }
  function pointerLost() { if (!dragCut) return false; dragCut = null; afterEdit(); return true; }
  function argument(tables) {
    if (isGapMode()) { tables['/gaps.txt'] = silences.map(t => t.toFixed(6)).join('\n') + '\n'; return '/gaps.txt'; }
    tables['/cuts.txt'] = opts.cutsText ? opts.cutsText(markers, ctx) : markers.map(t => t.toFixed(6)).join('\n') + '\n'; return '/cuts.txt';
  }
  // Rendered syllables (modes 10 and 22): one file each.
  function rendered(data, source) {
    const files = (data.outs || []).length > 1 ? data.outs.map(o => ({bytes: o.bytes, d: parseWave(o.bytes).d, download: source.name.replace(/\.wav$/i, '').replace(/[^\w.-]+/g, '-') + '-syllable-' + o.name.replace(/^out_|\.wav$/g, '') + '.wav'})) : [];
    for (const f of extracted) URL.revokeObjectURL(f.url);
    extracted = files.map(f => ({...f, url: blobURL([f.bytes], 'audio/wav')}));
    const box = $('extracted'); box.replaceChildren(); box.hidden = !extracted.length; if (!extracted.length) return;
    const all = el('button', {text: 'Download all ' + extracted.length + ' files'});
    all.onclick = () => extracted.forEach((f, i) => setTimeout(() => el('a', {href: f.url, download: f.download}).click(), i * 250));
    box.append(el('div', {class: 'controls'}, all));
    extracted.forEach((f, i) => {
      const play = el('button', {text: '▶ ' + (i + 1)}), dl = el('button', {text: 'Download'});
      play.onclick = () => { $('outAudio').src = f.url; $('outAudio').hidden = false; $('outAudio').play().catch(() => {}); };
      dl.onclick = () => el('a', {href: f.url, download: f.download}).click();
      box.append(el('div', {class: 'xrow'}, play, el('span', {class: 'mono', text: f.download + ' · ' + fmt(f.d, 3) + ' s'}), dl));
    });
  }
  function save() { return {markers: [...markers], silences: [...silences]}; }
  function restore(p) {
    const ok = a => a === undefined || (Array.isArray(a) && a.every(Number.isFinite));
    if (!ok(p.markers) || !ok(p.silences)) throw Error('Invalid cut or gap times.');
    markers = (p.markers || []).slice(); silences = (p.silences || []).slice(); segCache.key = '';
  }
  return {mount, mountSource, mountResult, earlyProblem: problem, drawSource, update: () => { if (src()) syncSegControls(); ctx.curves?.redraw(); },
    pointerDown, pointerMove, pointerLost, argument, rendered, save, restore, laneOverlay,
    timeGrid: {value: 'syl', label: 'Syllables', snap: sylSnap, lines: sylBounds},
    // RTX EnvSpeak: opts.rtx (defs/envspeak-rtx.js) replaces the single CDP run with one run per set of values.
    ...(opts.rtx?.job ? {renderJob: () => opts.rtx.job({source: src(), state, mode: ctx.mode, segments, isEnvMode, base, valueAt: (id, t) => ctx.curves.valueAt(id, t)})} : {}),
    segments, sylBounds, base, get markers() { return markers; }, get silences() { return silences; }};
};

// ---------------------------------------------------------------- MODULE: Source window (DRUNK)
// Shades the source window locus ± ambitus at the timeline cursor. opts.loc, opts.radius: lane ids.
CDP.modules.sourceWindow = function (ctx, opts) {
  function drawSource(box) {
    const source = ctx.source, curves = ctx.curves; if (!curves) return;
    const {ctx: c, w, h} = box, locus = curves.atCursor(opts.loc), radius = curves.atCursor(opts.radius);
    const lo = clamp(locus - radius, 0, source.d), hi = clamp(locus + radius, 0, source.d);
    c.fillStyle = '#ffc99555'; c.fillRect(lo / source.d * w, 0, (hi - lo) / source.d * w, h);
    line(c, locus / source.d * w, 0, locus / source.d * w, h, '#ffb178', 2);
    $('locread').textContent = 'Locus ' + seconds(locus) + ' · source window ' + seconds(lo) + ' to ' + seconds(hi);
  }
  return {drawSource};
};

// ---------------------------------------------------------------- MODULE: Hover read (HOVER, HOVER2)
// Shades the nominal forward read at the location: a quarter of one cycle of the frequency at the cursor.
// opts.loc, opts.frq: lane ids.
CDP.modules.hoverWindow = function (ctx, opts) {
  function drawSource(box) {
    const source = ctx.source, curves = ctx.curves; if (!curves) return;
    const {ctx: c, w, h} = box, loc = curves.atCursor(opts.loc), hz = curves.atCursor(opts.frq);
    const span = Math.max(1, Math.floor(Math.round(source.rate / hz) / 4)) / source.rate, x = loc / source.d * w;
    c.fillStyle = '#ffc99555'; c.fillRect(x, 0, Math.min(w - x, span / source.d * w), h);
    line(c, x, 0, x, h, '#ffb178', 2);
    $('locread').textContent = 'Location ' + seconds(loc) + ' · nominal read ' + fmt(span * 1000, 3) + ' ms';
  }
  return {drawSource};
};

// ---------------------------------------------------------------- MODULE: Pulse diagram (MOTOR)
// Nominal outer envelope and inner pulses at the timeline cursor. opts.peak: the field holding the envelope peak.
CDP.modules.pulseDiagram = function (ctx, opts) {
  function mount(holder) {
    holder.append(el('figure', {style: 'margin:.5em 0', html: '<figcaption>Nominal pulse shape at cursor</figcaption><canvas id="pulseDiagram" class="canvas paper-plot" style="width:100%;height:92px"></canvas><small id="pulseRead"></small>'}));
  }
  function update() {
    const box = surface('pulseDiagram'), curves = ctx.curves; if (!box || !curves) return;
    const {ctx: c, w, h} = box, read = id => curves.atCursor(id), period = 1 / read('pulse'), innerPeriod = 1 / read('freq');
    if (!Number.isFinite(period) || !Number.isFinite(innerPeriod) || period <= 0 || innerPeriod <= 0 || period / innerPeriod > 1001) { c.clearRect(0, 0, w, h); $('pulseRead').textContent = 'Check the two pulse rates.'; return; }
    const active = period * clamp(read('pratio'), 0, 1), peak = ctx.state[opts.peak], bite = read('bite'), duty = read('fratio');
    const margin = 8, base = h - margin, H = h - 2 * margin;
    const envelope = q => q < 0 || q > 1 ? 0 : Math.pow(q < peak ? q / peak : peak === 1 ? 1 : (1 - q) / (1 - peak), bite);
    c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h); c.fillStyle = '#659384';
    for (let t = 0; t < active; t += innerPeriod) {
      const y = H * envelope((t + Math.min(innerPeriod, active - t) / 2) / active);
      c.fillRect(w * t / period, base - y, w * Math.min(innerPeriod * duty, active - t) / period, y);
    }
    c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= w; x++) c.lineTo(x, base - H * envelope(active > 0 ? x / w * period / active : 2));
    c.strokeStyle = '#284549'; c.lineWidth = 1.6; c.stroke();
    $('pulseRead').textContent = 'Outer period ' + fmt(period, 3) + ' s · inner period ' + fmt(1000 * innerPeriod, 1) + ' ms · ' + fmt(active / innerPeriod, 2) + ' inner periods in the active span.';
  }
  return {mount, update};
};

// ---------------------------------------------------------------- MODULE: Filter response plot (FILTER pages)
// Shared frequency plot: logarithmic frequency axis from 20 Hz to nyquist, a dB scale that can be zoomed, the
// source spectrum (average over the file, or one frame at the cursor) and a response curve.
// A view holds the dB range and the spectrum choice: {top, bottom, spec: 'avg' | 'cursor'}.
// freqPlot: coordinates (x, f, y, db), the source spectrum, and the drawing and zoom functions that all frequency
// plots share.
const freqPlot = {
  F_LO: 20, N: 4096, DB_MAX: 100, DB_MIN: -140, SPAN_MIN: 6,
  view: () => ({top: 30, bottom: -70, spec: 'avg'}),
  x: (f, w, nyq) => Math.log(f / 20) / Math.log(nyq / 20) * w,
  f: (x, w, nyq) => 20 * (nyq / 20) ** clamp(x / w, 0, 1),
  y: (db, h, v) => (v.top - db) / (v.top - v.bottom) * h,
  db: (y, h, v) => v.top - y / h * (v.top - v.bottom),
  channels(s) { return s.channels > 1 ? (s.allChannels ??= parseWave(s.bytes, false, true).pcm) : [s.samples]; },
  // Magnitude of one 4096-point Hann frame starting at sample `start`, channels averaged.
  frame(s, start, acc, weight) {
    const N = freqPlot.N, re = new Float64Array(N), im = new Float64Array(N), chans = freqPlot.channels(s);
    for (let i = 0, j = 0; i < N; i++) {
      let v = 0; for (const ch of chans) v += ch[start + i] || 0;
      re[j] = v / chans.length * (.5 - .5 * Math.cos(2 * Math.PI * i / (N - 1))); im[j] = 0;
      let bit = N >> 1; while (bit && (j & bit)) { j ^= bit; bit >>= 1; } j ^= bit;
    }
    for (let len = 2; len <= N; len *= 2) {
      const th = -2 * Math.PI / len, sr = Math.cos(th), si = Math.sin(th);
      for (let st = 0; st < N; st += len) { let wr = 1, wi = 0; for (let j = st; j < st + len / 2; j++) { const k2 = j + len / 2, tr = wr * re[k2] - wi * im[k2], ti = wr * im[k2] + wi * re[k2]; re[k2] = re[j] - tr; im[k2] = im[j] - ti; re[j] += tr; im[j] += ti; const t = wr * sr - wi * si; wi = wi * sr + wr * si; wr = t; } }
    }
    for (let i = 0; i < N / 2; i++) acc[i] += Math.hypot(re[i], im[i]) * 4 / N * weight;
    return acc;
  },
  // Average over up to 48 frames spread across the file (cached on the source).
  spectrum(s) {
    if (!s) return null; if (s.avgSpectrum) return s.avgSpectrum;
    const N = freqPlot.N, n = s.samples.length, frames = Math.max(1, Math.min(48, Math.floor(n / N))), acc = new Float64Array(N / 2);
    for (let k = 0; k < frames; k++) freqPlot.frame(s, Math.floor(k * Math.max(0, n - N) / Math.max(1, frames - 1)), acc, 1 / frames);
    return s.avgSpectrum = acc;
  },
  // One frame centred on time t (93 ms at 44.1 kHz); the last one is cached on the source.
  spectrumAt(s, t) {
    if (!s) return null; const start = clamp(Math.round(t * s.rate) - freqPlot.N / 2, 0, Math.max(0, s.samples.length - freqPlot.N));
    if (s.frameSpectrum?.start === start) return s.frameSpectrum.acc;
    const acc = freqPlot.frame(s, start, new Float64Array(freqPlot.N / 2), 1); s.frameSpectrum = {start, acc}; return acc;
  },
  // Background: frequency lines at 1, 2 and 5 per decade, dB lines whose spacing follows the zoom, and the source
  // spectrum in green.
  backdrop(c, w, h, source, nyq, v, t = 0) {
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
    for (let f = 100; f < nyq; f *= 10) for (const k of [1, 2, 5]) { if (f * k >= nyq) continue; const x = freqPlot.x(f * k, w, nyq); line(c, x, 0, x, h, k === 1 ? '#3c5a5c' : '#26403f'); if (k === 1 || k === 5 && f < 10000) { c.fillStyle = '#7f9b95'; c.fillText(f * k >= 1000 ? f * k / 1000 + ' k' : String(f * k), x + 2, h - 3); } }
    const span = v.top - v.bottom, step = span > 60 ? 10 : span > 24 ? 5 : span > 10 ? 2 : 1;
    for (let db = Math.floor(v.top / step) * step; db > v.bottom; db -= step) { const y = freqPlot.y(db, h, v); line(c, 0, y, w, y, db === 0 ? '#6f8d86' : '#26403f'); c.fillStyle = '#7f9b95'; c.fillText(db + ' dB', 2, y - 2); }
    const spec = v.spec === 'cursor' ? freqPlot.spectrumAt(source, t) : freqPlot.spectrum(source);
    if (spec) {
      c.beginPath(); c.strokeStyle = '#5d7f62'; c.lineWidth = 1;
      for (let x = 0; x <= w; x++) { const k = Math.min(spec.length - 1, Math.round(freqPlot.f(x, w, nyq) / (2 * nyq) * freqPlot.N)), y = clamp(freqPlot.y(20 * Math.log10(spec[k] + 1e-9), h, v), -2, h + 2); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
  },
  curve(c, w, h, nyq, v, fn, ink = '#ffb178') {
    // Eight samples per pixel column; the column spans their minimum and maximum, so narrow notches and peaks show.
    const yAt = f => { const m = fn(f); return clamp(freqPlot.y(20 * Math.log10((Number.isFinite(m) ? m : 1e9) + 1e-12), h, v), -2, h + 2); };
    c.beginPath(); c.strokeStyle = ink; c.lineWidth = 1.6;
    for (let x = 0; x <= w; x++) {
      let lo = Infinity, hi = -Infinity; for (let k = 0; k < 8; k++) { const y = yAt(freqPlot.f(x + k / 8, w, nyq)); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      if (x) c.lineTo(x, lo); else c.moveTo(x, lo); if (hi - lo > 1) { c.lineTo(x, hi); c.moveTo(x, lo); }
    }
    c.stroke();
  },
  // View controls under a plot: spectrum choice and the dB range. Ctrl/⌘ + wheel over the plot zooms the dB axis
  // around the pointer; Alt + wheel moves it up and down.
  controls(p) {
    return '<div class="controls"><label>Source spectrum <select id="' + p + 'Spec"><option value="avg">Average of the file</option><option value="cursor">At the cursor (click the source)</option></select></label>' +
      '<label>Level view, top <input id="' + p + 'Top" type="number" step="any"> dB</label><label>bottom <input id="' + p + 'Bottom" type="number" step="any"> dB</label><button id="' + p + 'Reset">Reset view</button></div>';
  },
  wire(p, canvas, v, redraw) {
    // Keeps the two dB fields, the zoom and the drawing together; the range is limited to −140 … +100 dB and at least
    // 6 dB high.
    const show = () => { $(p + 'Top').value = Math.round(v.top * 10) / 10; $(p + 'Bottom').value = Math.round(v.bottom * 10) / 10; $(p + 'Spec').value = v.spec; };
    const set = (top, bottom) => {
      if (!Number.isFinite(top) || !Number.isFinite(bottom)) return show();
      if (top - bottom < freqPlot.SPAN_MIN) { const mid = (top + bottom) / 2; top = mid + freqPlot.SPAN_MIN / 2; bottom = mid - freqPlot.SPAN_MIN / 2; }
      const span = Math.min(top - bottom, freqPlot.DB_MAX - freqPlot.DB_MIN);
      top = clamp(top, freqPlot.DB_MIN + span, freqPlot.DB_MAX); v.top = top; v.bottom = top - span; show(); redraw();
    };
    $(p + 'Top').onchange = () => set($(p + 'Top').valueAsNumber, v.bottom);
    $(p + 'Bottom').onchange = () => set(v.top, $(p + 'Bottom').valueAsNumber);
    $(p + 'Reset').onclick = () => { const d = freqPlot.view(); set(d.top, d.bottom); };
    $(p + 'Spec').onchange = () => { v.spec = $(p + 'Spec').value; redraw(); };
    canvas.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return; e.preventDefault();
      const b = canvas.getBoundingClientRect(), at = freqPlot.db(e.clientY - b.top, b.height, v), d = Math.sign(e.deltaY);
      if (e.altKey) { const shift = d * (v.top - v.bottom) / 10; set(v.top - shift, v.bottom - shift); return; }
      const k = d > 0 ? 1.25 : .8; set(at + (v.top - at) * k, at - (at - v.bottom) * k);
    }, {passive: false});
    show();
    return {show, set};
  }
};
// A read-only response plot for a single filter. opts: {response(f, ctx) → magnitude before the overall gain,
// gain(ctx) → overall gain (shown in the caption, not drawn), markers(ctx) → [{f, label}], info(ctx) → caption, label}.
// The process definition supplies the engine's filter equations.
CDP.modules.responsePlot = function (ctx, opts) {
  // opts.handles: [{id (or id(ctx)), name, toHz(v), fromHz(hz)}]: number fields drawn as dashed lines that can be dragged
  // on the plot (snap optional); toHz/fromHz convert a field that is not in Hz.
  const view = freqPlot.view(), handles = opts.handles || [], toMidi = f => 69 + 12 * Math.log2(f / 440);
  let drag = null;
  // Pages with no curves have no timeline cursor: the plot keeps its own, moved by clicking the source (shown in orange).
  let ownCursor = 0, ownHold = null;
  const cursorT = () => ctx.curves ? ctx.curves.cursor : ownCursor;
  const sourceTime = e => { const b = $('source').getBoundingClientRect(); return clamp((e.clientX - b.left) / b.width, 0, 1) * ctx.source.d; };
  const moveOwn = e => { ownCursor = sourceTime(e); ctx.redrawSource(); draw(); };
  const idOf = hd => typeof hd.id === 'function' ? hd.id(ctx) : hd.id;
  const hzOf = hd => hd.toHz ? hd.toHz(ctx.state[idOf(hd)], ctx) : ctx.state[idOf(hd)];
  // Response, markers and draggable frequency lines. When the settings are not valid only the background is drawn.
  function draw() {
    const box = surface('respPlot'); if (!box) return; const {ctx: c, w, h} = box, nyq = ctx.rate / 2, t = cursorT();
    freqPlot.backdrop(c, w, h, ctx.source, nyq, view, t);
    const issue = CDP.page?.problem?.();
    if (!issue) freqPlot.curve(c, w, h, nyq, view, f => opts.response(f, ctx));
    for (const m of (issue ? [] : opts.markers?.(ctx) || [])) {
      if (!(m.f > 0)) continue; const x = freqPlot.x(clamp(m.f, 20, nyq), w, nyq); line(c, x, 0, x, h, '#d8ffff', 1);
      c.fillStyle = '#d8ffff'; c.fillText(m.label, Math.min(x + 3, w - 60), 12);
    }
    for (const hd of handles) {
      const v = hzOf(hd); if (!(v > 0)) continue; const x = freqPlot.x(clamp(v, 20, nyq), w, nyq), on = drag === hd;
      c.save(); c.setLineDash([5, 4]); line(c, x, 0, x, h, on ? '#fff2a8' : '#e8c95a', on ? 2 : 1.2); c.restore();
      c.fillStyle = '#e8c95a'; c.font = '11px ui-monospace, monospace'; c.textAlign = x > w - 80 ? 'right' : 'left'; c.fillText(hd.name, x + (x > w - 80 ? -4 : 4), 24);
    }
    $('respInfo').textContent = issue ? '' : (opts.info?.(ctx) || '') + (handles.length ? ' Yellow dashed lines: ' + handles.map(hd => hd.name).join(' and ') + '; drag them to change the values.' : '') + ' ' + freqPlot.caption(view, t, opts.gain?.(ctx), opts.gainLabel);
  }
  // The draggable line within 8 pixels of the pointer.
  const handleAt = (x, w) => { let best = null, d = 8; for (const hd of handles) { const v = hzOf(hd); if (!(v > 0)) continue; const dx = Math.abs(freqPlot.x(clamp(v, 20, ctx.rate / 2), w, ctx.rate / 2) - x); if (dx < d) { d = dx; best = hd; } } return best; };
  // Moves a line: the frequency goes back to the field in the field's own unit, snapped to semitones when asked.
  function dragTo(hd, x, w) {
    const nyq = ctx.rate / 2, snap = $('respSnap')?.checked; let f = clamp(freqPlot.f(x, w, nyq), .1, nyq);
    if (snap) f = clamp(440 * 2 ** ((Math.round(toMidi(f)) - 69) / 12), .1, nyq);
    const v = hd.fromHz ? hd.fromHz(f, ctx) : f, id = idOf(hd);
    ctx.state[id] = Number(v.toFixed(snap ? 4 : 2)); ctx.touch?.(id); ctx.sync(); ctx.markChanged(); ctx.update();
    $('respReadout').textContent = hd.name + ' ' + fmt(ctx.state[id], 6) + (hd.toHz ? ' (' + fmt(hzOf(hd), 6) + ' Hz)' : ' Hz') + ' · ' + freqPlot.noteName(toMidi(hzOf(hd)));
  }
  function mount(holder) {
    holder.append(el('div', {class: 'filterbank', html: '<h3>' + (opts.label || 'Filter response') + '</h3><canvas id="respPlot" class="canvas bankplot" aria-label="Filter response"></canvas><div class="subtle" id="respInfo"></div>' + freqPlot.controls('resp') +
      (handles.length ? '<label><input type="checkbox" id="respSnap"> Snap ' + handles.map(hd => hd.name).join(' and ') + ' to semitones (off = free)</label><div class="mono readout" id="respReadout" role="status"></div>' : '')}));
    const plot = $('respPlot');
    freqPlot.wire('resp', plot, view, draw);
    if (handles.length) {
      plot.addEventListener('pointermove', e => {
        const r = plot.getBoundingClientRect(), x = e.clientX - r.left;
        if (drag) { dragTo(drag, x, r.width); return; }
        const hd = handleAt(x, r.width); plot.style.cursor = hd ? 'ew-resize' : '';
        $('respReadout').textContent = (hd ? 'Drag ' + hd.name + ' · ' : '') + 'Pointer: ' + freqPlot.describe(toMidi(freqPlot.f(x, r.width, ctx.rate / 2)), freqPlot.db(e.clientY - r.top, r.height, view));
      });
      plot.addEventListener('pointerdown', e => { const r = plot.getBoundingClientRect(), hd = handleAt(e.clientX - r.left, r.width); if (hd) { drag = hd; plot.setPointerCapture(e.pointerId); e.preventDefault(); draw(); } });
      const end = () => { if (drag) { drag = null; draw(); } };
      plot.addEventListener('pointerup', end); plot.addEventListener('pointercancel', end);
      plot.addEventListener('pointerleave', () => { if (!drag) $('respReadout').textContent = ''; });
    }
    new ResizeObserver(draw).observe(plot);
  }
  const gainOf = () => opts.gain?.(ctx) ?? 1;
  // A page without curves has no timeline cursor, so the plot has one of its own on the source display.
  const own = {
    pointerDown: e => { if (ctx.curves || e.button !== 0 || !ctx.source) return false; ownHold = e.pointerId; $('source').setPointerCapture(e.pointerId); moveOwn(e); return true; },
    pointerMove: e => { if (ownHold === null || e.pointerId !== ownHold) return false; moveOwn(e); return true; },
    pointerLost: e => { if (ownHold === null || e.pointerId !== ownHold) return false; ownHold = null; return true; },
    drawSource: box => { if (ctx.curves || !ctx.source) return; const x = Math.min(ownCursor, ctx.source.d) / ctx.source.d * box.w; line(box.ctx, x, 0, x, box.h, '#ffb178', 2); }
  };
  return {...own, mount, render: draw, update: draw, laneOverlay: () => draw(), sourceLoaded: () => { ownCursor = Math.min(ownCursor, ctx.source?.d ?? 0); draw(); }, responseAt: f => opts.response(f, ctx) * gainOf(), view};
};
// Shared pitch text and the filter-bank equations (CDP get_coeffs2() and filtering(); squared with double filtering).
freqPlot.noteName = m => { const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], r = Math.round(m), c = Math.round((m - r) * 100); return N[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + '¢' : ''); };
freqPlot.describe = (m, db) => freqPlot.noteName(m) + ' · ' + fmt(440 * 2 ** ((m - 69) / 12), 3) + ' Hz · MIDI ' + fmt(m, 3) + ' · level ' + (db >= 0 ? '+' : '') + fmt(db, 2) + ' dB (gain ' + fmt(10 ** (db / 20), 4) + ')';
// Magnitude at f of a bank of two-pole resonators [{hz, gain}]: CDP sums amp/g × 1/(1 − a z⁻¹ − b z⁻²) per band and
// multiplies by the overall gain.
freqPlot.bankResponse = (bands, f, q, gain, dbl, sr) => {
  // Each band is a two-pole resonator; its complex response at f is added to the sum. Double filtering squares the
  // denominator.
  const w = 2 * Math.PI * f / sr, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  let re = 0, im = 0;
  for (const {hz, gain: amp} of bands) {
    if (!(hz > 0 && hz < sr / 2)) continue;
    const ww = 2 * Math.PI * hz / sr, rr = Math.exp(-ww / (2 * q)), a = 2 * rr * Math.cos(ww), b = -rr * rr;
    const g = 1 / ((1 + b) * Math.sin(ww)); let ampl = amp / g; if (dbl) ampl /= g;
    let dr = 1 - a * c1 - b * c2, di = a * s1 + b * s2;   // 1 − a e^{−jw} − b e^{−2jw}
    if (dbl) [dr, di] = [dr * dr - di * di, 2 * dr * di];
    const m = dr * dr + di * di; re += ampl * dr / m; im -= ampl * di / m;
  }
  return Math.hypot(re, im) * gain;
};
// Caption text shared by the FILTER plots: which spectrum is drawn, and the overall gain kept off the curve.
freqPlot.caption = (v, t, gain, label) => 'Green: ' + (v.spec === 'cursor' ? 'source spectrum at ' + seconds(t) + ' (one 4096-sample frame)' : 'average source spectrum') + '.' +
  (gain === undefined ? '' : ' ' + (label || 'Overall gain') + ' ' + fmt(gain, 5) + ' (' + (gain > 0 ? (20 * Math.log10(gain) >= 0 ? '+' : '') + fmt(20 * Math.log10(gain), 2) + ' dB' : gain < 0 ? 'inverted, ' + fmt(20 * Math.log10(-gain), 2) + ' dB' : '−∞ dB') + ') ' + (label ? 'scales the whole output' : 'is applied after the filter') + ' and is not drawn.');
// ---------------------------------------------------------------- MODULE: Chord view (simultaneous notes: pitch and level)
// A vertical piano-roll view of a set of simultaneous notes, such as the bands of a filter bank. Pitch runs up the
// canvas on a MIDI scale with a keyboard at the left; each note is a bar whose length is its level in dB.
// Drag a note to change its pitch (vertical) and level (horizontal); Shift-click adds one. Pitches are free
// (microtonal) or snapped to semitones. The pitch view zooms between 6 semitones and the full pitch range.
// The owner supplies an adapter:
// {id, notes() → [{i, m (MIDI, fractional), db, bad}], selected() → i, select(i), set(i, m, db), add(m, db), done(),
//  name(i) → text (optional), readOnly (select and read only), pitchOnly (equal-width bars, click to add),
//  snap() → bool, pitchRange() → [lo, hi] MIDI, label(note) → text, describe(m, db) → text, readout(text | null)}
CDP.chordView = function (a) {
  const KEY = 34, DB_LO = -60, DB_HI = 30, SPAN_MIN = 6, id = a.id;
  let lo = 48, hi = 84, drag = null;
  const pc = n => ((Math.round(n) % 12) + 12) % 12, black = n => [1, 3, 6, 8, 10].includes(pc(n));
  // Pitch runs up the canvas, level to the right; a pitch-only view gives every note the same length.
  const yOf = (m, h) => h - (m - lo) / (hi - lo) * h, mOf = (y, h) => lo + (h - y) / h * (hi - lo);
  const xOf = (db, w) => a.pitchOnly ? Math.min(KEY + 44, w - 12)
    : KEY + (clamp(db, DB_LO, DB_HI) - DB_LO) / (DB_HI - DB_LO) * (w - KEY - 6);
  const dbOf = (x, w) => DB_LO + (x - KEY) / (w - KEY - 6) * (DB_HI - DB_LO);
  const canvas = () => $(id + 'Plot'), name = i => a.name ? a.name(i) + ': ' : '';
  // Draws keyboard, grid and notes. Notes outside the view appear as arrows at the edge.
  function draw() {
    const box = surface(canvas()); if (!box) return; const {ctx: c, w, h} = box, px = h / (hi - lo);
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
    for (let n = Math.ceil(lo - 1); n <= Math.floor(hi + 1); n++) {
      const y = yOf(n, h);
      if (px >= 5 && black(n)) { c.fillStyle = '#1c3639'; c.fillRect(KEY, y - px / 2, w - KEY, px); }
      if (pc(n) === 0) { line(c, KEY, y + px / 2, w, y + px / 2, '#3c5a5c'); c.fillStyle = '#7f9b95'; c.fillText('C' + (Math.round(n) / 12 - 1), KEY + 3, y + px / 2 - 2); }
    }
    if (!a.pitchOnly) for (let db = DB_LO + 10; db < DB_HI; db += 10) { const x = xOf(db, w); line(c, x, 0, x, h, db === 0 ? '#6f8d86' : '#26403f'); c.fillStyle = '#7f9b95'; c.fillText(db + ' dB', x + 2, h - 3); }
    c.fillStyle = '#d9ddd2'; c.fillRect(0, 0, KEY, h);
    for (let n = Math.ceil(lo - 1); n <= Math.floor(hi + 1); n++) {
      const y = yOf(n, h);
      if (black(n)) { c.fillStyle = '#2a2a2a'; c.fillRect(0, y - px / 2, KEY * .6, px); }
      else if (pc(n) === 0 || pc(n) === 5) line(c, 0, y + px / 2, KEY, y + px / 2, '#9aa093');
    }
    line(c, KEY, 0, KEY, h, '#6f8d86');
    const bh = clamp(px * .7, 3, 12), sel = a.selected(), list = a.notes().sort((p, q) => p.m - q.m);
    // Labels: the selected note always; others only where they do not overlap the previous label.
    let lastLabel = Infinity; const labelled = new Set();
    for (const nt of list) { const y = yOf(nt.m, h); if (nt.m >= lo && nt.m <= hi && (nt.i === sel || lastLabel - y >= 12)) { labelled.add(nt.i); lastLabel = y; } }
    for (const nt of list) {
      const on = nt.i === sel, ink = nt.bad ? '#e07a6a' : on ? '#d8ffff' : '#9cc5d6', x = xOf(nt.db, w);
      if (nt.m < lo || nt.m > hi) {   // outside the view: an arrow at the edge
        const y = nt.m < lo ? h - 2 : 2, d = nt.m < lo ? -6 : 6; c.fillStyle = ink; c.beginPath(); c.moveTo(x - 5, y + d); c.lineTo(x + 5, y + d); c.lineTo(x, y); c.fill(); continue;
      }
      const y = yOf(nt.m, h);
      c.globalAlpha = on ? .85 : .55; c.fillStyle = ink; c.fillRect(KEY + 1, y - bh / 2, Math.max(0, x - KEY - 1), bh); c.globalAlpha = 1;
      c.beginPath(); c.arc(x, y, on ? 5 : 4, 0, 7); c.fill();
      if (!labelled.has(nt.i)) continue;
      const text = a.label(nt), tw = c.measureText(text).width; c.fillStyle = ink;
      c.fillText(text, x + 9 + tw < w ? x + 9 : x - 9 - tw, y + 4);
    }
    $(id + 'Low').value = fmt(lo, 2); $(id + 'High').value = fmt(hi, 2);
  }
  // The visible pitch range, at least 6 semitones and never beyond the range of the owner.
  function setView(l, u) {
    const [pl, ph] = a.pitchRange();
    if (!Number.isFinite(l) || !Number.isFinite(u)) return draw();
    if (u - l < SPAN_MIN) { const mid = (l + u) / 2; l = mid - SPAN_MIN / 2; u = mid + SPAN_MIN / 2; }
    const span = Math.min(u - l, ph - pl); l = clamp(l, pl, ph - span); lo = l; hi = l + span; draw();
  }
  function fit() {
    const ms = a.notes().map(n => n.m).filter(Number.isFinite); if (!ms.length) return setView(48, 84);
    const l = Math.min(...ms) - 3, u = Math.max(...ms) + 3, pad = Math.max(0, 24 - (u - l)) / 2; setView(l - pad, u + pad);
  }
  const zoom = (k, at = (lo + hi) / 2) => setView(at - (at - lo) * k, at + (hi - at) * k);
  function point(e) { const b = canvas().getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; }
  function place(pt) { let m = mOf(pt.y, pt.h); if (a.snap()) m = Math.round(m); const [pl, ph] = a.pitchRange(); return {m: clamp(m, pl, ph), db: clamp(dbOf(pt.x, pt.w), DB_LO, DB_HI)}; }
  function html(label) {
    const pitchOnly = a.pitchOnly ? ' chord-pitch-only' : '';
    const axes = a.pitchOnly ? 'Chord pitches, higher notes above lower notes' : 'Notes: pitch upward, level to the right';
    return '<h4>' + (label || 'Notes') + '</h4><canvas id="' + id + 'Plot" class="canvas chordplot' + pitchOnly + '" tabindex="0" aria-label="' + axes + '"></canvas>' +
      '<div class="controls"><label>Pitch view, low <input id="' + id + 'Low" type="number" step="any"></label><label>high <input id="' + id + 'High" type="number" step="any"> (MIDI)</label>' +
      '<button id="' + id + 'In">Zoom in</button><button id="' + id + 'Out">Zoom out</button><button id="' + id + 'Fit">Fit notes</button></div>';
  }
  // Connects the fields, buttons, wheel zoom and pointer editing.
  function wire() {
    const cv = canvas();
    $(id + 'Low').onchange = () => setView($(id + 'Low').valueAsNumber, hi);
    $(id + 'High').onchange = () => setView(lo, $(id + 'High').valueAsNumber);
    $(id + 'In').onclick = () => zoom(.8); $(id + 'Out').onclick = () => zoom(1.25); $(id + 'Fit').onclick = fit;
    cv.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return; e.preventDefault(); const pt = point(e), d = Math.sign(e.deltaY);
      if (e.altKey) { const s = d * (hi - lo) / 10; setView(lo - s, hi - s); } else zoom(d > 0 ? 1.25 : .8, mOf(pt.y, pt.h));
    }, {passive: false});
    cv.onpointerdown = e => {
      if (a.pitchOnly && e.button !== 0) return;
      const pt = point(e);
      if (e.shiftKey && !a.readOnly) { const p = place(pt); drag = {i: a.add(p.m, p.db)}; cv.setPointerCapture(e.pointerId); a.readout(name(drag.i) + a.describe(p.m, p.db)); return; }
      const halfRow = pt.h / (hi - lo) * .5;
      const bh = a.pitchOnly ? halfRow : Math.max(7, halfRow); let best = null, dist = Infinity;
      for (const nt of a.notes()) { const dy = Math.abs(yOf(nt.m, pt.h) - pt.y); if (dy < bh && pt.x <= xOf(nt.db, pt.w) + 12 && dy < dist) { dist = dy; best = nt; } }
      if (!best) {
        if (a.pitchOnly && !a.readOnly) { const p = place(pt); a.add(p.m, p.db); a.readout(a.describe(p.m, p.db)); }
        return;
      }
      a.select(best.i); if (a.readOnly) { a.readout(name(best.i) + a.describe(best.m, best.db)); return; } drag = {i: best.i}; cv.setPointerCapture(e.pointerId); a.readout(name(best.i) + a.describe(best.m, best.db));
    };
    cv.onpointermove = e => {
      const pt = point(e), p = place(pt);
      if (drag) { a.set(drag.i, p.m, p.db); a.readout(name(drag.i) + a.describe(p.m, p.db)); }
      else a.readout('Pointer: ' + a.describe(mOf(pt.y, pt.h), clamp(dbOf(pt.x, pt.w), DB_LO, DB_HI)));
    };
    cv.onpointerup = cv.onpointercancel = () => { if (drag) { drag = null; a.done(); } };
    cv.onpointerleave = () => { if (!drag) a.readout(null); };
    new ResizeObserver(draw).observe(cv);
  }
  return {html, wire, draw, fit, setView, get view() { return [lo, hi]; }};
};
// ---------------------------------------------------------------- MODULE: Chord input
// opts.files maps each mode to {key, unit: 'midi' or 'hz', range, separator? (values below it split chords), maxChords?}.
// Edit the textFile module's native numbers through note names or the pitch-only Chord view.
CDP.modules.chordInput = function (ctx, opts) {
  const number = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i;
  const semitones = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const hzToMidi = hz => 69 + 12 * Math.log2(hz / 440), midiToHz = m => 440 * 2 ** ((m - 69) / 12);
  // The text of the datafile is the model. config() gives the unit and range of the current mode; the functions below
  // convert between text, MIDI and names.
  const config = () => opts.files[ctx.mode - 1], file = () => ctx.module(config().key);
  const toMidi = value => config().unit === 'hz' ? hzToMidi(value) : value;
  const toValue = midi => config().unit === 'hz' ? midiToHz(midi) : midi;
  const pitchRange = () => config().range.map(toMidi);
  const name = m => freqPlot.noteName(m).replaceAll(' ', '').replace('−', '-');
  const separatorValue = t => config().separator != null && number.test(t) && Number(t) < config().separator;
  let raw, lastMode, selectedChord = 0, selectedNote = -1, chords, separators;
  let edit, message, readout, pick, sequence, addButton, removeChord, removeNote, snap;

  // Finds every number with its position in the text, so that an edit replaces only that number and leaves comments
  // and layout as they are. A separator value begins the next chord.
  function readTokens(text) {
    chords = [[]]; separators = [];
    for (const line of text.matchAll(/[^\r\n]+/g)) {
      if (line[0].trimStart().startsWith(';')) continue;
      for (const word of line[0].matchAll(/\S+/g)) {
        const token = word[0], start = line.index + word.index;
        const entry = {token, start, end: start + token.length};
        if (separatorValue(token)) { separators.push(entry); chords.push([]); }
        else chords.at(-1).push(entry);
      }
    }
  }
  const entries = () => chords?.[selectedChord] || [];
  const tokenMidi = token => number.test(token) ? toMidi(Number(token)) : NaN;
  function tokenName(token) { const m = tokenMidi(token); return Number.isFinite(m) ? name(m) : token; }
  // Turns what the user typed (a number, or a name such as Eb5+20c) into a number in the file's unit; null when it is
  // outside the range.
  function noteToken(text) {
    const [lo, hi] = config().range;
    let value = Number(text);
    if (!number.test(text)) {
      const match = text.match(/^([a-g])([#♯b♭]?)([+-]?\d+)(?:([+-](?:\d+(?:\.\d*)?|\.\d+))[c¢])?$/i);
      if (!match) return null;
      const [, letter, accidental, octave, cents] = match;
      const m = 12 * (Number(octave) + 1) + semitones[letter.toUpperCase()] +
        (accidental ? '#♯'.includes(accidental) ? 1 : -1 : 0) + Number(cents || 0) / 100;
      const [low, high] = pitchRange();
      value = m >= low && m <= high ? clamp(toValue(m), lo, hi) : NaN;
    }
    return value >= lo && value <= hi && !separatorValue(cdpNumber(value)) ? cdpNumber(value) : null;
  }
  // Replaces the given pieces of the text and passes the new text to the text-file module.
  function replaceTokens(replacements) {
    let text = '', from = 0;
    for (const {start, end, replacement} of replacements) {
      text += raw.slice(from, start) + replacement;
      from = end;
    }
    file().setText(text + raw.slice(from));
  }
  // Writes a new list of notes for the selected chord.
  function writeNotes(tokens) {
    const old = entries();
    selectedNote = Math.min(selectedNote, tokens.length - 1);
    if (!old.length) {
      const at = separators[selectedChord - 1]?.end ?? 0;
      if (tokens.length) replaceTokens([{start: at, end: at, replacement: (at ? '\n' : '') + tokens.join(' ') + '\n'}]);
      return;
    }
    const replacements = old.map((entry, i) => ({...entry, replacement: tokens[i] ?? ''}));
    if (tokens.length > old.length) replacements.at(-1).replacement += ' ' + tokens.slice(old.length).join(' ');
    replaceTokens(replacements);
  }
  // Set notes: every word must be a valid note, otherwise nothing changes.
  function applyNotes(event) {
    event.preventDefault();
    const words = edit.value.trim().split(/[\s,]+/).filter(Boolean);
    const tokens = words.map((word, i) => {
      const previous = entries()[i]?.token;
      return previous && tokenName(previous) === word && noteToken(previous) !== null ? previous : noteToken(word);
    });
    const bad = tokens.indexOf(null);
    message.textContent = bad < 0 ? '' : '“' + words[bad] + '” is outside the pitch range or is not a note. Try a name such as C4 or Eb5.';
    if (bad < 0) writeNotes(tokens);
  }
  // Reads the text again when it or the mode has changed.
  function update() {
    const text = file().text();
    if (lastMode === ctx.mode && text === raw) return;
    if (lastMode !== ctx.mode) { selectedChord = 0; selectedNote = -1; }
    lastMode = ctx.mode; raw = text;
    readTokens(text);
    selectedChord = Math.min(selectedChord, chords.length - 1);
    selectedNote = Math.min(selectedNote, entries().length - 1);
    refresh();
  }
  function refresh() {
    edit.value = entries().map(entry => tokenName(entry.token)).join(' ');
    message.textContent = '';
    sequence.hidden = config().separator == null;
    pick.replaceChildren(...chords.map((group, i) => new Option('Chord ' + (i + 1) + ' · ' + group.length + ' notes', i)));
    pick.value = String(selectedChord);
    addButton.disabled = chords.length >= (config().maxChords ?? Infinity) || chords.some(group => !group.length);
    removeChord.disabled = chords.length < 2;
    removeNote.disabled = selectedNote < 0;
    view.draw();
  }
  function selectNote(i) { selectedNote = i; removeNote.disabled = i < 0; view.draw(); }
  function setPitch(i, midi) {
    const tokens = entries().map(entry => entry.token);
    const value = clamp(toValue(midi), ...config().range), token = cdpNumber(value);
    if (separatorValue(token)) return;
    tokens[i] = token;
    selectedNote = i;
    writeNotes(tokens);
  }
  // The graphic chord view edits the same numbers.
  const view = CDP.chordView({
    id: 'chordInput', pitchOnly: true, pitchRange, snap: () => snap.checked,
    notes: () => entries().map((entry, i) => ({i, m: tokenMidi(entry.token), db: 0})).filter(note => Number.isFinite(note.m)),
    selected: () => selectedNote, select: selectNote, set: setPitch,
    add(midi) {
      const i = entries().findIndex(entry => Math.abs(tokenMidi(entry.token) - midi) < 1e-8);
      if (i >= 0) { selectNote(i); return i; }
      const index = entries().length;
      setPitch(index, midi);
      return index;
    },
    done() {}, label: note => freqPlot.noteName(note.m),
    describe: m => freqPlot.noteName(m) + ' · MIDI ' + fmt(m, 3) + ' · ' + fmt(midiToHz(m), 3) + ' Hz',
    readout: text => { readout.textContent = text || ''; }
  });
  // Controls: chord menu, note names, remove and snap, chord view.
  function mount(holder) {
    pick = el('select', {id: 'chordPick', 'aria-label': 'Chord to edit'});
    pick.onchange = () => { selectedChord = Number(pick.value); selectedNote = -1; refresh(); };
    addButton = el('button', {text: 'Add chord', onclick() {
      selectedChord = chords.length; selectedNote = -1;
      file().setText(raw.trimEnd() + '\n' + (config().separator - 1) + '\n');
    }});
    removeChord = el('button', {text: 'Remove chord', onclick() {
      const gap = separators[Math.max(0, selectedChord - 1)];
      const remove = [...entries(), gap].sort((a, b) => a.start - b.start);
      selectedChord = Math.min(selectedChord, chords.length - 2); selectedNote = -1;
      replaceTokens(remove.map(entry => ({...entry, replacement: ''})));
    }});
    sequence = el('div', {class: 'controls'}, pick, addButton, removeChord);
    edit = el('input', {id: 'chordNoteNames', type: 'text', size: 29, autocomplete: 'off', spellcheck: 'false',
      placeholder: 'C4 Eb4 G4', oninput: () => { message.textContent = ''; }});
    const entry = el('form', {class: 'controls', onsubmit: applyNotes},
      el('label', {}, 'Note names ', edit), el('button', {text: 'Set notes', type: 'submit'}));
    message = el('div', {class: 'msg', role: 'status'});
    readout = el('div', {class: 'readout subtle'});
    snap = el('input', {type: 'checkbox', checked: true});
    removeNote = el('button', {text: 'Remove selected note', disabled: true, onclick() {
      writeNotes(entries().filter((_, i) => i !== selectedNote).map(note => note.token));
    }});
    holder.append(el('section', {class: 'chord-editor'}, sequence, entry, message,
      el('div', {class: 'controls'}, el('span', {class: 'subtle', text: 'Click an empty pitch to add a note. Drag a note to move it.'}),
        el('label', {}, snap, ' Snap to semitones'), removeNote),
      el('div', {html: view.html('Chord pitches')}), readout));
    view.wire();
  }
  return {mount, update, groups: () => chords.map(group => group.map(entry => entry.token))};
};

// ---------------------------------------------------------------- MODULE: Filter-bank table + Filter response plot (FILTER USERBANK)
// Rows of filter pitch and level, written as the CDP filter-bank datafile: one "pitch level" pair per line,
// pitch in Hz or MIDI (by mode), level as gain (0.001–10000) or dB ("-6dB"); comment lines start with ';'.
// CDP accepts comments only on lines of their own. The plot shows the bands on a logarithmic frequency
// axis over the source's average spectrum, with the magnitude response of the bank computed from the same
// two-pole resonators as CDP's filtering() and get_coeffs2() (filters0.c, ap_filter.c).
// opts: {file, midiModes ([2]), q (curve id), gain (field id), double (switch id), label, init (rows)}
CDP.modules.filterBank = function (ctx, opts) {
  const MIDI_LO = 69 + 12 * Math.log2(.1 / 440);   // unchecked_hztomidi(FLT_MINFRQ): −76.2395
  const midi = (m = ctx.mode) => (opts.midiModes || [2]).includes(m);
  const toHz = m => 440 * 2 ** ((m - 69) / 12), toMidi = f => 69 + 12 * Math.log2(f / 440);
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const noteName = m => { const r = Math.round(m), c = Math.round((m - r) * 100); return NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + '¢' : ''); };
  const clean = v => Number(v.toFixed(6));
  // rows are the lines of the datafile: bands {p: pitch, a: level, db: level is in dB} and comment lines.
  let rows = (opts.init || [[220, 1], [440, .5], [660, .3]]).map(([p, a]) => ({p, a, db: false}));
  let selected = 0, lastMode = null, drag = null;
  const bands = () => rows.filter(r => r.comment === undefined);
  const gainOf = r => r.db ? 10 ** (r.a / 20) : r.a;
  const hzOf = r => midi() ? toHz(r.p) : r.p;
  const nyquist = () => ctx.rate / 2;
  const pitchRange = () => midi() ? [MIDI_LO, 127] : [.1, nyquist()];
  // First problem of one band, or ''.
  function rowProblem(r) {
    const [lo, hi] = pitchRange(), g = gainOf(r);
    if (!Number.isFinite(r.p) || r.p < lo || r.p > hi) return 'pitch ' + (midi() ? '−76.23 to 127 MIDI' : '0.1 Hz to ' + fmt(hi, 6) + ' Hz');
    if (!Number.isFinite(r.a) || g < .001 - 1e-12 || g > 10000 + 1e-9) return 'level 0.001 to 10000 (−60 to +80 dB)';
    return '';
  }
  function problem() {
    const b = bands(); if (!b.length) return 'Enter at least one filter band.';
    for (const [i, r] of b.entries()) { const issue = rowProblem(r); if (issue) return 'Filter band ' + (i + 1) + ': ' + issue + '.'; }
    return '';
  }
  function text() {
    return rows.map(r => r.comment !== undefined ? ';' + r.comment.replace(/^;/, '') : clean(r.p) + ' ' + (r.db ? clean(r.a) + 'dB' : clean(r.a))).join('\n') + '\n';
  }
  function argument(tables) { tables[opts.file] = text(); return opts.file; }
  // Reads a datafile: comments, and pairs of pitch and level, the level as gain or with "dB".
  function parse(src) {
    const out = [];
    for (const raw of src.split(/\r?\n/)) {
      const line = raw.trim(); if (!line) continue;
      if (line.startsWith(';')) { out.push({comment: line.slice(1)}); continue; }
      const w = line.split(/\s+/);
      if (w.length !== 2) throw Error('Each line needs one pitch and one level: “' + line + '”.');
      const p = Number(w[0]), db = /d[bB]$|D[bB]$/.test(w[1]), a = Number(db ? w[1].slice(0, -2) : w[1]);
      if (!Number.isFinite(p) || !Number.isFinite(a)) throw Error('Cannot read “' + line + '”.');
      out.push({p, a, db});
    }
    if (!out.some(r => r.comment === undefined)) throw Error('The file holds no filter bands.');
    return out;
  }
  // Magnitude response of the bank at frequency f: CDP sums amp/g × 1/(1 − a z⁻¹ − b z⁻²) per band
  // (squared with double filtering) and multiplies by the gain.
  function response(f, q, gain, dbl) { return freqPlot.bankResponse(bands().map(r => ({hz: hzOf(r), gain: gainOf(r)})), f, q, gain, dbl, ctx.rate); }
  function settings() {
    // q: a Q curve, or a fixed Q field (ITERATED takes no Q breakpoint file).
    const q = !opts.q ? 20 : ctx.curves?.lane(opts.q) ? ctx.curves.atCursor(opts.q) : (ctx.state[opts.q] ?? 20);
    return {q, gain: ctx.state[opts.gain] ?? 1, dbl: !!ctx.state[opts.double], t: ctx.curves ? ctx.curves.cursor : 0};
  }
  // ---- plot geometry and backdrop: shared with the Filter response plot (freqPlot)
  const view = freqPlot.view();
  const nyq = () => nyquist(), xOf = (f, w) => freqPlot.x(f, w, nyq()), fOf = (x, w) => freqPlot.f(x, w, nyq()), yOf = (db, h) => freqPlot.y(db, h, view), dbOf = (y, h) => freqPlot.db(y, h, view);
  const dbLevel = r => 20 * Math.log10(Math.max(gainOf(r), 1e-6));
  const describe = (m, db) => noteName(m) + ' · ' + fmt(toHz(m), 3) + ' Hz · MIDI ' + fmt(m, 3) + ' · level ' + (db >= 0 ? '+' : '') + fmt(db, 2) + ' dB (gain ' + fmt(10 ** (db / 20), 4) + ')';
  function readout(text) {
    if (text) { $('bankReadout').textContent = text; return; }
    const r = rows[selected], n = bands().indexOf(r) + 1;
    $('bankReadout').textContent = r && n && Number.isFinite(r.p) && hzOf(r) > 0 ? 'Band ' + n + ': ' + describe(toMidi(hzOf(r)), dbLevel(r)) : '';
  }
  // Chord view of the same rows: one note per band, pitch upward and level to the right.
  const chord = CDP.chordView({id: 'bankNotes',
    notes: () => [...rows.entries()].filter(([, r]) => r.comment === undefined && Number.isFinite(r.p) && hzOf(r) > 0).map(([i, r]) => ({i, m: toMidi(hzOf(r)), db: dbLevel(r), bad: !!rowProblem(r)})),
    selected: () => selected, select: i => { selected = i; renderTable(); draw(); },
    set: (i, m, db) => { const r = rows[i]; r.p = clean(midi() ? m : toHz(m)); r.a = clean(r.db ? db : 10 ** (db / 20)); draw(); ctx.markChanged(); ctx.update(); },
    add: (m, db) => { rows.splice(selected + 1, 0, {p: clean(midi() ? m : toHz(m)), a: clean(10 ** (db / 20)), db: false}); selected++; changed(true); return selected; },
    done: () => { renderTable(); readout(null); }, snap: () => $('bankSnap').checked,
    pitchRange: () => [MIDI_LO, toMidi(nyquist())],
    name: i => 'Band ' + (bands().indexOf(rows[i]) + 1),
    label: nt => noteName(nt.m) + ' · ' + fmt(toHz(nt.m), 2) + ' Hz', describe, readout});
  const F_LO = freqPlot.F_LO;
  // Response plot: background, response of the whole bank, one line per band. The chord view is drawn with it.
  function draw() {
    const box = surface('bankPlot'); if (!box) return; const {ctx: c, w, h} = box;
    const s = settings();
    freqPlot.backdrop(c, w, h, ctx.source, nyq(), view, s.t);
    if (!problem()) freqPlot.curve(c, w, h, nyq(), view, f => response(f, s.q, 1, s.dbl));
    for (const [i, r] of rows.entries()) {
      if (r.comment !== undefined || !Number.isFinite(r.p)) continue;
      const hz = hzOf(r), x = xOf(clamp(hz, F_LO, nyquist()), w), y = clamp(yOf(dbLevel(r), h), 0, h), on = i === selected, bad = !!rowProblem(r);
      line(c, x, h, x, y, bad ? '#e07a6a' : on ? '#d8ffff' : '#9cc5d6', on ? 2.5 : 1.5);
      c.fillStyle = bad ? '#e07a6a' : on ? '#d8ffff' : '#9cc5d6'; c.beginPath(); c.arc(x, y, on ? 5 : 3.5, 0, 7); c.fill();
    }
    $('bankPlotInfo').textContent = 'Orange: response of the bank at ' + seconds(s.t) + ' (Q ' + fmt(s.q, 5) + (s.dbl ? ', double filtering' : '') + '), from the CDP filter equations. Blue: bands at their levels; 0 dB = gain 1. ' + freqPlot.caption(view, s.t, s.gain);
    chord.draw(); if (!drag) readout(null);
  }
  // The table, one row per line of the file. Editing a cell updates the plots without rebuilding the table, so the
  // cell keeps the focus.
  function renderTable() {
    const body = $('bankRows'); body.replaceChildren();
    const unit = midi() ? 'MIDI' : 'Hz';
    $('bankPitchHead').textContent = 'Pitch (' + unit + ')';
    $('bankOtherHead').textContent = midi() ? 'Hz' : 'Note';
    let n = 0;
    for (const [i, r] of rows.entries()) {
      const tr = el('tr', {class: i === selected ? 'on' : ''}); tr.onclick = e => { if (e.target.closest('button')) return; if (selected !== i) { selected = i; renderTable(); draw(); } };
      if (r.comment !== undefined) {
        const t = el('input', {type: 'text', value: r.comment, 'aria-label': 'Comment'}); t.oninput = () => { r.comment = t.value.replace(/[\r\n]/g, ' '); changed(false); };
        const td = el('td', {colspan: 4}); td.append('; ', t); tr.append(el('td', {text: ''}), td);
      } else {
        n++;
        const p = el('input', {type: 'number', step: 'any', value: clean(r.p), 'aria-label': 'Pitch ' + n}); p.oninput = () => { r.p = p.valueAsNumber; changed(false); other.textContent = otherText(r); };
        const a = el('input', {type: 'number', step: 'any', value: clean(r.a), 'aria-label': 'Level ' + n}); a.oninput = () => { r.a = a.valueAsNumber; changed(false); };
        const u = el('select', {'aria-label': 'Level unit ' + n}); u.add(new Option('gain', 'g')); u.add(new Option('dB', 'db')); u.value = r.db ? 'db' : 'g';
        u.onchange = () => { const g = gainOf(r); r.db = u.value === 'db'; r.a = clean(r.db ? 20 * Math.log10(g) : g); a.value = r.a; changed(false); };
        const other = el('td', {class: 'mono', text: otherText(r)});
        const pc = el('td'); pc.append(p); const ac = el('td'); ac.append(a, ' ', u);
        tr.append(el('td', {text: String(n), class: 'mono'}), pc, other, ac);
      }
      const del = el('button', {text: 'Remove', title: 'Remove this line'}); del.onclick = () => { rows.splice(i, 1); selected = Math.min(selected, rows.length - 1); changed(true); };
      const dc = el('td'); dc.append(del); tr.append(dc); body.append(tr);
    }
    $('bankCount').textContent = n + (n === 1 ? ' band' : ' bands');
  }
  function otherText(r) {
    if (!Number.isFinite(r.p)) return '';
    if (midi()) return fmt(toHz(r.p), 6) + ' Hz';
    return r.p > 0 ? noteName(toMidi(r.p)) : '';
  }
  function changed(table) { if (table) renderTable(); draw(); ctx.markChanged(); ctx.update(); }
  // Mode change: keep each band's frequency by converting between Hz and MIDI.
  function render() {
    if (lastMode !== null && midi(lastMode) !== midi()) for (const r of bands()) if (Number.isFinite(r.p) && (!midi() || r.p > 0)) r.p = clean(midi() ? toMidi(r.p) : toHz(r.p));
    lastMode = ctx.mode; renderTable(); draw();
  }
  function plotPoint(e) { const b = $('bankPlot').getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; }
  // Pitch and level from a position in the plot.
  function setFromPlot(r, pt) {
    let f = fOf(pt.x, pt.w), p = midi() ? toMidi(f) : f;
    if ($('bankSnap').checked) { const m = Math.round(toMidi(f)); p = midi() ? m : toHz(m); }
    r.p = clean(p);
    const db = clamp(dbOf(pt.y, pt.h), -60, 80); r.a = clean(r.db ? db : 10 ** (db / 20));
  }
  function mount(holder) {
    holder.append(el('div', {class: 'filterbank', html:
      '<h3>' + (opts.label || 'Filter bands (datafile)') + '</h3>' +
      '<canvas id="bankPlot" class="canvas bankplot" tabindex="0" aria-label="Filter bands and response"></canvas>' +
      '<div class="subtle" id="bankPlotInfo"></div>' + freqPlot.controls('bank') +
      '<div class="mono readout" id="bankReadout" role="status"></div>' + chord.html('Notes (the same bands as a chord)') +
      '<div class="controls"><span id="bankCount" class="mono"></span><button id="bankAdd">Add band</button><button id="bankComment">Add comment</button><button id="bankSort">Sort by pitch</button>' +
      '<label><input type="checkbox" id="bankSnap"> Snap to semitones (both views; off = free microtonal pitch)</label>' +
      '<label class="button">Load bank<input id="bankIn" type="file" accept=".txt,text/plain"></label><button id="bankOut">Save bank</button><span class="subtle" role="status" id="bankMsg"></span></div>' +
      '<p class="subtle">Click a band in either view to select it and drag to change its pitch and level; Shift-click adds a band. Ctrl/⌘ + wheel zooms a view (level axis in the response plot, pitch axis in the notes view); Alt + wheel moves it. Levels are gains (0.001–10000) or dB (−60 to +80 dB). Lines starting with ; are comments, kept in the file.</p>' +
      '<table class="banktable"><thead><tr><th>#</th><th id="bankPitchHead">Pitch</th><th id="bankOtherHead"></th><th>Level</th><th></th></tr></thead><tbody id="bankRows"></tbody></table>'}));
    $('bankAdd').onclick = () => {
      const b = bands(), last = b.at(-1), f = last ? Math.min(hzOf(last) * 1.5, nyquist() * .9) : 440;
      rows.splice(selected + 1, 0, {p: clean(midi() ? toMidi(f) : f), a: last?.db ? 0 : 1, db: !!last?.db}); selected++; changed(true);
    };
    $('bankComment').onclick = () => { rows.splice(selected + 1, 0, {comment: ' '}); selected++; changed(true); };
    $('bankSort').onclick = () => { const keep = rows[selected]; rows = [...rows.filter(r => r.comment !== undefined), ...bands().sort((a, b) => a.p - b.p)]; selected = Math.max(0, rows.indexOf(keep)); changed(true); };
    $('bankOut').onclick = () => { const a = el('a', {href: URL.createObjectURL(new Blob([text()], {type: 'text/plain'})), download: 'filterbank.txt'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    $('bankIn').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { rows = parse(await f.text()); selected = 0; chord.fit(); $('bankMsg').textContent = f.name + ' · pitches read as ' + (midi() ? 'MIDI (mode 2)' : 'Hz (mode 1)'); changed(true); }
      catch (err) { $('bankMsg').textContent = err.message; }
    };
    // Plot: Shift-click adds a band; a press takes the nearest band within 14 pixels and drags it.
    const plot = $('bankPlot');
    plot.onpointerdown = e => {
      const pt = plotPoint(e);
      if (e.shiftKey) { const r = {p: 0, a: 1, db: false}; setFromPlot(r, pt); rows.splice(selected + 1, 0, r); selected++; changed(true); drag = r; plot.setPointerCapture(e.pointerId); return; }
      let best = -1, dist = 14;
      for (const [i, r] of rows.entries()) { if (r.comment !== undefined || !Number.isFinite(r.p)) continue; const d = Math.abs(xOf(clamp(hzOf(r), F_LO, nyquist()), pt.w) - pt.x); if (d < dist) { dist = d; best = i; } }
      if (best < 0) return; selected = best; drag = rows[best]; plot.setPointerCapture(e.pointerId); renderTable(); draw();
    };
    plot.onpointermove = e => {
      const pt = plotPoint(e);
      if (!drag) { readout('Pointer: ' + describe(toMidi(fOf(pt.x, pt.w)), dbOf(pt.y, pt.h))); return; }
      setFromPlot(drag, pt); draw(); readout('Band ' + (bands().indexOf(drag) + 1) + ': ' + describe(toMidi(hzOf(drag)), dbLevel(drag))); ctx.markChanged(); ctx.update();
    };
    plot.onpointerup = plot.onpointercancel = () => { if (drag) { drag = null; renderTable(); readout(null); } };
    plot.onpointerleave = () => { if (!drag) readout(null); };
    freqPlot.wire('bank', plot, view, draw); chord.wire(); chord.fit();
    new ResizeObserver(draw).observe(plot);
  }
  function save() { return {filterBank: rows.map(r => r.comment !== undefined ? {comment: r.comment} : {pitch: r.p, level: r.a, unit: r.db ? 'dB' : 'gain'})}; }
  function restore(p) {
    const list = p.filterBank;
    if (!Array.isArray(list) || !list.length || list.some(r => !(typeof r.comment === 'string' || Number.isFinite(r.pitch) && Number.isFinite(r.level) && ['dB', 'gain'].includes(r.unit)))) throw Error('Invalid filter-bank table in preset.');
    rows = list.map(r => typeof r.comment === 'string' ? {comment: r.comment} : {p: r.pitch, a: r.level, db: r.unit === 'dB'});
    selected = 0; lastMode = p.mode; if ($('bankNotesPlot')) chord.fit();
  }
  // loadText(name, text): the Data files panel loads a pasted datafile into the editor; returns a status line.
  function loadText(name, src) { if (name !== opts.file) return null; rows = parse(src); selected = 0; chord.fit(); changed(true); return 'pitches read as ' + (midi() ? 'MIDI (mode 2)' : 'Hz (mode 1)'); }
  return {mount, render, problem, argument, save, restore, loadText, update: draw, laneOverlay: () => draw(), sourceLoaded: () => draw(),
    get text() { return text(); }, response, view, chord, responseAt: f => { const s = settings(); return response(f, s.q, s.gain, s.dbl); }, get rows() { return rows; }};
};
// ---------------------------------------------------------------- MODULE: Spatial timepoint editor
// Options: file, label, timeLabel, positionLabel(state), typeLabel, types [value, label], initial file text,
// newPoint defaults, chooseInsertType (uses types), decode(text), encode(points), validate(points, ctx) (one message per point), warning(points, ctx).
// A speaker view can use points, select(index), active, beginDrag(), dragValue(field, value), endDrag().
CDP.modules.spatialTimepointEditor = (ctx, opts) => {
  const key = opts.key || 'spatialTimepointEditor';
  // points is the list being edited; nativeText is the file exactly as imported, kept until the first edit;
  // curveDraft is a drag target that the file format cannot express yet.
  let points = opts.decode(opts.initial), nativeText = opts.initial, active = 0, cursor = points[0]?.time || 0;
  let snap = false, history = [], drag = null, controls = [], curveDraft = null;
  let canvas, body, positionTitle, cursorInput, insert, insertType, remove, undo, exportButton, notice, fileMessage, snapInput;
  const text = () => nativeText ?? opts.encode(points);
  const span = () => points.reduce((end, p) => Number.isFinite(p.time) ? Math.max(end, p.time) : end, Math.max(ctx.source?.d ?? 0, 0.001));
  // Undo: a full copy of the state per step, at most 50.
  const snapshot = () => ({points: points.map(p => ({...p})), nativeText, active, cursor, curveDraft});
  const remember = state => { history.push(state); if (history.length > 50) history.shift(); };
  function changed() { ctx.markChanged(); ctx.update(); }
  // Selecting a timepoint also moves the output cursor to it.
  function select(index) {
    active = index;
    if (Number.isFinite(points[index]?.time)) cursor = points[index].time;
    ctx.update();
  }
  // Every single-value edit passes here, from the table, the timeline and the speaker view.
  function apply(field, value, index = active) {
    const clearsDraft = curveDraft?.index === index || (field === 'type' && curveDraft?.index === index + 1);
    if (!points[index] || (Object.is(points[index][field], value) && !clearsDraft)) return;
    rememberEdit();
    if (clearsDraft) curveDraft = null;
    points[index][field] = value;
    if (index === active && field === 'time' && Number.isFinite(value)) cursor = value;
    nativeText = null;
    changed();
  }
  // A drag counts as one undo step: its starting state is saved at the first real change only.
  function rememberEdit() {
    if (!drag) remember(snapshot());
    else if (!drag.saved) { remember(drag.state); drag.saved = true; }
  }
  // Edit from the position curve: moves the active point and may change the path type of the segment that leads to
  // it.
  function applyCurve(point, previousType, draft) {
    const current = points[active], previous = points[active - 1];
    if (!current) return;
    const nativeChanged = !draft && (current.time !== point.time || current.position !== point.position ||
      (previous && previous.type !== previousType));
    if (!nativeChanged && !draft && !curveDraft) return;
    rememberEdit();
    if (nativeChanged) {
      Object.assign(current, point);
      if (previous) previous.type = previousType;
      cursor = current.time;
      nativeText = null;
    }
    curveDraft = draft;
    changed();
  }
  // Puts a drawn path at the cursor; later timepoints move back by its duration.
  function insertDrawnPath(drawn, duration) {
    if (points.some((p, i) => !Number.isFinite(p.time) || p.time < 0 || (i > 0 && p.time <= points[i - 1].time))) return false;
    rememberEdit();
    const before = points.filter(p => p.time < cursor);
    const after = points.filter(p => p.time > cursor).map(p => ({...p, time: p.time + duration}));
    points = [...before, ...drawn, ...after];
    active = before.length;
    nativeText = null; curveDraft = null;
    changed();
    return true;
  }
  function importText(value) {
    const next = opts.decode(value);
    if (!next.length) throw Error('Enter at least one timepoint.');
    remember(snapshot());
    points = next; nativeText = value; active = 0; cursor = next[0].time; curveDraft = null;
    changed();
    return next.length + (next.length === 1 ? ' timepoint' : ' timepoints');
  }
  // New timepoint at the cursor, with the values of the active one.
  function insertPoint() {
    if (points.some(p => p.time === cursor)) return;
    const point = {...opts.newPoint, ...points[active], time: cursor};
    if (insertType) point.type = Number(insertType.value);
    remember(snapshot());
    curveDraft = null;
    const i = points.findIndex(p => p.time > cursor);
    active = i < 0 ? points.length : i;
    points = [...points.slice(0, active), point, ...points.slice(active)];
    nativeText = null;
    changed();
  }
  function deletePoint() {
    remember(snapshot());
    points = points.filter((_, i) => i !== active); active = Math.min(active, points.length - 1);
    curveDraft = null;
    if (Number.isFinite(points[active]?.time)) cursor = points[active].time;
    nativeText = null;
    changed();
  }
  function undoEdit() {
    if (!history.length) return;
    ({points, nativeText, active, cursor, curveDraft} = history.pop());
    changed();
  }
  function setCursor(t) { cursor = t; ctx.update(); }
  // One message per timepoint; a draft adds its own message.
  function issueList() {
    const issues = opts.validate(points, ctx);
    if (curveDraft) issues[curveDraft.index] = 'Add a timepoint: one segment covers less than one turn';
    return issues;
  }
  // Timeline: one dot per timepoint, red where the row has a problem.
  function draw() {
    const chart = surface(canvas); if (!chart) return;
    const {ctx: g, w, h} = chart, duration = span(), x = t => 14 + (w - 28) * t / duration, y = h / 2;
    line(g, x(0), y, x(duration), y, '#647a77');
    if (cursor >= 0 && cursor <= duration) line(g, x(cursor), 5, x(cursor), h - 5, '#a4d2d1');
    const issues = issueList();
    points.forEach((p, i) => {
      if (!Number.isFinite(p.time) || p.time < 0) return;
      g.beginPath(); g.arc(x(p.time), y, i === active ? 7 : 5, 0, 2 * Math.PI);
      g.fillStyle = issues[i] ? '#ff8b87' : i === active ? '#ffb178' : '#a4d2d1';
      g.fill();
    });
    g.font = '12px system-ui'; g.fillStyle = '#b7c8c4'; g.textAlign = 'left'; g.fillText('0 s', 14, h - 4);
    g.textAlign = 'right'; g.fillText(seconds(duration), w - 14, h - 4);
  }
  // Drag protocol, shared with the speaker view: startDrag, any number of edits, endDrag.
  function startDrag() { drag = {state: snapshot(), saved: false}; }
  function endDrag(keepDraft = false) {
    if (keepDraft && curveDraft && drag?.saved) {
      // Keep the unrepresentable target visible while the staged file returns to its pre-drag bytes.
      points = drag.state.points.map(p => ({...p}));
      nativeText = drag.state.nativeText;
      cursor = drag.state.cursor;
      changed();
    }
    drag = null;
  }
  // One table row: select button, time, position, path type, message.
  function tableRow(p, i) {
    const pick = el('button', {text: String(i + 1), 'aria-label': 'Select timepoint ' + (i + 1), onclick: () => select(i)});
    const edit = (field, label, attrs) => {
      const input = el('input', {type: 'number', step: 'any', 'aria-label': label + ', timepoint ' + (i + 1), ...attrs});
      input.onfocus = () => { if (active !== i) select(i); };
      input.onchange = () => apply(field, input.valueAsNumber, i);
      return input;
    };
    const time = edit('time', 'Time', {min: '0'}), position = edit('position', 'Position');
    const type = el('select', {'aria-label': 'Path type, timepoint ' + (i + 1)});
    for (const [value, label] of opts.types) type.add(new Option(label, value));
    if (!opts.types.some(([value]) => value === p.type)) type.add(new Option(p.type + ' · invalid', p.type));
    type.onfocus = () => { if (active !== i) select(i); };
    type.onchange = () => apply('type', Number(type.value), i);
    const message = el('td', {class: 'spatial-row-message'});
    const row = el('tr', {}, el('td', {}, pick), el('td', {}, time), el('td', {}, position), el('td', {}, type), message);
    return {p, row, pick, time, position, type, message};
  }
  // Rows are rebuilt only when the list of points has changed; otherwise only the values are refreshed, so the field
  // being typed in keeps the focus.
  function update() {
    const issues = issueList();
    if (controls.length !== points.length || controls.some((u, i) => u.p !== points[i])) {
      controls = points.map(tableRow); body.replaceChildren(...controls.map(u => u.row));
    }
    controls.forEach(({p, row, pick, time, position, type, message}, i) => {
      pick.setAttribute('aria-pressed', String(i === active));
      row.classList.toggle('spatial-selected', i === active); row.classList.toggle('spatial-invalid', !!issues[i]);
      for (const [input, value] of [[time, p.time], [position, p.position], [type, p.type]]) {
        if (input !== document.activeElement) input.value = Number.isFinite(value) ? String(value) : '';
      }
      message.textContent = issues[i];
    });
    positionTitle.textContent = opts.positionLabel(ctx.state);
    if (document.activeElement !== cursorInput) cursorInput.value = Number.isFinite(cursor) ? String(cursor) : '';
    insert.disabled = !Number.isFinite(cursor) || cursor < 0 || points.some(p => p.time === cursor);
    remove.disabled = active < 0; undo.disabled = !history.length; exportButton.disabled = !points.length || issues.some(Boolean);
    snapInput.checked = snap;
    notice.textContent = opts.warning?.(points, ctx) || ''; notice.hidden = !notice.textContent;
    draw();
  }
  return {
    mount(holder) {
      canvas = el('canvas', {class: 'spatial-timeline canvas', id: key + '-timeline', 'aria-label': 'Output timepoint timeline in seconds'});
      let pointer = null, dragSpan = 0, origin = 0;
      // Pointer on the timeline: near a dot it selects and drags the time, elsewhere it moves the cursor.
      const eventTime = (event, duration) => {
        const rect = canvas.getBoundingClientRect();
        return +(clamp((event.clientX - rect.left - 14) / Math.max(1, rect.width - 28), 0, 1) * duration).toFixed(6);
      };
      canvas.onpointerdown = event => {
        if (event.button !== 0 || pointer !== null) return;
        const rect = canvas.getBoundingClientRect(), duration = span(), t = eventTime(event, duration);
        const threshold = 10 * duration / Math.max(1, rect.width - 28);
        const i = points.reduce((best, p, k) => Math.abs(p.time - t) <= threshold &&
          (best < 0 || Math.abs(p.time - t) < Math.abs(points[best].time - t)) ? k : best, -1);
        if (i < 0 || Math.abs(event.clientY - rect.top - rect.height / 2) > 14) { setCursor(t); return; }
        select(i); startDrag(); dragSpan = duration; origin = event.clientX; pointer = event.pointerId;
        canvas.setPointerCapture(pointer);
      };
      canvas.onpointermove = event => {
        if (event.pointerId !== pointer || event.clientX === origin) return;
        origin = null;
        apply('time', eventTime(event, dragSpan));
      };
      canvas.onlostpointercapture = event => {
        if (event.pointerId === pointer) { pointer = null; endDrag(); }
      };
      new ResizeObserver(draw).observe(canvas);
      // Buttons, import and export, and the table.
      cursorInput = el('input', {id: key + '-cursor', type: 'number', min: '0', step: 'any', onchange: () => setCursor(cursorInput.valueAsNumber)});
      insert = el('button', {text: 'Insert at cursor', onclick: insertPoint});
      if (opts.chooseInsertType) {
        insertType = el('select', {'aria-label': 'Path type for new timepoints'});
        for (const [value, label] of opts.types) insertType.add(new Option(label, value));
        insertType.value = String(opts.newPoint.type);
      }
      remove = el('button', {text: 'Delete timepoint', onclick: deletePoint});
      undo = el('button', {text: 'Undo', onclick: undoEdit});
      snapInput = el('input', {type: 'checkbox', id: key + '-snap', onchange: () => { snap = snapInput.checked; }});
      const picker = el('input', {type: 'file', accept: '.txt,text/plain', 'aria-label': 'Import ' + opts.file.slice(1)});
      fileMessage = el('span', {class: 'subtle', role: 'status'});
      picker.onchange = async () => {
        const file = picker.files[0]; picker.value = ''; if (!file) return;
        try { fileMessage.textContent = 'Imported ' + importText(await file.text()) + '.'; }
        catch (error) { fileMessage.textContent = error.message; }
      };
      exportButton = el('button', {text: 'Export ' + opts.file.slice(1), onclick: () => download(opts.file.slice(1), text(), 'text/plain')});
      notice = el('p', {class: 'msg', role: 'status', hidden: true});
      positionTitle = el('th', {scope: 'col'});
      body = el('tbody');
      const table = el('table', {}, el('thead', {}, el('tr', {}, el('th', {scope: 'col', text: 'Timepoint'}),
        el('th', {scope: 'col', text: opts.timeLabel}), positionTitle,
        el('th', {scope: 'col', text: opts.typeLabel}), el('th', {scope: 'col', text: 'Validation'}))), body);
      holder.append(el('section', {class: 'spatial-timepoints'},
        el('h3', {text: opts.label}), canvas,
        el('div', {class: 'controls'}, el('label', {}, 'Output cursor (s) ', cursorInput), insert, remove, undo,
          insertType && el('label', {}, 'Path type for new timepoints (pantype) ', insertType),
          el('label', {}, snapInput, ' Speaker snap')),
        el('details', {open: true}, el('summary', {text: 'Exact timepoint values'}), el('div', {class: 'spatial-table'}, table)),
        el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Import ' + opts.file.slice(1), picker), exportButton, fileMessage), notice));
    },
    update,
    // Methods for the page, then the interface used by the speaker view.
    problem() {
      if (!points.length) return 'Enter at least one timepoint.';
      const issues = issueList(), first = issues.findIndex(Boolean);
      return first < 0 ? '' : 'Timepoint ' + (first + 1) + ' · ' + issues[first];
    },
    argument(tables) { tables[opts.file] = text(); return opts.file; },
    loadText(name, value) { if (name === opts.file) return importText(value); },
    save() {
      const preset = {[key]: text(), [key + 'Snap']: snap};
      if (insertType) preset[key + 'InsertType'] = Number(insertType.value);
      return preset;
    },
    restore(p) {
      if (typeof p[key] !== 'string') throw Error('Missing ' + opts.file.slice(1) + ' in the preset.');
      points = opts.decode(p[key]); nativeText = p[key]; active = points.length ? 0 : -1;
      cursor = points[0]?.time ?? 0; snap = !!p[key + 'Snap']; history = []; curveDraft = null;
      if (insertType) {
        const saved = p[key + 'InsertType'];
        insertType.value = String(opts.types.some(([value]) => value === saved) ? saved : opts.newPoint.type);
      }
    },
    get points() { return points; }, get active() { return active; }, get snap() { return snap; },
    get cursor() { return cursor; }, get curveDraft() { return curveDraft; }, span,
    select, beginDrag: startDrag, dragValue: apply, endDrag, applyCurve, insertDrawnPath
  };
};

// ---------------------------------------------------------------- MODULE: Speaker layout view
// Options: count state field, editor module key, turns mapping path types to −1, 0 or 1,
// whole(point, previous) for paths restricted to numbered speakers, drawPath, displayModes, positionCurve.
// displayModes may name the starting display ('Flat', 'Spiral' or 'Rings'); true starts with Flat.
CDP.modules.speakerLayoutView = (ctx, opts) => {
  const turn = 2 * Math.PI, key = opts.key || 'speakerLayoutView';
  const editor = () => ctx.module(opts.editor);
  const wrap = (n, count) => ((n % count) + count) % count;
  const direction = p => opts.turns[p?.type];
  const typeFor = sign => Number(Object.keys(opts.turns).find(key => opts.turns[key] === sign));
  const color = (dir, selected) => selected ? '#ffb178' : dir === 0 ? '#b7c8c4' : dir < 0 ? '#bcb1e2' : '#87c7c3';
  const legalPosition = (p, count) => Number.isFinite(p?.position) && p.position >= 0 && p.position <= count;
  // A native value below 1 is on the last-speaker-to-1 interval. Canonicalize exact 0 to the last speaker.
  const nativePosition = (value, count, snap) => {
    const rounded = snap ? Math.round(value) : +value.toFixed(5);
    return +wrap(rounded, count).toFixed(5) || count;
  };
  // Distance travelled between two timepoints, in speakers and with sign, for the direction given by the path type.
  function motion(from, to, count) {
    const d = to.position - from.position, dir = direction(from);
    if (!dir) return d;   // Direct is a dashed connector in the curve and a chord on the ring.
    return dir * d < 0 ? d + dir * count : d;
  }
  let ring, curve, mode, drawButton, reverse, duration, message;
  const defaultDisplay = ['Flat', 'Spiral', 'Rings'].includes(opts.displayModes) ? opts.displayModes : 'Flat';
  let display = defaultDisplay, drawing = false, pointer = null, curveDrag = null, ringHits = null;
  const count = () => ctx.state[opts.count];
  const usableCount = n => Number.isInteger(n) && n >= 2 && n <= 64;
  const coords = (event, canvas) => {
    const rect = canvas.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  };
  // Speaker 1 is at the front (top); numbers increase clockwise. xy() converts a position to pixels, position() the
  // reverse.
  function ringGeometry() {
    const n = count(), w = ring.clientWidth, h = ring.clientHeight, radius = Math.max(0, Math.min(w, h) / 2 - 39);
    if (!usableCount(n) || !radius) return null;
    const angle = p => (p - 1) * turn / n - Math.PI / 2;
    const xy = (p, r = radius) => ({x: w / 2 + r * Math.cos(angle(p)), y: h / 2 + r * Math.sin(angle(p))});
    const position = p => 1 + wrap(Math.atan2(p.x - w / 2, h / 2 - p.y), turn) * n / turn;
    return {n, w, h, radius, xy, position};
  }
  const interpolate = (from, to, f) => from + (to - from) * f;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function stroke(g, path, ink, width = 2) {
    g.beginPath(); g.moveTo(path[0].x, path[0].y);
    for (const p of path.slice(1)) g.lineTo(p.x, p.y);
    g.strokeStyle = ink; g.lineWidth = width; g.stroke();
  }
  function dot(g, p, radius, ink) {
    g.beginPath(); g.arc(p.x, p.y, radius, 0, turn); g.fillStyle = ink; g.fill();
  }
  function arrow(g, path, ink) {
    const i = Math.floor(path.length / 2), to = path[i], from = path[i - 1];
    if (path.length <= 2 && distance(from, to) < 14) return;
    const a = Math.atan2(to.y - from.y, to.x - from.x);
    const tip = path.length === 2 ? {x: (from.x + to.x) / 2, y: (from.y + to.y) / 2} : to;
    const wing = offset => ({x: tip.x - 8 * Math.cos(a + offset), y: tip.y - 8 * Math.sin(a + offset)});
    stroke(g, [wing(-Math.PI / 5), tip, wing(Math.PI / 5)], ink);
  }
  // Ring: speakers, one path per segment, one dot per timepoint, and the gesture being drawn.
  function drawRing() {
    const chart = surface(ring), geo = ringGeometry();
    ringHits = null;
    if (!chart || !geo) return;
    const g = chart.ctx, {n, w, h, radius, xy} = geo, ed = editor(), {points, active} = ed;
    // Spiral: start on the speaker ring and step inward a little per turn travelled (both directions count),
    // so distance from the centre shows turn order, not a value. Fixed step: drawn points never move when more are added.
    const travelled = [0];
    for (let i = 1; i < points.length; i++) {
      const step = legalPosition(points[i - 1], n) && legalPosition(points[i], n) && direction(points[i - 1]) !== undefined
        ? Math.abs(motion(points[i - 1], points[i], n)) : 0;
      travelled.push(travelled[i - 1] + step);
    }
    const spiral = turns => radius * Math.max(.3, 1 - .08 * turns);
    const spaced = (index, time) => {
      if (display === 'Spiral') return spiral(travelled[index] / n);
      if (display === 'Rings') return radius * interpolate(.24, 1, points.length > 2 ? Math.min(index, points.length - 2) / (points.length - 2) : 1);
      return radius;
    };
    g.beginPath(); g.arc(w / 2, h / 2, radius, 0, turn); g.strokeStyle = '#476564'; g.lineWidth = 1; g.stroke();
    g.font = '13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#b7c8c4'; g.fillText('Front', w / 2, h / 2 - radius - 30);
    for (let i = 1; i <= n; i++) {
      dot(g, xy(i), 3, '#b7c8c4');
      const p = xy(i, radius + 16); g.fillText(String(i), p.x, p.y);
    }
    // Segments, sampled at 12 steps per speaker interval; the pixel paths are kept for hit testing.
    const segments = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const p = points[i], q = points[i + 1], dir = direction(p);
      if (!legalPosition(p, n) || !legalPosition(q, n) || dir === undefined) continue;
      const r = spaced(i, p.time), rr = display === 'Spiral' ? spaced(i + 1) : spaced(i, q.time), delta = motion(p, q, n);
      if (!Number.isFinite(r + rr) || (p.position === q.position && r === rr)) continue;
      const count = dir === 0 ? 1 : Math.max(2, Math.ceil(Math.abs(delta) * 12));
      const path = Array.from({length: count + 1}, (_, j) => {
        const f = j / count;
        return xy(interpolate(p.position, p.position + delta, f), interpolate(r, rr, f));
      });
      const ink = color(dir, i === active);
      stroke(g, path, ink); arrow(g, path, ink);
      segments.push({i, path});
    }
    const anchors = points.map(p => legalPosition(p, n) && Number.isFinite(p.time) ? p : null).map((p, i) => p && xy(p.position, spaced(i, p.time)));
    anchors.forEach((p, i) => { if (p && i !== active) dot(g, p, 4, '#cce0d4'); });
    if (anchors[active]) dot(g, anchors[active], 7, '#ffb178');
    else if (points[active]) {
      g.fillStyle = '#ff8b87'; g.fillText('Selected position outside this ring', w / 2, h / 2);
    }
    if (pointer?.trail?.length > 1) {
      // In Spiral, the gesture moves inward a little per turn, so turns and reversals do not overlap while drawing.
      const travel = [0];
      for (let i = 1; i < pointer.trail.length; i++) travel.push(travel[i - 1] + Math.abs(pointer.trail[i] - pointer.trail[i - 1]));
      // The gesture continues the spiral from the timepoint at or before the output cursor.
      let from = 0;
      points.forEach((p, i) => { if (p.time <= ed.cursor) from = travelled[i]; });
      stroke(g, pointer.trail.map((p, i) => xy(p, display === 'Spiral' ? spiral((from + travel[i]) / n) : radius)), '#f2d89a', 3);
    }
    ringHits = {anchors, segments};
  }
  // Nearest dot within 12 pixels; the active one wins a tie.
  function chooseAnchor(anchors, where, active) {
    let pick = -1, best = 12;
    anchors.forEach((p, i) => {
      if (!p) return;
      const d = distance(p, where);
      if (d < best || (d === best && i === active)) { pick = i; best = d; }
    });
    return pick;
  }
  // Nearest path within 9 pixels.
  function segmentAt(segments, where) {
    let pick = -1, best = 9;
    for (const {i, path} of segments) for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j], dx = b.x - a.x, dy = b.y - a.y;
      const f = clamp(((where.x - a.x) * dx + (where.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      const d = distance(where, {x: a.x + f * dx, y: a.y + f * dy});
      if (d < best) { pick = i; best = d; }
    }
    return pick;
  }
  // Turns a drawn gesture into timepoints: one at the start, at each speaker passed, at each reversal and at the end,
  // timed by the distance travelled.
  function finishDrawing(trail, n, requested) {
    const ed = editor(), marks = [{position: trail[0], travel: 0}];
    let last = trail[0], sign = 0, travel = 0;
    const mark = (position, t) => {
      if (t > marks.at(-1).travel) marks.push({position, travel: t});
    };
    for (const position of trail.slice(1)) {
      const nextSign = Math.sign(position - last);
      if (!nextSign) continue;
      if (sign && nextSign !== sign) mark(last, travel);
      sign = nextSign;
      const first = sign > 0 ? Math.floor(last) + 1 : Math.ceil(last) - 1;
      for (let speaker = first; sign * (speaker - position) <= 0; speaker += sign) {
        mark(speaker, travel + Math.abs(speaker - last));
      }
      travel += Math.abs(position - last);
      last = position;
    }
    mark(last, travel);
    const snapped = [];
    for (const p of marks) {
      const position = ed.snap ? Math.round(p.position) : +p.position.toFixed(5);
      if (snapped.at(-1)?.position !== position) snapped.push({...p, position});
    }
    if (snapped.length < 2) return;
    // Keep distinct CDP sample times if parts of a gesture are very short.
    const spacing = 1 / ctx.rate, total = Math.max(requested, (snapped.length - 1) * spacing);
    const start = ed.cursor, end = start + total;
    let previous = start - spacing;
    const points = snapped.map((p, i) => {
      const next = snapped[i + 1], prior = snapped[i - 1];
      const delta = next ? next.position - p.position : p.position - prior.position;
      const time = i === 0 ? start : next ? clamp(start + total * p.travel / travel, previous + spacing, end - (snapped.length - 1 - i) * spacing) : end;
      previous = time;
      return {time, position: nativePosition(p.position, n, false), type: typeFor(Math.sign(delta))};
    });
    if (!ed.insertDrawnPath(points, total)) message.textContent = 'Put existing timepoints in time order before drawing.';
    else message.textContent = total > requested ? 'Drawn path extended to ' + seconds(total) + ' to keep timepoints distinct.' : '';
  }
  // Adds a pointer position to the gesture, unwrapped across the front. Positions near the centre are ignored because
  // the angle is unreliable there.
  function recordAngle(p, geo) {
    if (distance(p, {x: geo.w / 2, y: geo.h / 2}) < geo.radius * .35) return;
    const last = pointer.trail.at(-1), value = geo.position(p);
    const step = wrap(value - last + geo.n / 2, geo.n) - geo.n / 2;
    if (Math.abs(step) > .005) pointer.trail.push(last + step);
  }
  // Pointer on the ring: draws a path in draw mode; otherwise drags a timepoint or selects a segment.
  function wireRing() {
    ring.onpointerdown = event => {
      if (event.button !== 0 || pointer) return;
      const geo = ringGeometry(), ed = editor();
      if (!geo || !ringHits) return;
      const p = coords(event, ring), nearRim = Math.abs(distance(p, {x: geo.w / 2, y: geo.h / 2}) - geo.radius) <= 18;
      if (drawing) {
        if (!nearRim) return;
        const seconds = duration.valueAsNumber;
        if (!(seconds > 0) || !(ed.cursor >= 0) || !Number.isFinite(ed.cursor + seconds)) {
          message.textContent = 'Enter a draw duration above 0 s and a valid output cursor.'; return;
        }
        pointer = {id: event.pointerId, trail: [geo.position(p)], seconds};
      } else {
        const anchor = chooseAnchor(ringHits.anchors, p, ed.active);
        if (anchor < 0) {
          const index = segmentAt(ringHits.segments, p);
          if (index >= 0) ed.select(index);
          return;
        }
        ed.select(anchor); ed.beginDrag();
        // Follow the drag unwrapped, as the position curve does, so the direction of the drag sets the path type.
        const points = ed.points.map(q => ({...q})), values = curveModel(points, geo.n, null);
        pointer = {id: event.pointerId, origin: p, index: anchor, points, values, last: values[anchor]};
      }
      ring.setPointerCapture(event.pointerId);
    };
    ring.onpointermove = event => {
      if (event.pointerId !== pointer?.id) return;
      const geo = ringGeometry(); if (!geo) return;
      const p = coords(event, ring), ed = editor();
      if (pointer.trail) { recordAngle(p, geo); drawRing(); return; }
      if (pointer.origin && !distance(pointer.origin, p)) return;
      pointer.origin = null;
      const {index, points, values} = pointer;
      const point = {...points[index]}, before = points[index - 1], after = points[index + 1];
      const snap = ed.snap || opts.whole?.(point, before);
      if (!Number.isFinite(pointer.last)) { ed.dragValue('position', nativePosition(geo.position(p), geo.n, snap)); return; }
      if (distance(p, {x: geo.w / 2, y: geo.h / 2}) < geo.radius * .35) return;
      pointer.last += wrap(geo.position(p) - pointer.last + geo.n / 2, geo.n) - geo.n / 2;
      const value = snap ? Math.round(pointer.last) : +pointer.last.toFixed(5);
      const incoming = value - values[index - 1], outgoing = values[index + 1] - value;
      let kind = before?.type, draft = null;
      if ((direction(before) && Math.abs(incoming) >= geo.n) || (after && direction(point) && Math.abs(outgoing) >= geo.n)) {
        draft = {index, time: point.time, position: value};
      } else {
        point.position = nativePosition(value, geo.n, false);
        if (direction(before) && incoming) kind = typeFor(Math.sign(incoming));
      }
      ed.applyCurve(point, kind, draft);
    };
    ring.onpointerup = event => {
      if (event.pointerId !== pointer?.id || !pointer.trail) return;
      const geo = ringGeometry(); if (!geo) return;
      recordAngle(coords(event, ring), geo);
      const {trail, seconds} = pointer; pointer = null;
      finishDrawing(trail, geo.n, seconds);
      drawRing();
    };
    ring.onlostpointercapture = event => {
      if (event.pointerId !== pointer?.id) return;
      if (!pointer.trail) editor().endDrag(true);
      pointer = null;
      drawRing();
    };
  }
  // Continuous positions for the curve view: each point is placed at the previous one plus the distance travelled, so
  // full turns stay visible.
  function curveModel(points, n, draft) {
    const positions = [];
    points.forEach((p, i) => {
      if (!legalPosition(p, n)) positions.push(NaN);
      else if (Number.isFinite(positions[i - 1])) positions.push(positions[i - 1] + motion(points[i - 1], p, n));
      else positions.push(p.position);
    });
    if (draft) positions[draft.index] = draft.position;
    return positions;
  }
  // Scales of the curve view. The vertical range has one full turn of margin on both sides.
  function axes(positions) {
    const ed = editor(), n = count(), width = Math.max(1, curve.clientWidth - 57), height = Math.max(1, curve.clientHeight - 37);
    let lo = Infinity, hi = -Infinity;
    for (const p of positions) if (Number.isFinite(p)) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
    if (lo === Infinity) { lo = 1; hi = n; }
    lo = Math.floor(lo - n); hi = Math.ceil(hi + n);
    const scale = height / (hi - lo), duration = ed.span();
    const x = t => 42 + width * t / duration, y = p => 12 + (hi - p) * scale;
    return {lo, hi, x, y, duration, unitsPerPixel: 1 / scale, secsPerPixel: duration / width};
  }
  // Position curve: horizontal lines are speakers, dashed segments are direct paths, red is a draft that cannot be
  // written.
  function drawCurve() {
    const chart = surface(curve), n = count();
    if (!chart || !usableCount(n)) return;
    const ed = editor(), {points, active, cursor, curveDraft} = ed;
    const {ctx: g, w, h} = chart, values = curveModel(points, n, curveDraft);
    const {lo, hi, x, y, duration, unitsPerPixel} = curveDrag?.axes || axes(values);
    const stride = Math.max(1, Math.ceil(9 * unitsPerPixel));
    g.font = (unitsPerPixel > .075 ? '10px' : '12px') + ' system-ui';
    g.fillStyle = '#b7c8c4'; g.textBaseline = 'middle'; g.textAlign = 'right';
    for (let p = lo; p <= hi; p += stride) {
      const yy = y(p);
      line(g, x(0), yy, x(duration), yy, '#355052');
      g.fillText(String(wrap(p - 1, n) + 1), 34, yy);
    }
    if (cursor >= 0 && cursor <= duration) line(g, x(cursor), y(hi), x(cursor), y(lo), '#698987');
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText('0 s', x(0), h - 5);
    g.textAlign = 'right'; g.fillText(seconds(duration), w - 15, h - 5);
    const dots = points.map((p, i) => {
      const time = curveDraft?.index === i ? curveDraft.time : p.time;
      return Number.isFinite(time) && time >= 0 && Number.isFinite(values[i]) ? {x: x(time), y: y(values[i])} : null;
    });
    g.save();
    g.beginPath(); g.rect(x(0) - 8, 3, x(duration) - x(0) + 16, h - 24); g.clip();
    for (let i = 0; i + 1 < points.length; i++) {
      if (!dots[i] || !dots[i + 1]) continue;
      const dir = direction(points[i]), invalid = curveDraft && (curveDraft.index === i || curveDraft.index === i + 1);
      g.setLineDash(dir === 0 ? [5, 4] : []);
      stroke(g, [dots[i], dots[i + 1]], invalid ? '#ff8b87' : color(dir, i === active));
    }
    g.setLineDash([]);
    dots.forEach((p, i) => { if (p) dot(g, p, i === active ? 7 : 4, curveDraft?.index === i ? '#ff8b87' : i === active ? '#ffb178' : '#cce0d4'); });
    g.restore();
  }
  // New time of a dragged point, kept between its neighbours.
  function curveTime(point, before, after, offset, duration) {
    if (!offset) return point.time;
    const earlier = before?.time ?? 0, later = after?.time ?? duration;
    if (!Number.isFinite(earlier + later) || later < earlier) return point.time;
    const gap = Math.min(1e-6, (later - earlier) / 4);
    return clamp(+(point.time + offset).toFixed(6), before ? earlier + gap : 0, after ? later - gap : duration);
  }
  // Pointer on the curve: horizontal drag changes the time, vertical drag the position. A move of a full turn or more
  // is kept as a draft with a message.
  function wireCurve() {
    curve.onpointerdown = event => {
      if (event.button !== 0 || curveDrag || !usableCount(count())) return;
      const n = count(), ed = editor(), points = ed.points.map(p => ({...p})), draft = ed.curveDraft;
      const values = curveModel(points, n, draft), a = axes(values), origin = coords(event, curve);
      const dots = points.map((p, i) => Number.isFinite(values[i]) ? {x: a.x(draft?.index === i ? draft.time : p.time), y: a.y(values[i])} : null);
      const index = chooseAnchor(dots, origin, ed.active);
      if (index < 0) return;
      ed.select(index); ed.beginDrag();
      curveDrag = {id: event.pointerId, index, values, n, axes: a, origin, points};
      curve.setPointerCapture(event.pointerId);
    };
    curve.onpointermove = event => {
      if (event.pointerId !== curveDrag?.id) return;
      const {index, values, n, axes, origin, points} = curveDrag, ed = editor(), p = coords(event, curve);
      const point = {...points[index]}, before = points[index - 1], after = points[index + 1];
      const dx = p.x - origin.x, dy = origin.y - p.y;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2 && !curveDrag.moved) return;
      curveDrag.moved = true;
      point.time = curveTime(point, before, after, Math.abs(dx) < 2 ? 0 : dx * axes.secsPerPixel, axes.duration);
      const movingPosition = Math.abs(dy) >= 2 || ed.curveDraft?.index === index;
      let kind = before?.type, draft = null;
      if (movingPosition) {
        let value = values[index] + dy * axes.unitsPerPixel;
        if (ed.snap || opts.whole?.(point, before)) value = Math.round(value);
        else value = +value.toFixed(5);
        const incoming = value - values[index - 1], outgoing = values[index + 1] - value;
        if ((direction(before) && Math.abs(incoming) >= n) || (after && direction(point) && Math.abs(outgoing) >= n)) {
          draft = {index, time: point.time, position: value};
        } else {
          point.position = nativePosition(value, n, false);
          if (direction(before) && incoming) kind = typeFor(Math.sign(incoming));
        }
      }
      ed.applyCurve(point, kind, draft);
    };
    curve.onlostpointercapture = event => {
      if (event.pointerId !== curveDrag?.id) return;
      curveDrag = null;
      editor().endDrag(true); drawCurve();
    };
  }
  // Redraws both views and sets the state of the Reverse button.
  function update() {
    const {points, active} = editor();
    if (reverse) reverse.disabled = active < 0 || active >= points.length - 1 || !direction(points[active]);
    drawRing(); if (curve) drawCurve();
  }
  return {
    mount(holder) {
      ring = el('canvas', {class: 'spatial-ring canvas', id: key + '-ring', 'aria-label': 'Speaker ring. Select a timepoint and drag to change its position.'});
      const controls = el('div', {class: 'controls'});
      if (opts.displayModes) {
        mode = el('select', {'aria-label': 'Speaker layout display', onchange: () => { display = mode.value; drawRing(); }});
        for (const name of ['Flat', 'Spiral', 'Rings']) mode.add(new Option(name));
        mode.value = display;
        controls.append(el('label', {}, 'Display ', mode));
      }
      if (opts.drawPath) {
        drawButton = el('button', {text: 'Draw path', 'aria-pressed': 'false', onclick: () => {
          drawing = !drawing; drawButton.setAttribute('aria-pressed', String(drawing));
          if (drawing) drawButton.classList.add('primary'); else drawButton.classList.remove('primary');
        }});
        duration = el('input', {type: 'number', min: '0', step: 'any', value: '2'});
        reverse = el('button', {text: 'Reverse direction', onclick: () => {
          const ed = editor(), p = ed.points[ed.active];
          ed.dragValue('type', typeFor(-direction(p)));
        }});
        message = el('span', {class: 'msg', role: 'status'});
        controls.append(drawButton, el('label', {}, 'Draw duration (s) ', duration), reverse, message);
      }
      const section = el('section', {class: 'spatial-layout'}, el('h3', {text: 'Speaker layout'}),
        controls.childNodes.length ? controls : null, ring);
      if (opts.positionCurve) {
        curve = el('canvas', {class: 'spatial-ring canvas', id: key + '-curve', 'aria-label': 'Position curve in output seconds. Drag a timepoint to change its time or position.'});
        const graph = el('section', {class: 'spatial-layout'}, el('h3', {text: 'Position curve'}),
          el('p', {class: 'subtle', text: 'Position (pan-position) over output time (s). Direct paths are dashed.'}), curve);
        holder.append(el('div', {style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:1rem;align-items:end'}, section, graph));
        wireCurve(); new ResizeObserver(drawCurve).observe(curve);
      } else holder.append(section);
      wireRing(); new ResizeObserver(drawRing).observe(ring);
    },
    update,
    save() { return mode ? {[key + 'Display']: display} : {}; },
    restore(p) {
      if (!mode) return;
      const saved = p[key + 'Display'];
      mode.value = display = ['Flat', 'Spiral', 'Rings'].includes(saved) ? saved : defaultDisplay;
    }
  };
};
// ---------------------------------------------------------------- MODULE: Multichannel monitor
// Options: none for a clockwise ring with speaker 1 at front. The shell supplies the decoded render.
// Build a separate stereo audition source. The shell keeps the original WAV for download.
CDP.modules.multichannelMonitor = () => {
  const storageKey = 'cdp-multichannel-monitor-level';
  // The monitor level is stored in the browser, not in the preset.
  let audio, panel, solo, level, meterList, meters = [];
  let wave, auditionURL = '', metadata = null, animation = 0, lastWindow = -1;
  let volume = 0.8;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null && Number.isFinite(Number(saved))) volume = clamp(Number(saved), 0, 1);
  } catch (_) {}

  // Writes a 16-bit stereo WAV for listening: a constant-power fold-down of the ring, or one channel at equal level
  // on both sides.
  function stereoPreview(w, channel) {
    const frames = w.pcm[0].length, data = new ArrayBuffer(44 + frames * 4), header = new DataView(data);
    const bytes = new Uint8Array(data);
    for (const [at, text] of [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']]) {
      for (let i = 0; i < text.length; i++) bytes[at + i] = text.charCodeAt(i);
    }
    header.setUint32(4, bytes.length - 8, true); header.setUint32(16, 16, true);
    header.setUint16(20, 1, true); header.setUint16(22, 2, true);
    header.setUint32(24, w.rate, true); header.setUint32(28, w.rate * 4, true);
    header.setUint16(32, 4, true); header.setUint16(34, 16, true); header.setUint32(40, frames * 4, true);
    const gains = w.pcm.map((_, i) => {
      if (channel >= 0) return i === channel ? [Math.SQRT1_2, Math.SQRT1_2] : [0, 0];
      const pan = Math.sin(i * 2 * Math.PI / w.channels), angle = (pan + 1) * Math.PI / 4;
      return [Math.cos(angle), Math.sin(angle)];
    });
    if (channel < 0) {
      // The row-sum bound remains fixed throughout playback, even for fully correlated channels.
      const sums = gains.reduce(([left, right], [l, r]) => [left + l, right + r], [0, 0]);
      const gain = 0.9 / Math.max(1, ...sums);
      for (const pair of gains) { pair[0] *= gain; pair[1] *= gain; }
    }
    const contributors = w.pcm.map((samples, i) => ({samples, gains: gains[i]})).filter((_, i) => channel < 0 || channel === i);
    for (let frame = 0; frame < frames; frame++) {
      let left = 0, right = 0;
      for (const {samples, gains: [l, r]} of contributors) {
        const sample = clamp(samples[frame], -1, 1); left += sample * l; right += sample * r;
      }
      header.setInt16(44 + frame * 4, Math.round(left * 32767), true);
      header.setInt16(46 + frame * 4, Math.round(right * 32767), true);
    }
    return bytes;
  }
  // Changes the listening file and keeps the playback position; the position is restored when the new file has
  // loaded.
  function audition(time, playing) {
    if (!wave) return;
    const url = blobURL([stereoPreview(wave, Number(solo.value))], 'audio/wav');
    audio.pause();
    audio.src = url;
    if (auditionURL) URL.revokeObjectURL(auditionURL);
    auditionURL = url;
    metadata = {time, playing};
    lastWindow = -1;
    updateMeters();
  }
  // Peak of each native channel in the current 50 ms window.
  function updateMeters() {
    if (!wave) return;
    const width = Math.max(1, Math.round(wave.rate * 0.05)), frames = wave.pcm[0].length;
    const start = Math.min(Math.floor((metadata?.time ?? audio.currentTime) * wave.rate / width) * width, Math.max(0, frames - width));
    if (start === lastWindow) return;
    lastWindow = start;
    meters.forEach(({meter, value}, channel) => {
      const samples = wave.pcm[channel];
      let peak = 0;
      for (let i = start, end = Math.min(start + width, frames); i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
      meter.value = Math.min(1, peak);
      value.textContent = peak > 0 ? fmt(20 * Math.log10(peak), 1) + ' dBFS' : '−∞ dBFS';
    });
  }
  function tick() {
    updateMeters();
    if (!audio.paused) animation = requestAnimationFrame(tick);
  }
  // Built once, then filled after every render by monitorAudio.
  return {
    mountResult(holder) {
      audio = $('outAudio');
      audio.setAttribute('controlslist', 'nodownload');
      level = el('input', {type: 'range', min: '0', max: '1', step: '0.01', value: volume,
        oninput: () => { audio.volume = Number(level.value); }});
      audio.volume = volume;
      audio.addEventListener('volumechange', () => {
        level.value = String(audio.volume);
        try { localStorage.setItem(storageKey, String(audio.volume)); } catch (_) {}
      });
      solo = el('select', {'aria-label': 'Listen', onchange: () => audition(metadata?.time ?? audio.currentTime, metadata?.playing ?? !audio.paused)});
      meterList = el('ul', {class: 'spatial-meters', 'aria-label': 'Rendered channel peak levels'});
      panel = el('section', {class: 'spatial-monitor', hidden: true}, el('h3', {text: 'Multichannel monitor'}),
        el('div', {class: 'controls'}, el('label', {}, 'Listen ', solo), el('label', {}, 'Monitor level ', level)),
        el('p', {class: 'subtle', text: 'Listening only. Meters show native channels. The WAV download retains the native render.'}), meterList);
      holder.append(panel);
      audio.addEventListener('loadedmetadata', () => {
        if (!metadata) return;
        const {time, playing} = metadata; metadata = null;
        audio.currentTime = Math.min(time, audio.duration);
        updateMeters();
        if (playing) audio.play().catch(() => {});
      });
      audio.addEventListener('play', () => { cancelAnimationFrame(animation); tick(); });
      audio.addEventListener('pause', () => { cancelAnimationFrame(animation); updateMeters(); });
      audio.addEventListener('seeked', updateMeters);
    },
    monitorAudio(render) {
      wave = render;
      const previous = Number(solo.value);
      solo.replaceChildren(new Option('Stereo fold-down', -1), ...wave.pcm.map((_, i) => new Option('Solo speaker ' + (i + 1), i)));
      solo.value = previous >= 0 && previous < wave.channels && meters.length ? previous : -1;
      meters = wave.pcm.map((_, i) => {
        const name = 'Speaker ' + (i + 1), meter = el('meter', {min: '0', max: '1', value: '0', 'aria-label': name + ' peak'});
        const value = el('span', {class: 'mono subtle'});
        return {meter, value, item: el('li', {}, el('span', {text: name}), meter, value)};
      });
      meterList.replaceChildren(...meters.map(m => m.item));
      panel.hidden = false;
      audition(0, false);
    }
  };
};

// ---------------------------------------------------------------- MODULE: Delay tap editor (REVERB TAPDELAY)
// Delay taps written as the CDP tap file: one "time amp [pan]" line per tap (tdelaymain.cpp, dev/externals/reverb).
// CDP's rules, mirrored here: times in seconds and rising (a repeated non-zero time is ignored with a warning, an
// earlier time is an error, so the file is written in time order); a time below one sample is a time-zero tap, which
// sets the level and pan of the direct sound, and CDP then ignores the mix argument; amp 0–1; pan optional and
// unbounded: −1 left, 0 centre, +1 right, constant power between the speakers, beyond ±1 one speaker only with
// inverse-square attenuation (pancalc()). A pan value on any line makes the output stereo; a line without one is
// centred. Lines starting with ';' are comments, kept in place; empty lines are skipped.
// Views on one delay-time axis: Gain (a stem per tap: drag the head for time and amp), Pan (drag for time and pan;
// speakers at ±1, the distance zone beyond), and Heard echoes (read-only: the level each tap and its feedback repeats
// reach each output channel for a unit impulse, from a JS model of the engine's gain rule and feedback loop). Below:
// Total time sets the length of the axis; a change offers to keep or rescale the tap times. Drags stay inside it.
// One row per tap with sliders and numbers for time, gain and pan, and the heard level per channel, in a collapsible
// section named Details (closed by default).
// The text in the Data files panel is the same file both ways (loadText). Presets store the file text under opts.key.
// opts: {key ('taps'), file, label, init (text), pan (true: offer the pan column), gain, feedback, mix (field ids read
// by the engine model), forceStereo (always write pan values), params(ctx, {n, sums, mixInput}) → {tapgain, mix,
// feedback} (values computed by the page instead of fields), extraRows(taps, pancalc, rate, stereo) → [{t, a, p}] (taps
// the page appends after the last one)}
CDP.modules.delayTaps = function (ctx, opts) {
  const key = opts.key || 'taps', file = opts.file, fileName = file.split('/').at(-1), usePan = opts.pan !== false;
  const P = 'tap';   // element id prefix
  const clean = v => Number(Number(v).toFixed(6));
  const dB = g => g > 0 ? 20 * Math.log10(g) : -Infinity;
  const dbText = g => g > 0 ? (dB(g) >= 0 ? '+' : '−') + fmt(Math.abs(dB(g)), 1) + ' dB' : '−∞';
  const panText = p => p === 0 ? '0' : (p > 0 ? '+' : '−') + fmt(Math.abs(p), 3);
  const panInk = p => { const k = clamp((p + 1) / 2, 0, 1); return 'rgb(' + Math.round(127 + 113 * k) + ',' + Math.round(209 - 41 * k) + ',' + Math.round(199 - 95 * k) + ')'; };
  const INK = {grid: '#2f4a4c', text: '#9db5b0', on: '#ffffff', bad: '#e07a6a', direct: '#ffb178', ignored: '#5d7573', left: '#7fd1c7', right: '#f0a868', mono: '#9cc5d6'};
  // rows are the lines of the tap file: taps {t, a, p} and comments.
  let rows = [], stereo = usePan, span = 1, panRange = 2, selected = null, drag = null, loadNote = '';
  const taps = () => rows.filter(r => r.comment === undefined);
  // CDP's pancalc(): constant power inside the speakers, one speaker and 1/distance² outside.
  function pancalc(p) {
    const rel = Math.abs(p);
    if (rel <= 1) { const reldist = 1.4142136 / Math.sqrt(1 + rel * rel), k = (p + 1) / 2; return [(1 - k) * reldist, k * reldist]; }
    const reldist = Math.sqrt(rel * rel + 1) / 1.4142136, inv = 1 / (reldist * reldist);
    return p < 0 ? [inv, 0] : [0, inv];
  }
  // The taps in file order (time order; ties keep their order), as written.
  const ordered = () => taps().map((r, i) => [r, i]).sort((a, b) => (a[0].t - b[0].t) || (a[1] - b[1])).map(([r]) => r);
  function text() {
    const list = ordered(); let k = 0;
    return rows.map(r => r.comment !== undefined ? ';' + r.comment
      : tapLine(list[k++])).concat(extras().map(tapLine)).join('\n') + '\n';
    function tapLine(q) { return cdpNumber(clean(q.t)) + ' ' + cdpNumber(clean(q.a)) + (stereo ? ' ' + cdpNumber(clean(q.p)) : ''); }
  }
  // Reads a tap file as CDP's sscanf("%lf%lf%lf") does: two or three leading numbers per line.
  function parse(src) {
    const out = []; let three = false, two = false, blank = 0, n = 0;
    for (const [i, raw] of src.split('\n').entries()) {
      const line = raw.replace(/\r$/, '');
      if (line === '') continue;
      if (line.startsWith(';')) { out.push({comment: line.slice(1)}); continue; }
      if (!line.trim()) { blank++; continue; }
      const nums = [];
      for (const w of line.trim().split(/\s+/).slice(0, 3)) { const v = parseFloat(w); if (!Number.isFinite(v)) break; nums.push(v); }
      if (nums.length < 2) throw Error('Line ' + (i + 1) + ': CDP needs a time and an amplitude (“' + line.trim() + '”).');
      if (nums.length === 3) three = true; else two = true;
      out.push({t: nums[0], a: nums[1], p: nums[2] ?? 0}); n++;
    }
    const times = out.filter(r => r.comment === undefined).map(r => r.t);
    const notes = [n + (n === 1 ? ' tap' : ' taps'), three ? 'stereo (pan values)' : 'mono (no pan values)'];
    if (three && two) notes.push('lines without a pan are centred (pan 0), as CDP reads them');
    if (times.some((t, i) => i && t < times[i - 1])) notes.push('times out of order, which CDP rejects: the editor writes them in time order');
    if (blank) notes.push(blank + ' line(s) holding only spaces left out (CDP rejects them)');
    return {rows: out, stereo: three, note: notes.join(' · ')};
  }
  // Takes a parsed file as the new list and fits the views to it.
  function adopt(parsed) {
    rows = parsed.rows; stereo = usePan && (!!opts.forceStereo || parsed.stereo); selected = taps()[0] || null; loadNote = parsed.note;
    fitSpan(); fitPan();
  }
  function fitSpan() { const last = Math.max(0, ...taps().map(r => r.t).filter(Number.isFinite)); span = niceSpan(Math.max(.1, last * 1.15)); }
  function fitPan() { const m = Math.max(1, ...taps().map(r => Math.abs(r.p)).filter(Number.isFinite)); panRange = [1, 2, 4, 8, 16, 32, 64].find(v => v >= m * 1.05) || 64; }
  function niceSpan(s) { const e = 10 ** Math.floor(Math.log10(s)), m = s / e; return clean((m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e); }

  // ---- engine model (tdelaymain.cpp + tapdelay in reverberator.cpp)
  // Per output channel c, tap i carries k = amp·gain_c(pan). G = tapgain · ntaps / max_c Σ|k|. The delay line returns
  // y(n) = Σ k·G/ntaps · w(n − D), w(n) = x(n) + feedback·y(n − 1), D = (int)(time · rate). The output is
  // (y·(1 − mix) + x·mix)·G, or y·G when a time-zero tap replaces the mix. So a tap is heard at k·G²·(1 − mix)/ntaps.
  // opts.extraRows(taps, pancalc, rate, stereo) → taps the page adds after the last one (RTX TAPDELAY: a silent carrier tap).
  function extras() {
    const list = ordered(); if (!opts.extraRows || !list.length || list.some(r => !Number.isFinite(r.t) || !Number.isFinite(r.a) || !Number.isFinite(r.p))) return [];
    return opts.extraRows(list, pancalc, ctx.rate, stereo).map(r => ({...r, extra: true}));
  }
  function model() {
    const rate = ctx.rate, s = ctx.state, list = [], status = new Map();
    let last = 0, mixInput = true;
    for (const r of [...ordered(), ...extras()]) {
      let t = r.t;
      if (t >= 0 && t < 1 / rate) { t = 0; mixInput = false; status.set(r, 'direct'); }
      if (last !== 0 && t === last) { status.set(r, 'duplicate'); continue; }
      last = t; list.push({r, t, D: Math.trunc(t * rate), k: stereo ? pancalc(r.p).map(g => r.a * g) : [r.a]});
    }
    const chans = stereo ? 2 : 1, n = list.length;
    const sums = Array.from({length: chans}, (_, c) => list.reduce((a, q) => a + Math.abs(q.k[c]), 0));
    // opts.params(ctx, {n, sums, mixInput}) → {tapgain, mix, feedback}: values the page computes for the command (RTX TAPDELAY).
    const given = opts.params ? opts.params(ctx, {n, sums, mixInput}) : {tapgain: s[opts.gain] ?? .25, mix: s[opts.mix] ?? 0, feedback: s[opts.feedback] ?? 0};
    const tapgain = given.tapgain, mix = Math.fround(given.mix), wet = 1 - mix, fb = Math.fround(given.feedback);
    const fail = sums.findIndex(v => v === 0);
    const G = fail >= 0 || !n ? 0 : tapgain * n / Math.max(...sums);
    const scale = G * G / Math.max(n, 1) * (mixInput ? wet : 1);
    for (const q of list) q.heard = q.k.map(k => k * scale);
    // tailUnscaled: in mono output CDP does not apply G to the tail after the source ends (TAPDELAY-005).
    return {list, status, chans, n, sums, fail, G, mixInput, mix, wet, fb, dry: mixInput ? mix * G : 0, rate, tailUnscaled: chans === 1, args: given};
  }
  // Heard echoes of a unit impulse up to `seconds`: the taps and their feedback repeats, per channel, as
  // sample index → level. Repeats below −120 dB are dropped; at most 20000 echoes are kept per channel.
  function echoes(m, seconds) {
    const lim = Math.ceil(seconds * m.rate), out = [];
    let truncated = false;
    for (let c = 0; c < m.chans; c++) {
      const coef = m.list.map(q => ({D: q.D, k: q.k[c] * m.G / m.n})), total = new Map();
      let order = new Map();
      for (const q of coef) if (q.D <= lim && q.k) order.set(q.D, (order.get(q.D) || 0) + q.k);
      for (let pass = 0; order.size && pass < 2000; pass++) {
        for (const [i, v] of order) total.set(i, (total.get(i) || 0) + v);
        if (!m.fb || total.size > 20000) { truncated ||= total.size > 20000; break; }
        const next = new Map();
        for (const [i, v] of order) for (const q of coef) {
          const j = i + 1 + q.D; if (j > lim) continue;
          next.set(j, (next.get(j) || 0) + m.fb * q.k * v);
        }
        for (const [j, v] of next) if (Math.abs(v) < 1e-6) next.delete(j);
        order = next;
      }
      const gain = m.G * (m.mixInput ? m.wet : 1);
      out.push([...total].map(([i, v]) => [i / m.rate, v * gain]).sort((a, b) => a[0] - b[0]));
    }
    return {chans: out, truncated};
  }

  // First problem that CDP would refuse, or ''.
  function problem() {
    const list = taps();
    if (!list.length) return 'Enter at least one delay tap.';
    for (const r of ordered()) {
      const n = ordered().indexOf(r) + 1;
      if (!Number.isFinite(r.t) || r.t < 0) return 'Delay tap ' + n + ': time must be 0 s or more.';
      if (!Number.isFinite(r.a) || r.a < 0 || r.a > 1) return 'Delay tap ' + n + ': gain (amp) must be 0 to 1.';
      if (stereo && !Number.isFinite(r.p)) return 'Delay tap ' + n + ': enter a pan value.';
    }
    const m = model();
    if (m.fail >= 0) return m.chans === 1 ? 'At least one delay tap needs a gain above 0 (CDP cannot build the delay line).'
      : 'No delay tap reaches the ' + (m.fail ? 'right' : 'left') + ' channel (every pan is ' + (m.fail ? '−1 or below' : '+1 or above') + ', or the gain is 0). CDP then fails to build that delay line: move one tap ' + (m.fail ? 'right of −1.' : 'left of +1.');
    return '';
  }

  // Lane coordinates. Gain is linear, pan is centred, echoes are in dB with a floor of −72 dB.
  // ---- drawing
  const lanes = {gain: P + 'Gain', pan: P + 'Pan', echo: P + 'Echoes'};
  const xOf = (t, w) => 8 + clamp(t / span, -.02, 1.02) * (w - 16), tOf = (x, w) => (x - 8) / (w - 16) * span;
  const yGain = (a, h) => h - 14 - a * (h - 26), aOf = (y, h) => (h - 14 - y) / (h - 26);
  const yPan = (p, h) => h / 2 - p / panRange * (h / 2 - 10), pOf = (y, h) => (h / 2 - y) / (h / 2 - 10) * panRange;
  const ECHO_FLOOR = -72;
  const yEcho = (g, h) => 12 + clamp(dB(g) / ECHO_FLOOR, 0, 1) * (h - 24);
  function timeGrid(c, w, h, labels) {
    const step = niceSpan(span / 10);
    c.font = '11px ui-monospace, monospace'; c.fillStyle = INK.text;
    for (let t = 0; t <= span + 1e-9; t += step) { const x = xOf(t, w); line(c, x, 0, x, h, INK.grid); if (labels) c.fillText(fmt(t, 4) + ' s', x + 3, h - 3); }
  }
  function draw() {
    if (!$(lanes.gain)) return;
    const m = model(), sel = selected;
    $(P + 'PanWrap').hidden = !stereo;
    // Gain lane
    let box = surface(lanes.gain);
    if (box) {
      const {ctx: c, w, h} = box; timeGrid(c, w, h, true);
      line(c, 0, yGain(1, h), w, yGain(1, h), INK.grid); line(c, 0, yGain(0, h), w, yGain(0, h), '#4d6a6a');
      c.fillStyle = INK.text; c.fillText('amp 1', 4, yGain(1, h) - 3);
      if (m.mixInput && m.dry > 0) { const x = xOf(0, w), y = yGain(Math.min(1, m.dry), h); c.setLineDash([3, 3]); line(c, x, yGain(0, h), x, y, INK.direct); c.setLineDash([]); c.fillStyle = INK.direct; c.fillText('dry heard at ' + fmt(m.dry, 3) + ' (' + dbText(m.dry) + ')', x + 6, y + 4); }
      for (const r of taps()) {
        if (!Number.isFinite(r.t) || !Number.isFinite(r.a)) continue;
        const x = xOf(r.t, w), y = yGain(clamp(r.a, 0, 1), h), st = m.status.get(r), on = r === sel;
        const bad = r.a < 0 || r.a > 1 || r.t < 0, ink = bad ? INK.bad : st === 'duplicate' ? INK.ignored : st === 'direct' ? INK.direct : stereo ? panInk(r.p) : INK.mono;
        line(c, x, yGain(0, h), x, y, ink, on ? 3 : 2);
        c.fillStyle = ink; c.beginPath(); c.arc(x, y, on ? 6.5 : 4.5, 0, 7); c.fill();
        if (on) { c.strokeStyle = INK.on; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); }
      }
    }
    // Pan lane
    box = stereo && surface(lanes.pan);
    if (box) {
      const {ctx: c, w, h} = box;
      c.fillStyle = '#0f2224'; c.fillRect(0, 0, w, yPan(1, h)); c.fillRect(0, yPan(-1, h), w, h - yPan(-1, h));
      timeGrid(c, w, h, false);
      for (const [p, name] of [[1, 'R speaker +1'], [0, 'centre 0'], [-1, 'L speaker −1']]) { const y = yPan(p, h); line(c, 0, y, w, y, p ? '#6f8f8a' : '#4d6a6a', p ? 1.5 : 1); c.fillStyle = INK.text; c.fillText(name, 4, y - 3); }
      c.fillStyle = INK.text;
      if (panRange > 1) { c.fillText('+' + panRange + ' · beyond the right speaker: right only, level 1/distance²', 4, 12); c.fillText('−' + panRange + ' · beyond the left speaker: left only, level 1/distance²', 4, h - 4); }
      for (const r of taps()) {
        if (!Number.isFinite(r.t) || !Number.isFinite(r.p)) continue;
        const x = xOf(r.t, w), y = clamp(yPan(r.p, h), 2, h - 2), on = r === sel, st = m.status.get(r);
        const ink = st === 'duplicate' ? INK.ignored : st === 'direct' ? INK.direct : panInk(r.p), rad = 3 + 6 * Math.sqrt(clamp(r.a, 0, 1));
        line(c, x, yPan(0, h), x, y, ink + '', 1);
        c.fillStyle = ink; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
        if (on) { c.strokeStyle = INK.on; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, rad + 3, 0, 7); c.stroke(); }
      }
    }
    // Heard echoes
    box = surface(lanes.echo);
    if (box) {
      const {ctx: c, w, h} = box; timeGrid(c, w, h, false);
      c.textAlign = 'right';
      for (const db of [0, -24, -48, -72]) { const y = yEcho(10 ** (db / 20), h); line(c, 0, y, w, y, INK.grid); c.fillStyle = INK.text; c.fillText((db ? '−' + -db : '0') + ' dB', w - 4, y - 2); }
      c.textAlign = 'left';
      if (!problem()) {
        const e = echoes(m, span), inks = m.chans === 2 ? [INK.left, INK.right] : [INK.mono];
        e.chans.forEach((list, ch) => {
          for (const [t, g] of list) { const x = xOf(t, w) + (m.chans === 2 ? (ch ? 1.5 : -1.5) : 0); line(c, x, h - 12, x, yEcho(Math.abs(g), h), inks[ch], 1.5); }
        });
        if (m.mixInput && m.dry > 0) { const x = xOf(0, w); c.setLineDash([3, 3]); line(c, x, h - 12, x, yEcho(m.dry, h), INK.direct, 1.5); c.setLineDash([]); }
        const count = e.chans.reduce((a, l) => a + l.length, 0);
        $(P + 'EchoKey').textContent = (m.chans === 2 ? 'green: left · orange: right' : 'mono output') + ' · dB, with feedback';
        $(P + 'EchoInfo').textContent = 'Read-only. The level each tap' + (m.fb ? ' and its feedback repeats' : '') + ' reach' + (m.chans === 2 ? ' the left (green) and right (orange) channel' : ' the output') +
          ' for a single sample at full level in the source' + (m.mixInput ? ', dashed: the dry signal' : '') + '. Computed from the CDP gain rule and feedback loop. ' + count + ' echoes shown up to ' + seconds(span) + (e.truncated ? ' (limit of 20000 reached)' : '') + ', floor ' + ECHO_FLOOR + ' dB.' +
          (m.tailUnscaled && m.G > 0 && Math.abs(dB(m.G)) > .05 ? ' Engine fault: in mono output CDP leaves the tail after the end of the source unscaled, so echoes there are ' + dbText(1 / m.G) + ' against these levels. Write pan values (pan 0 on every tap gives two identical channels) to avoid it.' : '');
      } else $(P + 'EchoInfo').textContent = 'Fix the tap file to see the heard echoes.';
    }
    $(P + 'Summary').textContent = summary(m);
  }
  // Line under the plots: number of taps, output format, dry level and scale factor.
  function summary(m = model()) {
    if (problem()) return '';
    const added = m.list.filter(q => q.r.extra).length;
    const parts = [m.n + (m.n === 1 ? ' tap' : ' taps') + ' read by CDP' + (added ? ' (' + added + ' silent tap added by the page)' : ''), (stereo ? 'stereo' : 'mono') + ' output'];
    const dup = [...m.status.values()].filter(v => v === 'duplicate').length;
    if (dup) parts.push(dup + ' ignored (repeated time)');
    parts.push(m.mixInput ? 'dry signal at mix ' + fmt(m.mix, 3) + ' × ' + fmt(m.G, 4) + ' = ' + dbText(m.dry) : 'a time-zero tap sets the direct sound: CDP ignores mix');
    parts.push('output scale G = ' + fmt(m.G, 4));
    return parts.join(' · ');
  }

  // ---- tap table: one row per tap, sliders and numbers for time, gain and pan
  let cells = new Map();
  function renderTable() {
    const body = $(P + 'Rows'); if (!body) return;
    body.replaceChildren(); cells = new Map();
    $(P + 'PanHead').hidden = !stereo;
    let n = 0;
    for (const [i, r] of rows.entries()) {
      const tr = el('tr', {class: r === selected ? 'on' : ''});
      tr.onpointerdown = e => { if (r.comment === undefined && selected !== r && !e.target.closest('button')) { selected = r; markRows(); draw(); } };
      if (r.comment !== undefined) {
        const t = el('input', {type: 'text', value: r.comment, 'aria-label': 'Comment'}); t.oninput = () => { r.comment = t.value.replace(/[\r\n]/g, ' '); changed(); };
        const td = el('td', {colspan: stereo ? 5 : 4}); td.append('; ', t); tr.append(el('td'), td);
      } else {
        n++;
        const pair = (field, lo, hi, step, label) => {
          const slider = el('input', {type: 'range', min: lo, max: hi, step, 'aria-label': label + ' slider ' + n});
          const num = el('input', {type: 'number', step: 'any', 'aria-label': label + ' ' + n});
          slider.oninput = () => { r[field] = clean(slider.valueAsNumber); num.value = r[field]; edited(r); };
          num.oninput = () => { r[field] = num.valueAsNumber; if (field === 't' && r.t > span) { span = niceSpan(r.t * 1.15); $(P + 'Span').value = span; } if (Number.isFinite(r[field])) slider.value = r[field]; edited(r); };
          slider.onchange = num.onchange = () => settle();
          const td = el('td', {class: 'tapcell'}); td.append(slider, num); return {td, slider, num};
        };
        const time = pair('t', 0, span, span / 1000, 'Time'), gain = pair('a', 0, 1, .001, 'Gain'), pan = pair('p', -panRange, panRange, panRange / 500, 'Pan');
        const heard = el('td', {class: 'mono'}), status = el('td', {class: 'subtle'});
        const del = el('button', {text: 'Remove', title: 'Remove this tap'}); del.onclick = () => { rows.splice(i, 1); if (selected === r) selected = taps()[0] || null; changed(true); };
        tr.append(el('td', {class: 'mono', text: String(n)}), time.td, gain.td);
        if (stereo) tr.append(pan.td);
        tr.append(heard, status);
        const dc = el('td'); dc.append(del); tr.append(dc);
        cells.set(r, {tr, time, gain, pan, heard, status});
      }
      if (r.comment !== undefined) { const del = el('button', {text: 'Remove', title: 'Remove this comment'}); del.onclick = () => { rows.splice(i, 1); changed(true); }; const dc = el('td'); dc.append(del); tr.append(dc); }
      body.append(tr);
    }
    $(P + 'Count').textContent = n + (n === 1 ? ' tap' : ' taps');
    syncTable();
  }
  function markRows() { for (const [r, c] of cells) c.tr.className = r === selected ? 'on' : ''; }
  // Refreshes values and readouts in place, so a slider being dragged keeps working.
  function syncTable() {
    const m = model(), heard = new Map(m.list.map(q => [q.r, q.heard]));
    for (const [r, c] of cells) {
      for (const [part, field] of [[c.time, 't'], [c.gain, 'a'], [c.pan, 'p']]) {
        if (document.activeElement !== part.num && Number.isFinite(r[field])) part.num.value = clean(r[field]);
        if (document.activeElement !== part.slider && Number.isFinite(r[field])) part.slider.value = r[field];
      }
      c.time.slider.max = span; c.time.slider.step = span / 1000; c.pan.slider.min = -panRange; c.pan.slider.max = panRange; c.pan.slider.step = panRange / 500;
      const g = heard.get(r), st = m.status.get(r);
      c.heard.textContent = !g || problem() ? '' : g.length === 2 ? 'L ' + dbText(g[0]) + ' · R ' + dbText(g[1]) : dbText(g[0]);
      const notes = [];
      if (st === 'direct') notes.push('time zero: direct sound');
      if (st === 'duplicate') notes.push('ignored by CDP (repeated time)');
      if (stereo && Math.abs(r.p) > 1) { const rel = Math.sqrt(r.p * r.p + 1) / 1.4142136; notes.push((r.p > 0 ? 'right' : 'left') + ' only · distance ×' + fmt(rel, 2) + ' · ' + dbText(1 / (rel * rel))); }
      if (r.a < 0 || r.a > 1) notes.push('gain must be 0–1');
      if (r.t < 0) notes.push('time must be ≥ 0');
      c.status.textContent = notes.join('; ');
      c.status.className = r.a < 0 || r.a > 1 || r.t < 0 ? 'msg' : 'subtle';
    }
  }
  // After a change of one tap: select it, widen the pan view if needed, refresh.
  function edited(r) { selected = r; if (stereo && Math.abs(r.p) > panRange) { fitPan(); $(P + 'PanRange').value = panRange; } markRows(); ctx.markChanged(); ctx.update(); }
  // A finished edit: rows go back into time order (comments keep their lines).
  function settle() {
    const slots = rows.map(r => r.comment !== undefined), list = ordered(); let k = 0;
    const next = slots.map((c, i) => c ? rows[i] : list[k++]);
    if (next.some((r, i) => r !== rows[i])) { rows = next; renderTable(); } else syncTable();
  }
  // After a change of the list: rebuild the table and refresh the page.
  function changed(table) { if (table) renderTable(); ctx.markChanged(); ctx.update(); }

  // ---- pointer editing on the lanes
  // Pointer helpers: position, snapping, nearest tap, and applying a position to a tap.
  function point(canvas, e) { const b = canvas.getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; }
  function snapTime(t) { const s = $(P + 'Snap').checked ? ($(P + 'SnapStep').valueAsNumber || 10) / 1000 : 0; return clamp(s ? Math.round(t / s) * s : t, 0, span); }   // drags stay within the total time
  function nearest(lane, pt) {
    let best = null, dist = 12;
    for (const r of taps()) {
      if (!Number.isFinite(r.t)) continue;
      const y = lane === 'gain' ? yGain(clamp(r.a, 0, 1), pt.h) : clamp(yPan(r.p, pt.h), 2, pt.h - 2);
      const d = Math.hypot(xOf(r.t, pt.w) - pt.x, (y - pt.y) * .6); if (d < dist) { dist = d; best = r; }
    }
    if (!best && lane === 'gain') for (const r of taps()) { const d = Math.abs(xOf(r.t, pt.w) - pt.x); if (d < 6 && pt.y > yGain(clamp(r.a, 0, 1), pt.h)) { best = r; break; } }   // the stem
    return best;
  }
  function apply(lane, r, pt, keepTime) {
    if (!keepTime) r.t = clean(snapTime(tOf(pt.x, pt.w)));
    if (lane === 'gain') r.a = clean(clamp(aOf(pt.y, pt.h), 0, 1));
    else { let p = pOf(pt.y, pt.h); if ($(P + 'PanSnap').checked) p = Math.round(p * 4) / 4; r.p = clean(p); }
  }
  // Readout texts for the pointer and for the selected tap.
  function hover(lane, pt) {
    const t = tOf(pt.x, pt.w), v = lane === 'gain' ? 'amp ' + fmt(clamp(aOf(pt.y, pt.h), 0, 1), 3) : 'pan ' + panText(clean(pOf(pt.y, pt.h)));
    return 'Pointer: ' + fmt(Math.max(0, t), 4) + ' s · ' + v;
  }
  function describe(r) {
    if (!r) return '';
    const m = model(), q = m.list.find(x => x.r === r), n = ordered().indexOf(r) + 1;
    return 'Tap ' + n + ': ' + fmt(r.t, 5) + ' s · amp ' + fmt(r.a, 4) + (stereo ? ' · pan ' + panText(r.p) : '') + (q && !problem() ? ' · heard ' + (q.heard.length === 2 ? 'L ' + dbText(q.heard[0]) + ', R ' + dbText(q.heard[1]) : dbText(q.heard[0])) : '');
  }
  function addAt(lane, pt) {
    const r = {t: 0, a: .5, p: 0};   // a new tap: centre, amp 0.5, then set by the pointer position
    rows.push(r); apply(lane, r, pt, false); renderTable(); return r;
  }
  // Pointer and keys on one lane.
  function wireLane(lane) {
    const canvas = $(lanes[lane]);
    canvas.onpointerdown = e => {
      const pt = point(canvas, e);
      let r = nearest(lane, pt);
      if (!r && e.shiftKey) r = addAt(lane, pt);
      if (!r) return;
      selected = r; drag = {lane, r, keepTime: e.altKey}; canvas.setPointerCapture(e.pointerId); canvas.focus();
      markRows(); ctx.markChanged(); ctx.update(); $(P + 'Readout').textContent = describe(r);
    };
    canvas.onpointermove = e => {
      const pt = point(canvas, e);
      if (!drag) { $(P + 'Readout').textContent = hover(lane, pt); return; }
      apply(drag.lane, drag.r, pt, drag.keepTime || e.altKey);
      syncTable(); ctx.markChanged(); ctx.update(); $(P + 'Readout').textContent = describe(drag.r);
    };
    canvas.onpointerup = canvas.onpointercancel = () => { if (drag) { drag = null; settle(); $(P + 'Readout').textContent = describe(selected); } };
    canvas.onpointerleave = () => { if (!drag) $(P + 'Readout').textContent = describe(selected); };
    canvas.ondblclick = e => {   // double-click on an empty place adds a tap there
      const pt = point(canvas, e); if (nearest(lane, pt)) return;
      selected = addAt(lane, pt); settle(); markRows(); ctx.markChanged(); ctx.update(); $(P + 'Readout').textContent = describe(selected);
    };
    canvas.onkeydown = e => {
      if (!selected || !['Delete', 'Backspace'].includes(e.key)) return;
      e.preventDefault(); rows.splice(rows.indexOf(selected), 1); selected = taps()[0] || null; changed(true);
    };
  }
  // The whole editor as one block of HTML, then its event handlers.
  function mount(holder) {
    holder.append(el('div', {class: 'filterbank delaytaps', html:
      '<h3>' + (opts.label || 'Delay taps') + '</h3>' +
      '<div class="controls"><span id="' + P + 'Count" class="mono"></span><button id="' + P + 'Add">Add tap</button><button id="' + P + 'Comment">Add comment</button>' +
      (usePan && !opts.forceStereo ? '<label><input type="checkbox" id="' + P + 'Stereo"> Write pan values (a pan on any line makes the output stereo)</label>' : '') +
      '<label class="button">Load taps<input id="' + P + 'In" type="file" accept=".txt,text/plain"></label><button id="' + P + 'Out">Save taps</button><span class="subtle" role="status" id="' + P + 'Msg"></span></div>' +
      '<div class="controls"><label>Total time <input type="number" id="' + P + 'Span" min="0.001" step="any"> s</label><button id="' + P + 'Fit">Fit to taps</button>' +
      '<label><input type="checkbox" id="' + P + 'Snap"> Snap time to</label><label><input type="number" id="' + P + 'SnapStep" value="10" min="0.1" step="any"> ms</label>' +
      (usePan ? '<label>Pan view ±<select id="' + P + 'PanRange">' + [1, 2, 4, 8, 16, 32, 64].map(v => '<option value="' + v + '">' + v + '</option>').join('') + '</select></label><label><input type="checkbox" id="' + P + 'PanSnap"> Snap pan to 0.25</label>' : '') + '</div>' +
      '<div class="controls" id="' + P + 'Rescale" hidden><span id="' + P + 'RescaleText"></span><button id="' + P + 'Keep">Keep tap times</button><button id="' + P + 'Stretch">Rescale tap times</button><button id="' + P + 'Undo">Cancel</button></div>' +
      '<div class="lanehead"><strong>Gain</strong><small>amp 0–1 per tap · x: delay time</small></div><canvas id="' + lanes.gain + '" class="canvas tapplot" tabindex="0" aria-label="Delay taps: time and gain"></canvas>' +
      '<div id="' + P + 'PanWrap"><div class="lanehead"><strong>Pan</strong><small>−1 left · 0 centre · +1 right · beyond ±1: distance</small></div><canvas id="' + lanes.pan + '" class="canvas tapplot" tabindex="0" aria-label="Delay taps: time and pan"></canvas></div>' +
      '<div class="mono readout" id="' + P + 'Readout" role="status"></div>' +
      '<p class="subtle">Drag a tap in either lane to change its time and its gain or pan; hold Alt/Option to keep the time. Double-click (or Shift-click) an empty place adds a tap. Drags stay within the total time. Delete or Backspace removes the selected tap. The file is written in time order, as CDP requires.</p>' +
      '<details class="tapdetails" id="' + P + 'Details"><summary><b>Details</b> <span class="subtle">· time, gain and pan of each tap as sliders and numbers, heard level</span></summary>' +
      '<div class="tablewrap"><table class="banktable taptable"><thead><tr><th>#</th><th>Time (s, 0 or more)</th><th>Gain (amp, 0–1)</th><th id="' + P + 'PanHead">Pan (−1 left to +1 right, beyond ±1 for distance)</th><th>Heard level</th><th></th><th></th></tr></thead><tbody id="' + P + 'Rows"></tbody></table></div></details>' +
      '<div class="lanehead"><strong>Heard echoes</strong><small id="' + P + 'EchoKey">dB per channel, with feedback</small></div><canvas id="' + lanes.echo + '" class="canvas tapecho" aria-label="Heard echoes, read-only"></canvas>' +
      '<div class="subtle" id="' + P + 'EchoInfo"></div><div class="mono readout" id="' + P + 'Summary"></div>'}));
    $(P + 'Add').onclick = () => {
      const list = ordered(), last = list.at(-1), prev = list.at(-2);
      const r = last ? {t: clean(last.t + (prev ? last.t - prev.t : .1) || .1), a: last.a, p: last.p} : {t: .1, a: .5, p: 0};
      rows.push(r); selected = r; if (r.t > span) { span = niceSpan(r.t * 1.15); $(P + 'Span').value = span; } changed(true);
    };
    $(P + 'Comment').onclick = () => { rows.splice(selected ? rows.indexOf(selected) : rows.length, 0, {comment: ' '}); changed(true); };
    if (usePan) {
      if ($(P + 'Stereo')) $(P + 'Stereo').onchange = e => { stereo = e.target.checked; changed(true); };
      $(P + 'PanRange').onchange = e => { panRange = Number(e.target.value); syncTable(); draw(); };
    }
    // Total time: the length of the delay-time axis. A change offers to keep the tap times or rescale them.
    let pending = null;
    const closeOffer = () => { pending = null; $(P + 'Rescale').hidden = true; $(P + 'Span').value = span; };
    $(P + 'Span').onchange = e => {
      const v = e.target.valueAsNumber;
      if (!(v > 0) || v === span) { closeOffer(); return; }
      const last = Math.max(0, ...taps().map(r => r.t).filter(Number.isFinite));
      if (!taps().length) { span = v; closeOffer(); syncTable(); draw(); return; }
      pending = v; $(P + 'Rescale').hidden = false;
      $(P + 'RescaleText').textContent = 'Total time ' + fmt(span, 4) + ' s → ' + fmt(v, 4) + ' s:';
      $(P + 'Keep').disabled = last > v; $(P + 'Keep').title = last > v ? 'A tap lies after ' + fmt(v, 4) + ' s' : '';
      $(P + 'Stretch').textContent = 'Rescale tap times (× ' + fmt(v / span, 4) + ')';
    };
    $(P + 'Keep').onclick = () => { if (pending) span = pending; closeOffer(); syncTable(); draw(); };
    $(P + 'Stretch').onclick = () => {
      if (!pending) return; const f = pending / span;
      for (const r of taps()) if (Number.isFinite(r.t)) r.t = clean(r.t * f);
      span = pending; closeOffer(); changed(true);
    };
    $(P + 'Undo').onclick = closeOffer;
    $(P + 'Fit').onclick = () => { fitSpan(); closeOffer(); syncTable(); draw(); };
    $(P + 'Out').onclick = () => download(fileName, text(), 'text/plain');
    $(P + 'In').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { adopt(parse(await f.text())); $(P + 'Msg').textContent = f.name + ' · ' + loadNote; refreshControls(); changed(true); }
      catch (err) { $(P + 'Msg').textContent = err.message; }
    };
    wireLane('gain'); if (usePan) wireLane('pan');
    refreshControls(); renderTable();
    new ResizeObserver(() => draw()).observe($(lanes.gain));
  }
  function refreshControls() {
    if (!$(P + 'Span')) return;
    $(P + 'Span').value = span;
    if (usePan) { if ($(P + 'Stereo')) $(P + 'Stereo').checked = stereo; $(P + 'PanRange').value = panRange; }
  }
  // Text for the engine, presets and the Data files panel.
  function argument(tables) { tables[file] = text(); return file; }
  function save() { return {[key]: text(), [key + 'View']: {span, panRange}}; }
  function restore(p) {
    if (typeof p[key] !== 'string') throw Error('Invalid delay-tap preset.');
    let parsed; try { parsed = parse(p[key]); } catch (err) { throw Error('Invalid tap file in preset: ' + err.message); }
    adopt(parsed);
    const v = p[key + 'View'];
    if (v && v.span > 0) span = v.span;
    if (v && [1, 2, 4, 8, 16, 32, 64].includes(v.panRange)) panRange = Math.max(panRange, v.panRange);
    refreshControls(); renderTable();
  }
  function loadText(name, src) {
    if (name !== file) return undefined;
    adopt(parse(src)); refreshControls(); changed(true); return loadNote;
  }
  adopt(parse(opts.init || '0.1 0.5 -1\n0.3 0.8 0\n0.55 0.4 1\n')); loadNote = '';
  return {mount, problem, argument, save, restore, loadText, update: () => { syncTable(); draw(); }, sourceLoaded: () => { syncTable(); draw(); },
    summary: () => summary(), model, echoes, pancalc, get text() { return text(); }, get rows() { return rows; }};
};

// ---------------------------------------------------------------- MODULE: Time-varying filter-bank table (FILTER VARIBANK, VARIBANK2)
// Lines of filter settings at successive times, written as the CDP datafile: "time pitch1 amp1 pitch2 amp2 ...",
// the same number of bands on every line; pitch in Hz or MIDI by mode, amp as gain (dB accepted on loading);
// comment lines start with ';'. With opts.partials (VARIBANK2) a line "#" follows, then lines of
// "time partial1 amp1 partial2 amp2 ...", the partial numbers multiplying each pitch.
// Each line of the datafile is a timepoint. Views: the bands over time (log frequency against the source clock, with
// a faint source waveform behind; drag a point to change its pitch; frequency range and zoom), and side by side the
// response of the bank at the timeline cursor (from freqPlot.bankResponse, the CDP resonator equations) and a Chord
// view of the bands at the cursor (interpolated between timepoints, editable on a timepoint), then a collapsible table. Between lines CDP moves each value by a constant ratio per 128-sample block
// (opts.interp 'geometric', VARIBANK) or linearly (opts.interp 'linear', VARIBANK2).
// opts: {file, midiModes ([2]), q (curve id), gain (field id), double (switch id), label, interp, partials,
// firstAtZero (the first time must be 0), pitchRange(ctx, midi) → [lo, hi], partialRange(ctx) → [lo, hi],
// expand(bands, partials, ctx) → [{hz, gain}] (the filters CDP builds from the bands at one time: harmonics,
// partials), note(ctx) → extra caption text, init: {frames, partials}}
CDP.modules.timedBank = function (ctx, opts) {
  const MIDI_LO = 69 + 12 * Math.log2(.1 / 440);
  const midi = (m = ctx.mode) => (opts.midiModes || [2]).includes(m);
  const toHz = m => 440 * 2 ** ((m - 69) / 12), toMidi = f => 69 + 12 * Math.log2(f / 440);
  const clean = v => Number(Number(v).toFixed(6));
  const geometric = (opts.interp || 'geometric') === 'geometric';
  const copy = list => list.map(f => ({t: f.t, b: f.b.map(x => ({p: x.p, a: x.a}))}));
  // frames are the timepoints {t, b: [{p: pitch, a: gain}]}; parts has the same form for the partials.
  let frames = copy(opts.init?.frames || [{t: 0, b: [{p: 220, a: 1}, {p: 330, a: .5}]}, {t: 2, b: [{p: 247, a: 1}, {p: 392, a: .5}]}]);
  let parts = opts.partials ? copy(opts.init?.partials || [{t: 0, b: [{p: 1, a: 1}, {p: 2, a: .5}, {p: 3, a: .25}]}]) : null;
  let sel = {f: 0, k: 0}, psel = 0, lastMode = null, drag = null;
  const nyquist = () => ctx.rate / 2;
  const hzOf = p => midi() ? toHz(p) : p;
  const pitchRange = () => opts.pitchRange ? opts.pitchRange(ctx, midi()) : midi() ? [MIDI_LO, 127] : [.1, nyquist()];
  const cursor = () => ctx.curves ? ctx.curves.cursor : 0;
  // Values at time t: held before the first and after the last line.
  function at(list, t, toVal) {
    if (!list.length) return [];
    if (t <= list[0].t) return list[0].b.map(x => ({p: toVal(x.p), a: x.a}));
    const i = list.findIndex(f => f.t > t); if (i < 0) return list.at(-1).b.map(x => ({p: toVal(x.p), a: x.a}));
    const A = list[i - 1], B = list[i], w = (t - A.t) / (B.t - A.t);
    return A.b.map((x, k) => {
      const p0 = toVal(x.p), p1 = toVal(B.b[k].p), a0 = Math.max(x.a, .001), a1 = Math.max(B.b[k].a, .001);
      return geometric && p0 > 0 && p1 > 0 ? {p: p0 * (p1 / p0) ** w, a: a0 * (a1 / a0) ** w} : {p: p0 + (p1 - p0) * w, a: a0 + (a1 - a0) * w};
    });
  }
  // The table at one time, as frequencies, as partials, and as the filters CDP builds from both.
  const bandsAt = t => at(frames, t, hzOf);   // {p: Hz, a: gain}
  const partsAt = t => parts ? at(parts, t, v => v) : null;
  const filtersAt = t => { const b = bandsAt(t); return opts.expand ? opts.expand(b, partsAt(t), ctx) : b.map(x => ({hz: x.p, gain: Math.max(x.a, .001)})); };
  // Checks one table and returns the first problem, or ''.
  function tableProblem(list, name, range, unit, first) {
    if (!list.length) return 'Enter at least one ' + name + ' timepoint.';
    if (!list[0].b.length) return 'Enter at least one ' + (name === 'filter' ? 'band' : 'partial') + '.';
    if (first && list[0].t !== 0) return 'The first ' + name + ' timepoint must be at time 0 (CDP: “first time value … must be zero”).';
    for (const [i, f] of list.entries()) {
      if (!Number.isFinite(f.t) || f.t < 0) return capital(name) + ' timepoint ' + (i + 1) + ': time must be 0 or more.';
      if (i && !(f.t > list[i - 1].t)) return capital(name) + ' timepoint ' + (i + 1) + ': times must increase.';
      for (const [k, x] of f.b.entries()) {
        if (!Number.isFinite(x.p) || x.p < range[0] - 1e-9 || x.p > range[1] + 1e-9) return capital(name) + ' timepoint ' + (i + 1) + ', ' + (name === 'filter' ? 'band ' : 'partial ') + (k + 1) + ': ' + unit + ' ' + Number(range[0].toFixed(2)) + ' to ' + Number(range[1].toFixed(2)) + '.';
        if (!Number.isFinite(x.a) || x.a < 0 || x.a > 10000) return capital(name) + ' timepoint ' + (i + 1) + ', ' + (name === 'filter' ? 'band ' : 'partial ') + (k + 1) + ': amplitude 0 to 10000.';
      }
    }
    return '';
  }
  const capital = s => s[0].toUpperCase() + s.slice(1);
  function problem() {
    const r = pitchRange();
    return tableProblem(frames, 'filter', r, midi() ? 'pitch (MIDI)' : 'pitch (Hz)', opts.firstAtZero) ||
      (parts ? tableProblem(parts, 'partials', opts.partialRange ? opts.partialRange(ctx) : [1, ctx.rate / .2], 'partial number', true) : '');
  }
  // Datafile text.
  const lineText = f => [clean(f.t), ...f.b.flatMap(x => [clean(x.p), clean(x.a)])].join(' ');
  function text() { return frames.map(lineText).join('\n') + '\n' + (parts ? '#\n' + parts.map(lineText).join('\n') + '\n' : ''); }
  function argument(tables) { tables[opts.file] = text(); return opts.file; }
  // Reads a datafile, with the optional partials section after '#'.
  function parse(src) {
    const out = [[], []]; let part = 0;
    for (const raw of src.split(/\r?\n/)) {
      const s = raw.trim(); if (!s || s.startsWith(';')) continue;
      if (s.startsWith('#')) { if (!opts.partials) throw Error('A “#” line belongs to a VARIBANK2 file.'); part = 1; continue; }
      const w = s.split(/\s+/).map(v => { const db = /d[bB]$/.test(v), n = Number(db ? v.slice(0, -2) : v); if (!Number.isFinite(n)) throw Error('Cannot read “' + s + '”.'); return db ? 10 ** (n / 20) : n; });
      if (w.length < 3 || w.length % 2 === 0) throw Error('Each line needs a time and pairs of values: “' + s + '”.');
      const f = {t: w[0], b: []}; for (let i = 1; i < w.length; i += 2) f.b.push({p: w[i], a: w[i + 1]});
      if (out[part].length && f.b.length !== out[part][0].b.length) throw Error('Every line needs the same number of pairs: “' + s + '”.');
      out[part].push(f);
    }
    if (!out[0].length) throw Error('The file holds no filter lines.');
    if (opts.partials && !out[1].length) throw Error('The file has no partials section (a “#” line followed by partial lines).');
    return out;
  }
  // ---- views
  const view = freqPlot.view();
  // Time span of the bands view: the source (and a little after it); timepoints far beyond it (VFILTERS writes one at
  // 10000 s) are held by CDP and would squeeze the view, so the view stops at 1.5 × the source duration.
  const T = () => { const last = frames.at(-1)?.t ?? 0, d = ctx.source?.d; return d ? Math.min(Math.max(last, d), d * 1.5) : Math.max(last, .1); };
  let fLo = 50, fHi = 5000;
  function setFreqView(lo, hi) {
    if (!(lo > 0) || !(hi > lo)) return; fLo = clamp(lo, 1, nyquist() / 2); fHi = clamp(hi, fLo * 1.5, nyquist());
    if ($('tbFLo')) { $('tbFLo').value = clean(Number(fLo.toPrecision(5))); $('tbFHi').value = clean(Number(fHi.toPrecision(5))); }
  }
  function fitPitch() {
    const all = frames.flatMap(f => f.b.map(x => hzOf(x.p))).filter(v => v > 0);
    if (!all.length) return; setFreqView(Math.max(5, Math.min(...all) / 1.6), Math.min(nyquist(), Math.max(...all) * 1.6));
  }
  // The timepoint at the cursor (within half a millisecond), or −1 between timepoints.
  const tpAtCursor = () => frames.findIndex(f => Math.abs(f.t - cursor()) < 5e-4);
  function where(t) {
    const i = frames.findIndex(f => Math.abs(f.t - t) < 5e-4); if (i >= 0) return 'timepoint ' + (i + 1);
    const j = frames.findIndex(f => f.t > t);
    return j < 0 ? 'after the last timepoint (held)' : j === 0 ? 'before the first timepoint (held)' : 'between timepoints ' + j + ' and ' + (j + 1) + ' (interpolated)';
  }
  const tx = (t, w) => t / T() * w, ty = (f, h) => h - 6 - (Math.log(f / fLo) / Math.log(fHi / fLo)) * (h - 12);
  const fy = (y, h) => fLo * (fHi / fLo) ** ((h - 6 - y) / (h - 12));
  const dbLevel = a => 20 * Math.log10(Math.max(a, 1e-6));
  // Bands over time: octave lines, source waveform, timepoint columns, band lines (brighter when louder), dots and
  // cursor.
  function drawTime() {
    const box = surface('tbTime'); if (!box) return; const {ctx: c, w, h} = box;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '10px ui-monospace, monospace';
    for (let m = Math.ceil(toMidi(fLo) / 12) * 12; toHz(m) < fHi; m += 12) { const y = ty(toHz(m), h); line(c, 0, y, w, y, '#2c4a4e'); c.fillStyle = '#7fa3a8'; c.fillText(freqPlot.noteName(m) + ' ' + fmt(toHz(m), 4) + ' Hz', 4, y - 2); }
    const src = ctx.source;
    if (src && $('tbWave')?.checked && src.low && src.high) {   // faint source waveform, on the same time scale
      const n = src.low.length, xEnd = tx(src.d, w); c.fillStyle = 'rgba(160,200,170,.16)';
      for (let x = 0; x < xEnd; x++) { const i = Math.min(n - 1, Math.floor(x / xEnd * n)), y0 = h / 2 - src.high[i] * h * .45, y1 = h / 2 - src.low[i] * h * .45; c.fillRect(x, y0, 1, Math.max(1, y1 - y0)); }
    }
    if (src) { const x = tx(src.d, w); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x, 0, w - x, h); }
    for (const [i, f] of frames.entries()) line(c, tx(f.t, w), 0, tx(f.t, w), h, i === sel.f ? '#d8ffff' : '#3d6166', i === sel.f ? 1.5 : 1);
    const n = frames[0]?.b.length || 0, steps = 160;
    for (let k = 0; k < n; k++) {
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps * T(), t1 = (s + 1) / steps * T(), a = bandsAt(t0)[k], b = bandsAt(t1)[k];
        if (!(a.p > 0 && b.p > 0)) continue;
        c.globalAlpha = clamp(.25 + (dbLevel(a.a) + 40) / 50, .2, 1);
        line(c, tx(t0, w), ty(a.p, h), tx(t1, w), ty(b.p, h), k === sel.k ? '#ffb178' : '#9cc5d6', k === sel.k ? 2.5 : 1.8);
      }
      c.globalAlpha = 1;
      for (const [i, f] of frames.entries()) {
        const x = tx(f.t, w), v = hzOf(f.b[k].p); if (!(v > 0)) continue; const on = i === sel.f && k === sel.k;
        c.fillStyle = on ? '#fff2a8' : '#d8ffff'; c.beginPath(); c.arc(x, ty(v, h), on ? 5 : 3.5, 0, 7); c.fill();
      }
    }
    const xc = tx(cursor(), w); line(c, xc, 0, xc, h, '#ffb178', 1.5);
  }
  // Response of the bank at the cursor.
  function drawResp() {
    const box = surface('tbResp'); if (!box) return; const {ctx: c, w, h} = box, nyq = nyquist(), t = cursor();
    const q = ctx.curves && opts.q ? ctx.curves.atCursor(opts.q) : 20, dbl = !!ctx.state[opts.double], fl = filtersAt(t);
    freqPlot.backdrop(c, w, h, ctx.source, nyq, view, t);
    if (!problem()) {
      freqPlot.curve(c, w, h, nyq, view, f => freqPlot.bankResponse(fl, f, q, 1, dbl, ctx.rate));
      for (const x of fl) if (x.hz > 0 && x.hz < nyq) { const X = freqPlot.x(clamp(x.hz, freqPlot.F_LO, nyq), w, nyq); line(c, X, h, X, clamp(freqPlot.y(dbLevel(x.gain), h, view), 0, h), '#9cc5d6', 1.2); }
    }
    $('tbRespInfo').textContent = 'Orange: response of the ' + fl.length + ' filter' + (fl.length === 1 ? '' : 's') + ' at ' + seconds(t) + ' (' + where(t) + '; Q ' + fmt(q, 5) + (dbl ? ', double filtering' : '') + '), from the CDP filter equations. Blue: filters at their levels; 0 dB = gain 1. ' +
      (opts.note?.(ctx) || '') + freqPlot.caption(view, t, ctx.state[opts.gain]);
  }
  // The Chord view shows the bands at the cursor: editable on a timepoint, read-only (interpolated) between timepoints.
  const chord = CDP.chordView({id: 'tbNotes',
    get readOnly() { return tpAtCursor() < 0; },
    notes: () => bandsAt(cursor()).map((x, i) => ({i, m: toMidi(x.p), db: dbLevel(Math.max(x.a, .001)), bad: false})).filter(nt => Number.isFinite(nt.m)),
    selected: () => sel.k, select: i => { sel.k = i; renderTables(); draw(); },
    set: (i, m, db) => { const f = tpAtCursor(); if (f < 0) return; sel.f = f; const x = frames[f].b[i]; x.p = clean(midi() ? m : toHz(m)); x.a = clean(10 ** (db / 20)); draw(); ctx.markChanged(); ctx.update(); },
    add: (m, db) => { for (const f of frames) f.b.push({p: clean(midi() ? m : toHz(m)), a: clean(10 ** (db / 20))}); sel.k = frames[0].b.length - 1; changed(true); return sel.k; },
    done: () => { renderTables(); readout(null); }, snap: () => $('tbSnap').checked,
    pitchRange: () => [MIDI_LO, toMidi(nyquist())],
    name: i => 'Band ' + (i + 1) + ' at ' + seconds(cursor()) + (tpAtCursor() < 0 ? ' (interpolated, read-only)' : ''),
    label: nt => freqPlot.noteName(nt.m) + ' · ' + fmt(toHz(nt.m), 2) + ' Hz', describe: freqPlot.describe, readout});
  // Line under the views: the text given, or the selected band.
  function readout(s) {
    if (s) { $('tbReadout').textContent = s; return; }
    const f = frames[sel.f], x = f?.b[sel.k];
    $('tbReadout').textContent = x ? 'Timepoint ' + (sel.f + 1) + ' (' + seconds(f.t) + '), band ' + (sel.k + 1) + ': ' + freqPlot.describe(toMidi(hzOf(x.p)), dbLevel(Math.max(x.a, .001))) : '';
  }
  function draw() {
    const i = tpAtCursor(); if (i >= 0 && i !== sel.f && !drag) { sel.f = i; renderTables(); }
    drawTime(); drawResp(); chord.draw(); if (!drag) readout(null);
    if ($('tbNotesWhere')) $('tbNotesWhere').textContent = seconds(cursor()) + ' · ' + where(cursor()) + (i < 0 ? ' · read-only (click a dot to edit a timepoint)' : '');
  }
  // ---- tables
  // One table (bands or partials): a header and one row per timepoint.
  function table(list, body, head, isParts) {
    const n = list[0]?.b.length || 0, unit = isParts ? 'partial' : midi() ? 'MIDI' : 'Hz';
    head.innerHTML = '<th>Time (s)</th>' + Array.from({length: n}, (_, k) => '<th>' + (isParts ? 'Partial ' : 'Band ') + (k + 1) + ' (' + unit + ')</th><th>amp</th>').join('') + '<th></th>';
    body.replaceChildren();
    for (const [i, f] of list.entries()) {
      const on = isParts ? i === psel : i === sel.f, tr = el('tr', {class: on ? 'on' : ''});
      tr.onclick = e => { if (e.target.closest('button')) return; if (isParts) { if (psel !== i) { psel = i; renderTables(); } return; } if (sel.f !== i) { sel.f = i; ctx.curves?.fromSource(f.t); renderTables(); draw(); } };
      const num = (v, set, label) => { const inp = el('input', {type: 'number', step: 'any', value: clean(v), 'aria-label': label}); inp.oninput = () => { set(inp.valueAsNumber); changed(false); }; const td = el('td'); td.append(inp); return td; };
      // The first timepoint stays at 0 where CDP requires it (VARIBANK2 bands, every partials section).
      const locked = i === 0 && (isParts || opts.firstAtZero);
      const tcell = num(f.t, v => { f.t = v; }, (isParts ? 'Partials timepoint ' : 'Timepoint ') + (i + 1) + ' time');
      if (locked) { const inp = tcell.firstChild; inp.disabled = true; inp.title = 'CDP requires the first timepoint at time 0.'; }
      tr.append(tcell);
      f.b.forEach((x, k) => tr.append(num(x.p, v => { x.p = v; }, 'Timepoint ' + (i + 1) + (isParts ? ' partial ' : ' band ') + (k + 1)), num(x.a, v => { x.a = v; }, 'Timepoint ' + (i + 1) + ' amp ' + (k + 1))));
      const del = el('button', {text: 'Remove timepoint', disabled: list.length < 2 || locked}); del.onclick = () => { list.splice(i, 1); if (isParts) psel = Math.min(psel, list.length - 1); else sel.f = Math.min(sel.f, list.length - 1); changed(true); };
      const td = el('td'); td.append(del); tr.append(td); body.append(tr);
    }
  }
  function renderTables() {
    table(frames, $('tbRows'), $('tbHead'), false);
    $('tbCount').textContent = frames.length + ' timepoint' + (frames.length === 1 ? '' : 's') + ' × ' + (frames[0]?.b.length || 0) + ' band' + ((frames[0]?.b.length || 0) === 1 ? '' : 's');
    if (parts) { table(parts, $('tpRows'), $('tpHead'), true); $('tpCount').textContent = parts.length + ' timepoint' + (parts.length === 1 ? '' : 's') + ' × ' + (parts[0]?.b.length || 0) + ' partial' + ((parts[0]?.b.length || 0) === 1 ? '' : 's'); }
  }
  // After an edit: redraw, mark the result as out of date, update the page.
  function changed(tables) { if (tables) renderTables(); draw(); ctx.markChanged(); ctx.update(); }
  // New timepoint at t with the interpolated values, so that the sound does not change until it is edited.
  function addLine(list, t, isParts) {
    const same = list.findIndex(f => Math.abs(f.t - t) < 5e-4); if (same >= 0) return same;   // a timepoint is already there
    const i = list.findIndex(f => f.t > t), b = isParts ? partsAt(t) : bandsAt(t).map(x => ({p: midi() ? toMidi(x.p) : x.p, a: x.a}));
    const f = {t: clean(t), b: b.map(x => ({p: clean(x.p), a: clean(x.a)}))};
    if (i < 0) list.push(f); else list.splice(i, 0, f);
    return list.indexOf(f);
  }
  // On a change between Hz and MIDI modes the pitches are converted.
  function render() {
    if (lastMode !== null && midi(lastMode) !== midi()) for (const f of frames) for (const x of f.b) if (Number.isFinite(x.p) && (!midi() || x.p > 0)) x.p = clean(midi() ? toMidi(x.p) : toHz(x.p));
    lastMode = ctx.mode; renderTables(); draw();
  }
  // Dot under the pointer, and the time there.
  function hit(e) {
    const b = $('tbTime').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = 9;
    for (const [i, f] of frames.entries()) for (const [k, v] of f.b.entries()) { const dd = Math.hypot(tx(f.t, b.width) - x, ty(hzOf(v.p), b.height) - y); if (dd < d) { d = dd; best = {f: i, k}; } }
    return {best, x, y, w: b.width, h: b.height, t: clamp(x / b.width * T(), 0, T())};
  }
  function mount(holder) {
    const partsHTML = parts ? '<h4>Partials (after the “#” line: partial number and amplitude at each timepoint, multiplying every band)</h4>' +
      '<div class="controls"><span id="tpCount" class="mono"></span><button id="tpAddLine">Add partials timepoint at the cursor</button><button id="tpAdd">Add partial</button><button id="tpRemove">Remove last partial</button></div>' +
      '<div class="tablewrap"><table class="banktable"><thead><tr id="tpHead"></tr></thead><tbody id="tpRows"></tbody></table></div>' : '';
    holder.append(el('div', {class: 'filterbank', html:
      '<h3>' + (opts.label || 'Filter bands over time (datafile)') + '</h3>' +
      '<canvas id="tbTime" class="canvas bankplot" tabindex="0" aria-label="Filter bands over time"></canvas>' +
      '<div class="controls"><label>Frequency view, low <input id="tbFLo" type="number" step="any" min="1"></label><label>high <input id="tbFHi" type="number" step="any"> Hz</label><button id="tbFFit">Fit bands</button><button id="tbFFull">Full range</button>' +
      '<label><input type="checkbox" id="tbWave" checked> Source waveform</label></div>' +
      '<div class="subtle">Each line of the datafile is a timepoint (a dot column). Between timepoints CDP moves ' + (geometric ? 'by a constant ratio per 128 samples (a straight line here)' : 'linearly in Hz per 128 samples') + '. Click to move the cursor, click a dot to go to its timepoint, drag a dot up or down to change its pitch, Shift-click to add a timepoint. Ctrl/⌘ + wheel zooms the frequency axis, Alt + wheel moves it. Orange: the selected band and the cursor.</div>' +
      '<div class="tbpair"><div><h4>Response at the cursor</h4><canvas id="tbResp" class="canvas bankplot" aria-label="Response at the cursor"></canvas><div class="subtle" id="tbRespInfo"></div>' + freqPlot.controls('tb') + '</div>' +
      '<div>' + chord.html('Notes at the cursor <span class="subtle" id="tbNotesWhere"></span>') + '</div></div>' +
      '<div class="mono readout" id="tbReadout" role="status"></div>' +
      '<div class="controls"><span id="tbCount" class="mono"></span><button id="tbAddLine">Add timepoint at the cursor</button><button id="tbAdd">Add band</button><button id="tbRemove">Remove selected band</button>' +
      '<label><input type="checkbox" id="tbSnap"> Snap to semitones (off = free microtonal pitch)</label>' +
      '<label class="button">Load datafile<input id="tbIn" type="file" accept=".txt,text/plain"></label><button id="tbOut">Save datafile</button><span class="subtle" role="status" id="tbMsg"></span></div>' +
      '<details id="tbTables" open><summary>Timepoint table (click to hide or show)</summary>' +
      '<div class="tablewrap"><table class="banktable"><thead><tr id="tbHead"></tr></thead><tbody id="tbRows"></tbody></table></div>' + partsHTML + '</details>'}));
    // Handlers of the buttons and of the file fields.
    $('tbFLo').onchange = () => { setFreqView($('tbFLo').valueAsNumber, fHi); draw(); };
    $('tbFHi').onchange = () => { setFreqView(fLo, $('tbFHi').valueAsNumber); draw(); };
    $('tbFFit').onclick = () => { fitPitch(); draw(); };
    $('tbFFull').onclick = () => { setFreqView(10, nyquist()); draw(); };
    $('tbWave').onchange = draw;
    $('tbAddLine').onclick = () => { sel.f = addLine(frames, cursor(), false); changed(true); };
    $('tbAdd').onclick = () => { const top = frames.map(f => f.b.length ? hzOf(f.b.at(-1).p) : 220); frames.forEach((f, i) => { const hz = Math.min(top[i] * 1.5, nyquist() * .9); f.b.push({p: clean(midi() ? toMidi(hz) : hz), a: 1}); }); sel.k = frames[0].b.length - 1; changed(true); };
    $('tbRemove').onclick = () => { if ((frames[0]?.b.length || 0) < 2) return; for (const f of frames) f.b.splice(sel.k, 1); sel.k = Math.max(0, Math.min(sel.k, frames[0].b.length - 1)); changed(true); };
    $('tbOut').onclick = () => download('varibank-data.txt', text(), 'text/plain');
    $('tbIn').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { const [a, b] = parse(await f.text()); frames = a; if (parts) parts = b; sel = {f: 0, k: 0}; psel = 0; fitPitch(); chord.fit(); $('tbMsg').textContent = f.name + ' · pitches read as ' + (midi() ? 'MIDI (mode 2)' : 'Hz (mode 1)'); changed(true); }
      catch (err) { $('tbMsg').textContent = err.message; }
    };
    if (parts) {
      $('tpAddLine').onclick = () => { psel = addLine(parts, cursor(), true); changed(true); };
      $('tpAdd').onclick = () => { for (const f of parts) f.b.push({p: (f.b.at(-1)?.p || 0) + 1, a: .5}); changed(true); };
      $('tpRemove').onclick = () => { if (parts[0].b.length < 2) return; for (const f of parts) f.b.pop(); changed(true); };
    }
    // Pointer on the time view: drag a dot, click for the cursor, Shift-click for a new timepoint.
    const cv = $('tbTime');
    cv.onpointerdown = e => {
      const h = hit(e);
      if (h.best) { sel = h.best; drag = h.best; cv.setPointerCapture(e.pointerId); ctx.curves?.fromSource(frames[h.best.f].t); renderTables(); draw(); return; }
      if (e.shiftKey) { sel.f = addLine(frames, h.t, false); changed(true); }
      ctx.curves?.fromSource(h.t); draw();
    };
    cv.onpointermove = e => {
      const h = hit(e);
      if (!drag) { readout('Pointer: ' + seconds(h.t) + ' · ' + freqPlot.noteName(toMidi(fy(h.y, h.h))) + ' · ' + fmt(fy(h.y, h.h), 5) + ' Hz'); return; }
      let f = clamp(fy(h.y, h.h), .1, nyquist()); if ($('tbSnap').checked) f = toHz(Math.round(toMidi(f)));
      const x = frames[drag.f].b[drag.k]; x.p = clean(midi() ? toMidi(f) : f); drawTime(); drawResp(); chord.draw();
      readout('Timepoint ' + (drag.f + 1) + ', band ' + (drag.k + 1) + ': ' + freqPlot.describe(toMidi(f), dbLevel(Math.max(x.a, .001)))); ctx.markChanged(); ctx.update();
    };
    cv.onpointerup = cv.onpointercancel = () => { if (drag) { drag = null; renderTables(); readout(null); } };
    cv.onpointerleave = () => { if (!drag) readout(null); };
    cv.addEventListener('wheel', e => {   // Ctrl/⌘ + wheel: zoom the frequency axis around the pointer; Alt + wheel: move it
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return; e.preventDefault();
      const b = cv.getBoundingClientRect(), at = fy(e.clientY - b.top, b.height), r = Math.log(fHi / fLo), d = Math.sign(e.deltaY);
      if (e.altKey) { const k = Math.exp(d * r / 10); setFreqView(fLo * k, fHi * k); }
      else { const k = d > 0 ? 1.25 : .8; setFreqView(at * (fLo / at) ** k, at * (fHi / at) ** k); }
      draw();
    }, {passive: false});
    freqPlot.wire('tb', $('tbResp'), view, draw); chord.wire(); fitPitch(); chord.fit();
    new ResizeObserver(draw).observe(cv); new ResizeObserver(draw).observe($('tbResp'));
  }
  // Preset form of a table, and its check on loading.
  const store = list => list.map(f => ({time: f.t, values: f.b.map(x => [x.p, x.a])}));
  const load = list => { if (!Array.isArray(list) || !list.length || list.some(f => !Number.isFinite(f.time) || !Array.isArray(f.values) || f.values.length !== list[0].values.length || f.values.some(v => !Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite)))) throw Error('Invalid time-varying filter table in preset.'); return list.map(f => ({t: f.time, b: f.values.map(([p, a]) => ({p, a}))})); };
  function save() { return {timedBank: {lines: store(frames), ...(parts ? {partials: store(parts)} : {})}}; }
  function restore(p) {
    const d = p.timedBank; if (!d) throw Error('Missing time-varying filter table in preset.');
    frames = load(d.lines); if (parts) parts = load(d.partials);
    sel = {f: 0, k: 0}; psel = 0; lastMode = p.mode; if ($('tbTime')) { fitPitch(); chord.fit(); }
  }
  function loadText(name, src) {
    if (name !== opts.file) return null;
    const [a, b] = parse(src); frames = a; if (parts) parts = b; sel = {f: 0, k: 0}; psel = 0; fitPitch(); chord.fit(); changed(true);
    return 'pitches read as ' + (midi() ? 'MIDI (mode 2)' : 'Hz (mode 1)');
  }
  return {mount, render, problem, argument, save, restore, loadText, update: draw, laneOverlay: () => draw(), sourceLoaded: () => draw(),
    get text() { return text(); }, filtersAt, bandsAt, view, chord, get lines() { return frames; }, get partials() { return parts; },
    responseAt: f => freqPlot.bankResponse(filtersAt(cursor()), f, ctx.curves && opts.q ? ctx.curves.atCursor(opts.q) : 20, ctx.state[opts.gain] ?? 1, !!ctx.state[opts.double], ctx.rate)};
};
// ---------------------------------------------------------------- MODULE: Filter bank preview (FILTER BANK, BANKFRQS)
// The bands a process computes from its own parameters, not edited band by band. Shown with the views of the
// Filter-bank table: the frequency plot over the source spectrum (with the bank response when opts.q is given),
// a read-only Chord view and the list of frequencies as CDP will use or print them (six decimals).
// opts: {bands(ctx) → {hz: [...], problem: ''}, q (curve id), double (switch id), relative (draw the response with
// its maximum at 0 dB, for a process that rescales its output), caption(ctx) → extra text, label,
// handles: [{id, name}] (number fields drawn as draggable lines on the plot, e.g. lofrq and hifrq; snap optional),
// qAtEnd: 'NOTE-ID' (the engine uses one Q, the curve's value at the end of the source: draw that Q and say so)}
CDP.modules.bankPreview = function (ctx, opts) {
  const view = freqPlot.view(), toMidi = f => 69 + 12 * Math.log2(f / 440);
  let selected = 0, cache = null;
  // The page computes the bands; the result is cached until the next draw.
  const bands = () => { if (!cache) { try { cache = opts.bands(ctx); } catch (e) { cache = {hz: [], problem: e.message}; } } return cache; };
  // Q as the engine will use it: at the cursor, or the value at the end of the source.
  const varies = () => { if (!opts.q || !ctx.curves) return false; const r = ctx.curves.rows(opts.q); return r.some(n => n.v !== r[0].v); };
  const qAtEnd = () => opts.qAtEnd && (!opts.qAtEndWhen || opts.qAtEndWhen(ctx)) && varies() ? ctx.curves.valueAt(opts.q, ctx.d) : null;
  const settings = () => ({q: opts.q && ctx.curves ? qAtEnd() ?? ctx.curves.atCursor(opts.q) : null, dbl: !!ctx.state[opts.double], t: ctx.curves ? ctx.curves.cursor : 0});
  const handles = opts.handles || [];
  let drag = null;
  // Draggable frequency lines for number fields such as lofrq and hifrq.
  const handleAt = (x, w) => { let best = null, d = 8; for (const hd of handles) { const v = ctx.state[hd.id]; if (!(v > 0)) continue; const dx = Math.abs(freqPlot.x(clamp(v, 20, ctx.rate / 2), w, ctx.rate / 2) - x); if (dx < d) { d = dx; best = hd; } } return best; };
  function dragTo(hd, x, w) {
    const nyq = ctx.rate / 2; let f = clamp(freqPlot.f(x, w, nyq), .1, nyq);
    if ($('previewSnap')?.checked) f = clamp(440 * 2 ** ((Math.round(toMidi(f)) - 69) / 12), .1, nyq);
    ctx.state[hd.id] = Number(f.toFixed($('previewSnap')?.checked ? 4 : 2)); ctx.touch?.(hd.id); ctx.sync(); ctx.markChanged(); ctx.update();
    readout(hd.name + ' ' + fmt(ctx.state[hd.id], 6) + ' Hz · ' + freqPlot.noteName(toMidi(ctx.state[hd.id])));
  }
  const response = (f, q = settings().q, dbl = settings().dbl) => freqPlot.bankResponse(bands().hz.filter(h => h > 0).map(hz => ({hz, gain: 1})), f, q, 1, dbl, ctx.rate);
  // Highest response, for processes that rescale their output to a peak.
  function peak(q, dbl) { let m = 0; const nyq = ctx.rate / 2; for (let k = 0; k <= 600; k++) m = Math.max(m, response(20 * (nyq / 20) ** (k / 600), q, dbl)); for (const h of bands().hz) if (h > 0 && h < nyq) m = Math.max(m, response(h, q, dbl)); return m || 1; }
  function readout(text) {
    if (text) { $('previewReadout').textContent = text; return; }
    const h = bands().hz[selected]; $('previewReadout').textContent = h > 0 ? 'Band ' + (selected + 1) + ': ' + freqPlot.describe(toMidi(h), 0) : '';
  }
  const chord = CDP.chordView({id: 'previewNotes', readOnly: true,
    notes: () => bands().hz.map((h, i) => ({i, m: h > 0 ? toMidi(h) : NaN, db: 0, bad: !(h > 0)})).filter(n => Number.isFinite(n.m)),
    selected: () => selected, select: i => { selected = i; draw(); }, set() {}, add() {}, done() {}, snap: () => false,
    pitchRange: () => [-76.24, toMidi(ctx.rate / 2)], name: i => 'Band ' + (i + 1),
    label: nt => freqPlot.noteName(nt.m) + ' · ' + fmt(440 * 2 ** ((nt.m - 69) / 12), 2) + ' Hz', describe: (m, db) => freqPlot.describe(m, db), readout});
  // Plot, captions and frequency list.
  function draw() {
    cache = null; const box = surface('previewPlot'); if (!box) return; const {ctx: c, w, h} = box, nyq = ctx.rate / 2, s = settings(), b = bands();
    freqPlot.backdrop(c, w, h, ctx.source, nyq, view, s.t);
    if (s.q !== null && !b.problem && b.hz.length) { const k = opts.relative ? 1 / peak(s.q, s.dbl) : 1; freqPlot.curve(c, w, h, nyq, view, f => response(f, s.q, s.dbl) * k); }
    for (const [i, hz] of b.hz.entries()) {
      if (!(hz > 0)) continue; const x = freqPlot.x(clamp(hz, 20, nyq), w, nyq), y = clamp(freqPlot.y(0, h, view), 0, h), on = i === selected;
      line(c, x, h, x, y, on ? '#d8ffff' : '#9cc5d6', on ? 2.5 : 1.2);
    }
    for (const hd of handles) {
      const v = ctx.state[hd.id]; if (!(v > 0)) continue; const x = freqPlot.x(clamp(v, 20, nyq), w, nyq), on = drag === hd;
      c.save(); c.setLineDash([5, 4]); line(c, x, 0, x, h, on ? '#fff2a8' : '#e8c95a', on ? 2 : 1.2); c.restore();
      c.fillStyle = '#e8c95a'; c.font = '11px ui-monospace, monospace'; c.textAlign = x > w - 60 ? 'right' : 'left'; c.fillText(hd.name, x + (x > w - 60 ? -4 : 4), 12);
    }
    const qNote = qAtEnd() !== null ? 'Q changes over time, but with these settings ' + opts.qAtEnd.split('-')[0] + ' uses one Q for the whole output: the value at the end of the source, ' + fmt(s.q, 5) + '. The plot shows that Q. ' + (opts.qAtEndHint || '') : '';
    $('previewInfo').textContent = (b.problem ? '' : (s.q !== null ? 'Orange: ' + (opts.relative ? 'shape of the bank response' : 'response of the bank') + ' at ' + seconds(s.t) + ' (Q ' + fmt(s.q, 5) + (s.dbl ? ', double filtering' : '') + ')' + (opts.relative ? '; 0 dB = its maximum' : '') + ', from the CDP filter equations. ' : '') +
      'Blue: the ' + b.hz.length + ' band' + (b.hz.length === 1 ? '' : 's') + ', each at level 1. ') + (handles.length ? 'Yellow dashed lines: ' + handles.map(hd => hd.name).join(' and ') + '; drag them to change the values. ' : '') + qNote + (opts.caption?.(ctx) || '') + ' ' + freqPlot.caption(view, s.t);
    const list = $('previewList'); list.textContent = b.problem ? '' : b.hz.map((hz, i) => String(i + 1).padStart(4) + '  ' + hz.toFixed(6).padStart(14) + ' Hz  ' + (hz > 0 ? freqPlot.noteName(toMidi(hz)) : '(no pitch)')).join('\n');
    $('previewCount').textContent = b.problem ? '' : b.hz.length + ' band' + (b.hz.length === 1 ? '' : 's');
    chord.draw(); readout(null);
  }
  function mount(holder) {
    holder.append(el('div', {class: 'filterbank', html: '<h3>' + (opts.label || 'Filter bands computed by CDP') + '</h3>' +
      '<canvas id="previewPlot" class="canvas bankplot" aria-label="Filter bands and response"></canvas><div class="subtle" id="previewInfo"></div>' + freqPlot.controls('preview') +
      (handles.length ? '<label><input type="checkbox" id="previewSnap"> Snap ' + handles.map(hd => hd.name).join(' and ') + ' to semitones (off = free)</label>' : '') +
      '<div class="mono readout" id="previewReadout" role="status"></div>' + chord.html('Notes (the same bands as a chord)') +
      '<details class="banklist"><summary>Frequency list · <span id="previewCount"></span></summary><pre id="previewList"></pre></details>'}));
    // Pointer: drag a frequency line, or select the nearest band.
    const plot = $('previewPlot');
    plot.onpointermove = e => {
      const r = plot.getBoundingClientRect(), x = e.clientX - r.left;
      if (drag) { dragTo(drag, x, r.width); return; }
      const hd = handleAt(x, r.width); plot.style.cursor = hd ? 'ew-resize' : '';
      const f = freqPlot.f(x, r.width, ctx.rate / 2); readout((hd ? 'Drag ' + hd.name + ' · ' : '') + 'Pointer: ' + freqPlot.describe(toMidi(f), freqPlot.db(e.clientY - r.top, r.height, view)));
    };
    plot.onpointerleave = () => { if (!drag) readout(null); };
    const endDrag = () => { if (drag) { drag = null; draw(); } };
    plot.onpointerup = endDrag; plot.onpointercancel = endDrag;
    plot.onpointerdown = e => { const r = plot.getBoundingClientRect(), x = e.clientX - r.left; const hd = handleAt(x, r.width); if (hd) { drag = hd; plot.setPointerCapture(e.pointerId); e.preventDefault(); draw(); return; } let best = -1, d = 14; for (const [i, hz] of bands().hz.entries()) { if (!(hz > 0)) continue; const dx = Math.abs(freqPlot.x(clamp(hz, 20, ctx.rate / 2), r.width, ctx.rate / 2) - x); if (dx < d) { d = dx; best = i; } } if (best >= 0) { selected = best; draw(); } };
    freqPlot.wire('preview', plot, view, draw); chord.wire(); setTimeout(() => chord.fit());
    new ResizeObserver(draw).observe(plot);
  }
  return {mount, render: () => { draw(); chord.fit(); }, update: draw, laneOverlay: () => draw(), sourceLoaded: () => { draw(); chord.fit(); },
    problem: () => bands().problem || '', responseAt: f => response(f), get q() { return settings().q; }, get hz() { return bands().hz; }, view, chord};
};
// ---------------------------------------------------------------- MODULE: Printed result (text CDP prints, no output file)
// opts: {modes, name}. In the listed modes (every mode when omitted) Render runs the command in the worker's built-in
// 'printed' job and returns CDP's printed text as the result file. Pair it with a textResult module for the same modes.
// MODIFY FINDPAN, LOUDNESS 7, SPEED 3–4.
CDP.modules.printedResult = function (ctx, opts = {}) {
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  return {renderJob() {
    if (!on()) return null;
    const {argv, tables, env} = ctx.command();
    return {message: {custom: 'printed', argv, tables, env, inputs: ctx.inputFiles(), name: opts.name || 'printed.txt'},
      commandText: Object.entries(env || {}).map(([k, v]) => k + '=' + v + ' ').join('') + ctx.program() + ' ' + argv.join(' '), tables};
  }};
};

// ---------------------------------------------------------------- MODULE: Labelled sources (several input sounds, each with its role)
// opts: {modes, roles: ['First sound (insndfile1)', 'Second sound (insndfile2)'], more: n => 'Source ' + n, min, swap,
//        check(list, ctx) → message, byMode: {<mode>: {roles, more, min, swap, title}}}. Slot 1 is the sound in the Source
// player (loaded with Load WAV); each further role has its own Load button. `more` lets the user add further sources,
// move them and remove them (MODIFY SAUSAGE, LOUDNESS 7–8). `swap` adds “Swap 1 and 2”, which exchanges the first two
// sounds (the second one then shows in the Source player). `byMode` replaces these options in the listed modes
// (LOUDNESS: two roles in mode 5, a list in modes 7–8). CDP receives /in.wav, /in2.wav, /in3.wav … in slot order.
// With analysis: true, slots take mono analysis files, or mono WAVs that the page analyses with the settings of source 1
// (CDP.wavAnalysis), and stage each one under its native suffix.
// The preset lists the slot names.
CDP.modules.labelledSources = function (ctx, opts = {}) {
  const o = () => ({...opts, ...(opts.byMode?.[ctx.mode] || {})});
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  const roles = () => o().roles || ['Source (infile)'];
  const analysis = opts.analysis ? CDP.analysisSource.wav : null;
  const accept = analysis?.accept || '.wav,.wave,audio/wav';
  const loadLabel = analysis?.label || 'Load WAV';
  const inputPath = (file, i) => '/in' + (i ? i + 1 : '') + '.' + (analysis ? file.ext : 'wav');
  // extra holds slots 2 and up; slot 1 is always the page's own source.
  const extra = [];   // slots 2 …
  const label = i => roles()[i] ?? (o().more ? o().more(i + 1) : 'Source ' + (i + 1));
  // The extra slots in use: one per further role, and every added source when the mode takes a list.
  const used = () => { while (extra.length < roles().length - 1) extra.push(null); return o().more ? extra.length : roles().length - 1; };
  const player = new Audio();
  let panel, request = 0, playing = null;
  // Slot 1 in the same form as the other slots.
  const mainEntry = () => analysis ? ctx.source : ctx.source ? {name: ctx.source.name, bytes: ctx.source.bytes, rate: ctx.source.rate, channels: ctx.source.channels, d: ctx.source.d} : null;
  // Reads a file for a slot. On analysis pages a WAV is analysed with the settings of source 1, so that the files
  // match.
  async function entry(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (analysis) {
      if (!CDP.wavAnalysis.isSound(bytes)) return {...analysis.parse(bytes), name: file.name};
      $('lsMsg').textContent = 'Analysing ' + file.name + '…';
      const made = await CDP.wavAnalysis.make('analysis', bytes, file.name, ctx.source ? CDP.wavAnalysis.settingsOf(ctx.source) : undefined);
      return {...analysis.parse(made.bytes), name: made.name};
    }
    const w = parseWave(bytes);
    return {name: file.name, bytes, rate: w.rate, channels: w.channels, d: w.d};
  }
  // Source 1 has new analysis settings: the other sources made from a WAV follow.
  let refreshing = false, refreshRequest = 0;
  async function refresh(files) {
    const n = ++refreshRequest; refreshing = true;
    try {
      for (const f of files) {
        const o = CDP.wavAnalysis.origin(f.bytes), made = await CDP.wavAnalysis.make('analysis', o.bytes, o.name, CDP.wavAnalysis.settingsOf(ctx.source));
        if (n !== refreshRequest) return;
        if (extra.includes(f)) extra[extra.indexOf(f)] = {...analysis.parse(made.bytes), name: made.name};
      }
    } catch (err) { if (n === refreshRequest) $('lsMsg').textContent = err.message; }
    if (n === refreshRequest) { refreshing = false; changed(); }
  }
  function sourceLoaded() {
    try { const files = analysis ? extra.filter(f => f && CDP.wavAnalysis.stale(f.bytes, ctx.source)) : []; if (files.length) refresh(files); }
    catch (err) { $('lsMsg').textContent = err.message; }
    render();
  }
  const describe = f => f ? f.name + ' · ' + (analysis ? analysis.summary(f) : f.channels + ' ch · ' + f.rate + ' Hz · ' + fmt(f.d, 3) + ' s') : 'not loaded';
  function changed() { player.pause(); ctx.markChanged(); ctx.update(); render(); }
  // One hidden player for all slots; starting it stops the source and result players.
  function play(f) {
    if (!f) return; if (playing === f && !player.paused) { player.pause(); return; }
    $('sourceAudio').pause(); $('outAudio').pause(); if (player.src) URL.revokeObjectURL(player.src);
    player.src = blobURL([f.bytes], 'audio/wav'); playing = f; player.play().catch(() => {});
  }
  function swapFirst(k) {   // slot k + 2 becomes slot 1 (the Source player), slot 1 takes its place
    const first = mainEntry(), next = extra[k]; if (!first || !next) return;
    ctx.setSource(next.bytes, next.name); extra[k] = first; changed();
  }
  // One row per slot: name, load button, play button and, for added sources, the order buttons.
  function row(i) {
    const f = i ? extra[i - 1] : mainEntry(), k = i - 1, fixed = i < roles().length, more = o().more;
    const box = el('div', {class: 'controls labelled-source', 'data-slot': String(i + 1)},
      el('b', {text: (i + 1) + ' · ' + label(i)}), el('span', {class: f ? '' : 'subtle', text: i ? describe(f) : f ? describe(f) : 'load it with ' + loadLabel + ' above'}));
    if (i) {
      const pick = el('input', {type: 'file', accept, id: 'lsLoad' + i, 'aria-label': 'Load ' + label(i)});
      pick.onchange = async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return; const n = ++request;
        try { const x = await entry(file); if (n === request) { extra[k] = x; $('lsMsg').textContent = ''; changed(); } }
        catch (err) { if (n === request) $('lsMsg').textContent = err.message; }
      };
      box.append(el('label', {class: 'button'}, f ? 'Replace' : loadLabel, pick));
    }
    if (f && !analysis) box.append(el('button', {type: 'button', text: '▶ Play', onclick: () => play(f)}));
    if (i && more && !fixed) {
      box.append(el('button', {type: 'button', text: 'Earlier', disabled: i <= roles().length, onclick: () => { [extra[k - 1], extra[k]] = [extra[k], extra[k - 1]]; changed(); }}),
        el('button', {type: 'button', text: 'Later', disabled: i >= extra.length, onclick: () => { [extra[k + 1], extra[k]] = [extra[k], extra[k + 1]]; changed(); }}),
        el('button', {type: 'button', text: 'Remove', onclick: () => { extra.splice(k, 1); changed(); }}));
    }
    if (i && more && f) box.append(el('button', {type: 'button', text: 'Make it source 1', title: analysis ? 'Exchange it with source 1' : 'Exchange it with source 1, which then plays in the Source player', onclick: () => swapFirst(k)}));
    return box;
  }
  // Rebuilds the rows, the title and the buttons for the current mode.
  function render() {
    if (!panel) return;
    panel.hidden = !on();   // the rows are built in every mode, so a sound can be loaded before the mode is chosen
    const n = used(), more = o().more, loaded = extra.slice(0, n).filter(Boolean).length;
    panel.querySelector('h3').textContent = o().title || (analysis ? 'Input analysis files' : 'Input sounds');
    $('lsList').replaceChildren(...Array.from({length: 1 + n}, (_, i) => row(i)));
    $('lsSwap').hidden = !o().swap; $('lsSwap').disabled = !mainEntry() || !extra[0];
    $('lsAddLabel').hidden = !more;
    $('lsInfo').textContent = more ? (1 + loaded) + ' source' + (loaded ? 's' : '') + ' · CDP reads them in this order' : '';
  }
  // "Add sources" fills empty slots first, then appends.
  function mountSource(holder) {
    panel = el('div', {id: 'labelledSources', class: 'labelled-sources'},
      el('h3', {text: ''}), el('div', {id: 'lsList'}),
      el('div', {class: 'controls'},
        el('button', {type: 'button', id: 'lsSwap', text: 'Swap 1 and 2', onclick: () => swapFirst(0)}),
        el('label', {class: 'button', id: 'lsAddLabel'}, 'Add sources', el('input', {type: 'file', multiple: true, id: 'lsAdd', accept, 'aria-label': 'Add sources',
          onchange: async e => {
            const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; const n = ++request;
            try { const xs = []; for (const f of files) xs.push(await entry(f)); if (n !== request) return;
              for (const x of xs) { const gap = extra.indexOf(null); if (gap >= 0) extra[gap] = x; else extra.push(x); }
              $('lsMsg').textContent = ''; changed(); }
            catch (err) { if (n === request) $('lsMsg').textContent = err.message; }
          }})),
        el('span', {class: 'subtle', id: 'lsInfo'})),
      el('div', {class: 'msg', role: 'status', id: 'lsMsg'}));
    holder.append(panel); render();
  }
  const list = () => [mainEntry(), ...extra.slice(0, used()).filter(Boolean)];
  // Checks: every role filled, enough sources, matching format, then the page's own check.
  function problem() {
    if (!on()) return '';
    if (refreshing) return 'Analysing the other sources again…';
    const n = roles().length - 1; used();
    const missing = extra.slice(0, n).findIndex(f => !f);
    if (missing >= 0) return 'Load source ' + (missing + 2) + ': ' + label(missing + 1) + '.';
    const all = list();
    if ((o().min || 0) > all.length) return 'Load at least ' + o().min + ' sources.';
    if (analysis) {
      const first = all[0];
      // The containers encode original sample type differently. CDP checks mixed containers during render.
      // Files made from a WAV on the page are given a matching type (CDP.wavAnalysis.sameType).
      const native = all.find(f => !CDP.wavAnalysis.origin(f.bytes));
      const badType = all.findIndex(f => !CDP.wavAnalysis.origin(f.bytes) && f.ext === native.ext && f.originalSampleType !== undefined &&
        native.originalSampleType !== undefined && f.originalSampleType !== native.originalSampleType);
      if (badType >= 0) return 'CDP: “Incompatible original-sample-type in input file ' + inputPath(all[badType], badType) + '.”';
      if (all.some(f => f.rate !== first.rate || f.bins !== first.bins || f.window !== first.window || f.hop !== first.hop)) {
        return 'Use analysis files with matching sample rate, FFT size, window size and frame hop.';
      }
    }
    if (!analysis && all.some(f => f.rate !== all[0].rate)) return 'Every input sound must have the same sample rate (source 1: ' + all[0].rate + ' Hz).';
    return opts.check?.(all, ctx) || '';
  }
  // Methods for the page; inputFiles() gives the files under the names used in the command.
  return {mountSource, render, update: render, earlyProblem: problem, sourceLoaded,
    inputFiles() {
      if (!ctx.source) return {};
      if (analysis) {
        const all = on() ? list() : [ctx.source], bytes = CDP.wavAnalysis.sameType(all);
        return Object.fromEntries(all.map((f, i) => [inputPath(f, i), bytes[i]]));
      }
      const out = {[inputPath(ctx.source, 0)]: ctx.source.bytes};
      if (on()) list().slice(1).forEach((f, k) => { out[inputPath(f, k + 1)] = f.bytes; });
      return out;
    },
    list,
    // The slot of a virtual input name (/in.wav = 1, /in2.wav = 2 …) and its file name, for printed results.
    nameOf: path => { const m = /^\/in(\d*)\.wav$/.exec(path); if (!m) return null; const f = list()[(Number(m[1]) || 1) - 1]; return f ? f.name : null; },
    save: () => ({sources: [mainEntry()?.name ?? null, ...extra.slice(0, used()).map(f => f?.name ?? null)]})};
};

// A time–value breakpoint text (CDP's brkfile format, ";" comments) read into the curve lane `id`; returns the number of
// timepoints. Used by the Data files panel and by “Open in …” hand-overs (panLane, transposeCurve).
// Reads and checks the text, then replaces the lane's curve through a snapshot, so that undo and presets see one
// ordinary edit.
function curveFromText(ctx, id, text, check) {
  const rows = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';')).map(l => l.split(/[\s,]+/).map(Number));
  if (!rows.length || rows.some(r => r.length < 2 || !Number.isFinite(r[0]) || !Number.isFinite(r[1]))) throw Error('Each line needs a time and a value.');
  const pts = []; for (const [t, v] of rows) { if (pts.length && t <= pts.at(-1)[0]) throw Error('Times must rise from line to line (' + t + ').'); pts.push([t, v]); }
  if (pts[0][0] < 0) throw Error('Negative time ' + pts[0][0] + '.');
  if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
  const [lo, hi] = ctx.curves.lane(id).def.range.map(x => typeof x === 'function' ? x(ctx.source?.d ?? 1, ctx.source?.rate ?? 48000, ctx.source?.channels || 1) : x);
  const bad = pts.find(([, v]) => v < lo || v > hi); if (bad) throw Error('Value ' + bad[1] + ' is outside ' + lo + ' to ' + hi + '.');
  check?.(pts);
  const doc = ctx.curves.snapshot();
  Object.assign(doc.parameters[id], {curve: pts.length > 1, value: pts[0][1], points: pts, axis: null, distribution: null});
  ctx.curves.restore(doc);
  return pts.length + ' timepoints' + (pts.at(-1)[0] > ctx.curves.duration ? ' (the last ones lie beyond the timeline, ' + fmt(ctx.curves.duration, 3) + ' s)' : '');
}

// ---------------------------------------------------------------- MODULE: Pan lane (time × pan position)
// opts: {lane: 'pan' (or a list), prescale: 'prescale' (field multiplied into the gains)}. On a Type 1 pan lane it draws
// the speaker lines at −1 and +1 and the centre, and shades the zone beyond the speakers. There CDP's pan law
// (pancalc() in modify/pan.c) feeds one speaker only, at level 2 ÷ (1 + pan²), which is heard as distance. Inside the
// speakers: right = (pan + 1) ÷ 2 × √2 ÷ √(1 + pan²), left the same with 1 − (pan + 1) ÷ 2. A line under the lanes gives
// both gains at the timeline cursor. Used by MODIFY SPACE (PAN), SCALEDPAN and DSHIFT.
CDP.modules.panLane = function (ctx, opts = {}) {
  const ids = [].concat(opts.lane || 'pan');
  let info;
  // CDP's pan law, also used for the line under the lanes.
  const gains = p => {
    const r = Math.abs(p);
    if (r <= 1) { const d = Math.SQRT2 / Math.sqrt(1 + r * r), t = (p + 1) / 2; return [(1 - t) * d, t * d]; }
    const g = 2 / (1 + r * r); return p < 0 ? [g, 0] : [0, g];
  };
  function laneOverlay(c, w, h, id, lane) {
    if (!ids.includes(id)) return;
    const yR = lane.y(1), yC = lane.y(0), yL = lane.y(-1);
    c.save(); c.fillStyle = 'rgba(23,45,49,.08)';
    if (yR > 0) c.fillRect(0, 0, w, Math.min(h, yR));
    if (yL < h) c.fillRect(0, Math.max(0, yL), w, h - Math.max(0, yL));
    c.font = '10px ui-monospace,monospace'; c.textAlign = 'right'; c.fillStyle = '#50625b';
    for (const [y, text, dash] of [[yR, 'R speaker +1', [5, 3]], [yC, 'centre 0', [2, 3]], [yL, 'L speaker −1', [5, 3]]]) {
      if (y < 0 || y > h) continue;
      c.setLineDash(dash); line(c, 0, y, w, y, '#6f8f8a', 1.2); c.setLineDash([]); c.fillText(text, w - 4, y > 12 ? y - 3 : y + 11);
    }
    if (yR > 26) c.fillText('beyond the right speaker: right only, level 2 ÷ (1 + pan²)', w - 4, 12);
    if (h - yL > 26) c.fillText('beyond the left speaker: left only, level 2 ÷ (1 + pan²)', w - 4, h - 4);
    c.restore();
    showGains(id);
  }
  // Both gains at the cursor, as factors and in dB.
  function showGains(id = ids.find(x => ctx.curves?.lane(x))) {
    if (!info || !ctx.curves || !id) return;
    const p = ctx.curves.atCursor(id), k = opts.prescale ? Number(ctx.state[opts.prescale]) : 1, [l, r] = gains(p).map(g => g * (Number.isFinite(k) ? k : 1));
    const db = g => g > 0 ? fmt(20 * Math.log10(g), 2) + ' dB' : '−∞ dB';
    info.textContent = 'Pan at the cursor ' + fmt(p, 4) + ' · left gain ' + fmt(l, 4) + ' (' + db(l) + ') · right gain ' + fmt(r, 4) + ' (' + db(r) + ')' +
      (opts.prescale ? ', prescale included' : '') + (Math.abs(p) > 1 ? ' · beyond the speakers' : '');
  }
  // A pan file (time–position pairs) pasted in the Data files panel or handed over by another page (SPACEFORM, SPACE 3).
  function loadText(name, text) {
    const id = ids.find(x => { const l = name === '/' + x + '.txt' && ctx.curves?.lane(x); return l && (!l.def.modes || l.def.modes.includes(ctx.mode)); }); if (!id) return undefined;
    const r = curveFromText(ctx, id, text); ctx.markChanged(); ctx.update(); return r;
  }
  return {mount(holder) { info = el('div', {class: 'subtle', id: 'panGains', role: 'status'}); holder.append(info); },
    laneOverlay, update: () => showGains(), gains, loadText};
};

// ---------------------------------------------------------------- MODULE: Transposition curve (ratio or semitones)
// opts: {ratio: 'speed', semitones: 'semit', pairs: [[1, 2], [3, 4]]}. The two lanes hold a transposition as a speed
// ratio and in semitones, as CDP's paired modes do (MODIFY SPEED 1 and 2, 3 and 4). Switching between the modes of a
// pair converts the curve (ratio = 2^(semitones ÷ 12)) unless “Convert” is cleared. A line under the lanes gives the
// value at the cursor in both forms. loadText reads a time–semitone breakpoint file into the semitone lane (DSHIFT’s
// “Open in SPEED”). A page with a semitone lane only (CONVOLVE mode 2) gives no `ratio` and no pairs.
CDP.modules.transposeCurve = function (ctx, opts = {}) {
  const pairs = opts.pairs || [];
  const laneOf = m => { for (const [a, b] of pairs) { if (m === a) return opts.ratio; if (m === b) return opts.semitones; } return opts.semitones; };
  const pairOf = m => pairs.findIndex(p => p.includes(m));
  let last = null, box, info;
  const tidy = v => Number(v.toPrecision(10));
  // Converts one lane into the other through a snapshot: value, points, curve handles and piano-roll data.
  function convert(from, to) {
    const doc = ctx.curves.snapshot(), a = doc.parameters[from], b = doc.parameters[to];
    const lane = ctx.curves.lane(to), [lo, hi] = lane.def.range, toSemis = to === opts.semitones;
    const f = v => clamp(tidy(toSemis ? 12 * Math.log2(v) : Math.pow(2, v / 12)), lo, hi);
    Object.assign(b, {value: f(a.value), curve: a.curve, points: a.points.map(([t, v]) => [t, f(v)]), distribution: null});   // b keeps its own Y view
    // Curved handles and roll transitions are in semitones on both lanes ('st' and 'ratio'), so they carry over.
    for (const k of ['glissando', 'bends', 'handles', 'slides', 'pitchStep']) { if (a[k] !== undefined && ctx.curves.lane(to).def[k === 'slides' ? 'rollTransitions' : 'glissando']) b[k] = a[k]; else delete b[k]; }
    const own = id => doc.rolls && id in doc.rolls;
    const roll = own(from) ? doc.rolls[from] : doc.pitchRoll;
    if (ctx.curves.lane(from).def.pitch && ctx.curves.lane(to).def.pitch) { if (own(to)) doc.rolls[to] = roll; else doc.pitchRoll = roll; }
    ctx.curves.restore(doc);
  }
  // Called on every mode change: converts only when both modes belong to the same pair.
  function render() {
    const m = ctx.mode;
    if (last !== null && last !== m && pairOf(last) >= 0 && pairOf(last) === pairOf(m) && box?.checked && ctx.curves) convert(laneOf(last), laneOf(m));
    last = m; if (box) box.parentElement.hidden = !pairs.length || pairOf(m) < 0;
    show();
  }
  // Value at the cursor in both forms.
  function show() {
    if (!info || !ctx.curves) return;
    const id = laneOf(ctx.mode); if (!ctx.curves.lane(id)) { info.textContent = ''; return; }
    const v = ctx.curves.atCursor(id), semis = id === opts.semitones ? v : 12 * Math.log2(v), ratio = Math.pow(2, semis / 12);
    info.textContent = 'At the cursor: ' + (semis > 0 ? '+' : semis < 0 ? '−' : '') + fmt(Math.abs(semis), 3) + ' semitones = speed ratio ' + fmt(ratio, 5) +
      ' · the sound plays ' + (ratio >= 1 ? fmt(ratio, 4) + ' times as fast' : fmt(1 / ratio, 4) + ' times as slow') + ' there';
  }
  function loadText(name, text) {
    if (name !== '/' + opts.semitones + '.txt' || laneOf(ctx.mode) !== opts.semitones) return undefined;
    const r = curveFromText(ctx, opts.semitones, text); show(); return r;
  }
  return {mount(holder) {
    box = el('input', {type: 'checkbox', id: 'transConvert', checked: true});
    info = el('div', {class: 'subtle', id: 'transInfo', role: 'status'});
    holder.append(el('label', {hidden: !pairs.length}, box, ' Convert the transposition curve when switching between ratio and semitones'), info);
  }, render, update: show, laneOverlay: (c, w, h, id) => { if (id === laneOf(ctx.mode)) show(); }, loadText,
    restore: p => { last = p.mode; }};   // a preset brings its own curves: no conversion
};

// ---------------------------------------------------------------- MODULE: Grain ranges (low and high limits of a parameter)
// opts: {modes, pairs: [[low, high, name], …]}. For processes that draw each grain's value at random between a low and a
// high limit, either of which may be a curve (MODIFY BRASSAGE mode 7, SAUSAGE). Each pair is one row of a table: the
// two limits at the timeline cursor, and “High = low”, which copies the low lane into the high lane (no range). On
// both lanes the band between the limits is shaded. The table notes where the high limit falls below the low one.
CDP.modules.grainRanges = function (ctx, opts) {
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  let panel;
  const valueAt = (id, t) => ctx.curves.valueAt(id, t);
  // First time at which the high limit is below the low one, or null.
  function crossing([lo, hi]) {
    const d = ctx.curves.duration, n = 400;
    for (let i = 0; i <= n; i++) { const t = d * i / n; if (valueAt(hi, t) < valueAt(lo, t) - 1e-9) return t; }
    return null;
  }
  // "High = low": copies the low curve, with its handles, into the high lane.
  function copy(lo, hi) {
    const doc = ctx.curves.snapshot(), a = doc.parameters[lo];
    Object.assign(doc.parameters[hi], {value: a.value, curve: a.curve, points: a.points.map(p => p.slice()), distribution: null});
    for (const k of ['glissando', 'bends', 'handles', 'slides']) { if (a[k] !== undefined) doc.parameters[hi][k] = a[k]; else delete doc.parameters[hi][k]; }
    if (doc.rolls && hi in doc.rolls) doc.rolls[hi] = lo in doc.rolls ? doc.rolls[lo] : doc.pitchRoll;
    ctx.curves.restore(doc); ctx.markChanged(); ctx.update();
  }
  let shown = '';
  // The table is rebuilt only when a value shown in it has changed.
  function render() {
    if (!panel) return;
    panel.hidden = !on() || !ctx.curves; if (panel.hidden) return;
    const unit = id => ctx.curves.lane(id).unit || '';
    const sig = JSON.stringify(opts.pairs.map(([lo, hi]) => [ctx.curves.atCursor(lo), ctx.curves.atCursor(hi), crossing([lo, hi]), unit(lo)]));
    if (sig === shown) return; shown = sig;
    $('grTable').replaceChildren(el('tr', {}, ...['Grain parameter', 'Low at the cursor', 'High at the cursor', '', ''].map(t => el('th', {text: t}))),
      ...opts.pairs.map(([lo, hi, name]) => {
        const a = ctx.curves.atCursor(lo), b = ctx.curves.atCursor(hi), x = crossing([lo, hi]);
        return el('tr', {}, el('td', {text: name}), el('td', {text: fmt(a, 4) + ' ' + unit(lo)}), el('td', {text: fmt(b, 4) + ' ' + unit(hi)}),
          el('td', {}, el('button', {type: 'button', text: 'High = low', title: 'Copy the low limit into the high lane: every grain gets the same value', onclick: () => copy(lo, hi)})),
          el('td', {class: x === null ? 'subtle' : 'msg', text: x === null ? '' : 'high below low from ' + fmt(x, 3) + ' s'}));
      }));
  }
  // Shades the band between the limits and draws the other limit as a dashed line.
  function laneOverlay(c, w, h, id, lane) {
    if (!on()) return;
    const pair = opts.pairs.find(p => p[0] === id || p[1] === id); if (!pair) return;
    const d = lane.duration, top = [], bottom = [];
    for (let x = 0; x <= w; x += 3) { const t = x / w * d; top.push([x, lane.y(valueAt(pair[1], t))]); bottom.push([x, lane.y(valueAt(pair[0], t))]); }
    c.save(); c.fillStyle = (lane.color || '#2d6b5f') + '26'; c.beginPath();
    top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = bottom.length - 1; i >= 0; i--) c.lineTo(...bottom[i]);
    c.closePath(); c.fill();
    c.setLineDash([4, 3]); c.strokeStyle = lane.color || '#2d6b5f'; c.lineWidth = 1; c.beginPath();
    (id === pair[0] ? top : bottom).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore();
  }
  return {mount(holder) {
    panel = el('div', {id: 'grainRanges', class: 'grain-ranges'}, el('h3', {text: 'Grain ranges'}),
      el('p', {class: 'subtle', text: opts.help || 'Each grain takes a random value between the low and the high limit. Either limit may be a curve; the band between them is shaded on both lanes.'}),
      el('table', {id: 'grTable', class: 'grain-table'}));
    holder.append(panel);
  }, render, update: render, laneOverlay: (...a) => { laneOverlay(...a); render(); }, crossing};
};

// ---------------------------------------------------------------- MODULE: Grain map (the grains CDP finds, shown on the source)
// opts: {modes, detect: 'find' (default) | 'grev' | null, gate: id of the gate lane ('gate'), engine ('grain'),
//        grev: [wsiz id, trof id] (detect 'grev'), edit: null | 'values' | 'pairs' | 'times' | 'code', file, label, init,
//        fields: [{name, unit, range: [lo, hi], view: [lo, hi], log, snaps: [[label, step], …], init}] (one for 'values',
//        two for 'pairs'), editModes (modes in which the editor applies), timeUnit ('samples': the times file holds sample
//        counts), allModes (modes in which every entry applies to every grain; otherwise entry i mod n goes to
//        grain i), mark(i, count, ctx) → string (a label under grain i), help}.
// Detection runs CDP itself on the current source, never a JS copy of its rules: GRAIN FIND with the page's -b -l -h -t -x
// flags (the same breakpoint file for a gate curve), or GRAIN GREV mode 6 with the page's window and trough settings
// (one grain per unit). It reruns shortly after any of these settings change. The map draws the gate (the fixed value
// as two lines, a curve as its trace) and each grain from its onset to the next, numbered. A fixed gate can be dragged
// on the waveform. Editors bound to the grains:
//   values: one number per entry (GRAIN REPITCH semitones, RERHYTHM multipliers). The grain lane under the source shows
//           the entry each grain receives; drag a bar up or down to change that entry (optional snap).
//   pairs:  two numbers per entry (GRAIN REMOTIF transposition and multiplier); the lane edits the field chosen above it.
//   times:  new onset times (GRAIN REPOSITION timefile). The lane shows detected onsets above and new times below,
//           joined by lines; drag a new time, double-click to add one, “Take detected onsets” copies the onsets.
//   code:   a reorder code (GRAIN REORDER); the map labels each grain with its place in the output.
CDP.modules.grainMap = function (ctx, opts = {}) {
  const on = () => !opts.modes || opts.modes.includes(ctx.mode);
  const EDIT = opts.edit || null, file = opts.file || '/grains.txt', fields = opts.fields || [];
  const gateId = opts.gate === undefined ? 'gate' : opts.gate;
  // onsets are the grain starts in seconds (null while unknown); lastKey avoids a second search with the same
  // settings.
  let panel, onsets = null, status = 'Load a source to find its grains.', worker = null, lastKey = '', timer = 0, selected = -1, dragging = null, fieldIx = 0;
  // opts.editModes: the modes in which the editor applies (GRAIN GREV: the timefile in mode 7 only).
  const editing = () => !!EDIT && (!opts.editModes || opts.editModes.includes(ctx.mode)), ed = () => editing() ? EDIT : null;
  const allMode = () => (opts.allModes || []).includes(ctx.mode);
  // The text field is the model of the editor; the lane and the map read from it and write back to it.
  const text = () => $('grainList')?.value ?? opts.init ?? '';
  const numbers = () => text().trim().split(/\s+/).filter(Boolean).map(Number);
  const entries = () => EDIT === 'pairs' ? text().split(/\n/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/).map(Number)) : numbers().map(v => [v]);
  function writeEntries(list) {
    $('grainList').value = EDIT === 'pairs' ? list.map(e => e.map(v => fmt(v, 6)).join(' ')).join('\n') : list.map(e => fmt(e[0], 6)).join(EDIT === 'times' ? '\n' : ' ');
    changed();
  }
  function changed() { ctx.markChanged(); ctx.update(); ctx.redrawSource(); paintLane(); }
  // ---- detection
  // The search command, built from the page's own command, so that the gate and window settings are the same.
  function detection() {
    if (!ctx.source || !on() || !opts.detect && opts.detect !== undefined) return null;
    if (opts.detect === 'grev') {
      const [w, t] = opts.grev || ['wsiz', 'trof'];
      return {argv: ['grev', '6', '/in.wav', '/grains.txt', String(ctx.state[w]), String(ctx.state[t]), '1'], tables: {}, samples: true};
    }
    let cmd; try { cmd = ctx.command(); } catch (e) { return null; }
    const flags = cmd.argv.filter(a => /^-[blhtx]/.test(String(a)));
    const tables = Object.fromEntries(Object.entries(cmd.tables).filter(([k]) => flags.some(f => f.slice(2) === k)));
    return {argv: ['find', '/in.wav', '/grains.txt', ...flags], tables};
  }
  // Starts a search 250 ms after the last change of a setting.
  function detect() {
    const job = detection(); if (!job) return;
    const key = JSON.stringify([job.argv, job.tables, ctx.source.name, ctx.source.d]);
    if (key === lastKey) return; lastKey = key;
    clearTimeout(timer); timer = setTimeout(() => run(job), 250);
  }
  // Runs the search in a worker of its own; an older search is stopped.
  function run(job) {
    worker?.terminate(); status = 'Finding grains…'; showStatus();
    const engine = opts.engine || 'grain', w = worker = new Worker(blobURL([workerSource()], 'text/javascript'), {type: 'module'});
    w.onmessage = ({data}) => {
      if (worker !== w) return; w.terminate(); worker = null;
      if (data.error) { onsets = []; status = 'CDP found no grains with these settings · ' + data.error.split('\n').filter(Boolean).pop(); }
      else {
        const vals = new TextDecoder().decode(data.out).trim().split(/\s+/).filter(Boolean).map(Number);
        const src = ctx.source;
        onsets = job.samples ? vals.map(v => v / src.rate) : vals;   // GREV mode 6 writes sample counts (GREV-001)
        status = onsets.length + (onsets.length === 1 ? ' grain' : ' grains') + ' found by CDP (' + (job.samples ? 'grain grev 6 · ' + job.argv.slice(4, 6).join(' ') : 'grain find ' + job.argv.slice(3).join(' ')) + ')';
      }
      showStatus(); ctx.redrawSource(); paintLane(); ctx.update();
    };
    w.onerror = e => { if (worker === w) { w.terminate(); worker = null; status = 'Grain search failed · ' + e.message; showStatus(); } };
    w.postMessage({argv: job.argv, tables: job.tables, inputs: {'/in.wav': ctx.source.bytes}, outPattern: '^grains\\.txt$',
      core: CDP_ENGINE['cdp-core.wasm'], side: {[engine + '.wasm']: CDP_ENGINE[engine + '.wasm']}});
  }
  function showStatus() { if ($('grainStatus')) $('grainStatus').textContent = status; }
  // ---- what each grain receives
  // Which entry a grain receives: the list repeats when there are more grains than entries.
  function entryFor(i) { const n = entries().length; return n && !allMode() ? i % n : -1; }
  // GRAIN REORDER: the output order the code gives (ap_grain.c get_reorder_sequence, grain1.c do_the_reordered_grains).
  function reorderPlan(count) {
    const code = ($('grainCode')?.value ?? opts.init ?? '').trim();
    const m = /^([A-Za-z]+)[:-]([A-Za-z])$/.exec(code); if (!m) return null;
    const num = c => c.toLowerCase().charCodeAt(0) - 97, set = [...m[1]].map(num), min = Math.min(...set), step = num(m[2]) - set[0];
    if (step <= 0) return null;
    const out = [];
    for (let base = 0; base < count; base += step) for (const k of set) { if (base + k - min >= count) return out; out.push(base + k - min); }
    return out;
  }
  // Text under a grain in the map.
  function label(i, count) {
    if (opts.mark) return opts.mark(i, count, ctx) || '';
    if (ed() === 'code') { const plan = reorderPlan(count); if (!plan) return ''; const at = plan.reduce((a, g, k) => g === i ? [...a, k + 1] : a, []); return at.length ? '→' + at.join(',') : '–'; }
    if (ed() === 'values' || ed() === 'pairs') {
      const e = entryFor(i); if (e < 0) return allMode() ? '×' + entries().length : '';
      const v = entries()[e]; return v ? v.map((x, k) => fmt(x, 2) + (fields[k]?.short || '')).join(' ') : '';
    }
    return '';
  }
  // ---- drawing on the source
  const gateLane = () => gateId && ctx.curves?.lane(gateId);
  // Grains and gate on the source display.
  function drawSource(box) {
    if (!on() || !ctx.source) return;
    const {ctx: c, w, h} = box, d = ctx.source.d, x = t => t / d * w, y = v => h * (.5 - .46 * clamp(v, -1, 1));
    if (onsets) {
      c.font = '11px system-ui';
      onsets.forEach((t, i) => {
        const x0 = x(t), x1 = x(onsets[i + 1] ?? d);
        c.fillStyle = i % 2 ? '#7fd0ff14' : '#7fd0ff26'; c.fillRect(x0, 0, x1 - x0, h);
        line(c, x0, 0, x0, h, i === selected ? '#ffdf77' : '#7fd0ff', i === selected ? 2 : 1);
        if (x1 - x0 > 16 || onsets.length < 40) { c.fillStyle = '#d8f0ff'; c.fillText(String(i + 1), x0 + 2, 11); const l = label(i, onsets.length); if (l) { c.fillStyle = '#ffd59a'; c.fillText(l, x0 + 2, h - 4); } }
      });
    }
    const lane = gateLane();
    if (lane) {
      c.save(); c.setLineDash([5, 4]); c.strokeStyle = '#ff8f6b'; c.lineWidth = 1.5;
      for (const sign of [1, -1]) {
        c.beginPath();
        for (let px = 0; px <= w; px += 2) { const v = sign * ctx.curves.valueAt(gateId, px / w * d); px ? c.lineTo(px, y(v)) : c.moveTo(px, y(v)); }
        c.stroke();
      }
      c.restore();
      if (!lane.curve) { c.fillStyle = '#ff8f6b'; c.font = '11px system-ui'; c.fillText('gate ' + fmt(lane.value, 4) + (dragging === 'gate' ? '' : ' · drag to change'), w - 150, y(lane.value) - 3); }
    }
  }
  // A fixed gate can be dragged on the waveform; these handlers return true when they have used the event.
  function nearGate(e) {
    const lane = gateLane(); if (!lane || lane.curve || !ctx.source) return false;
    const r = $('source').getBoundingClientRect(), py = e.clientY - r.top, h = r.height;
    return [1, -1].some(s => Math.abs(py - h * (.5 - .46 * s * lane.value)) < 6);
  }
  function setGate(e) {
    const r = $('source').getBoundingClientRect(), v = Math.abs((.5 - (e.clientY - r.top) / r.height) / .46);
    ctx.curves.lane(gateId).value = Number(clamp(v, 0, 1).toFixed(4)); ctx.curves.sync(); ctx.markChanged(); ctx.update(); detect();
  }
  function pointerDown(e) {
    if (!on() || e.button !== 0 || !nearGate(e)) return false;
    dragging = 'gate'; $('source').setPointerCapture(e.pointerId); return true;
  }
  function pointerMove(e) { if (dragging !== 'gate') return false; setGate(e); return true; }
  function pointerLost() { if (dragging !== 'gate') return false; dragging = null; ctx.redrawSource(); return true; }
  // ---- grain lane (values, pairs, times)
  const field = () => fields[fieldIx] || fields[0] || {};
  // Time span of the lane, and conversion between values and pixels.
  function laneSpan() { const d = ctx.source?.d || 1; if (ed() !== 'times') return d; const t = numbers(); return Math.max(d, (t[t.length - 1] || 0) + .25); }
  function yOf(v, f, h) {
    const [lo, hi] = f.view || f.range;
    const k = f.log ? (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) : (v - lo) / (hi - lo);
    return h - 6 - clamp(k, 0, 1) * (h - 12);
  }
  function vOf(py, f, h) {
    const [lo, hi] = f.view || f.range, k = clamp((h - 6 - py) / (h - 12), 0, 1);
    let v = f.log ? Math.exp(Math.log(lo) + k * (Math.log(hi) - Math.log(lo))) : lo + k * (hi - lo);
    const step = Number($('grainSnap')?.value || 0); if (step) v = Math.round(v / step) * step;
    return Number(clamp(v, f.range[0], f.range[1]).toFixed(6));
  }
  // The bars of the lane: [{x0, x1, entry}] in canvas pixels.
  function bars(w) {
    const list = entries(); if (!list.length) return [];
    if (allMode() || !onsets?.length) return list.map((_, k) => ({x0: k / list.length * w, x1: (k + 1) / list.length * w, entry: k}));
    const d = ctx.source.d;
    return onsets.map((t, i) => ({x0: t / d * w, x1: (onsets[i + 1] ?? d) / d * w, entry: i % list.length, grain: i}));
  }
  // Lane: onsets and new times joined by lines, or one bar per grain.
  function paintLane() {
    const canvas = $('grainLane'); if (!canvas || canvas.hidden) return;
    const b = surface(canvas); if (!b) return;
    const {ctx: c, w, h} = b; c.fillStyle = '#16292b'; c.fillRect(0, 0, w, h); c.font = '11px system-ui';
    if (ed() === 'times') {
      const span = laneSpan(), x = t => t / span * w, times = numbers();
      if (ctx.source) { c.fillStyle = '#203436'; c.fillRect(0, 0, x(ctx.source.d), h / 2 - 8); }
      (onsets || []).forEach((t, i) => { line(c, x(t), 4, x(t), h / 2 - 12, '#7fd0ff'); if (i < times.length) line(c, x(t), h / 2 - 12, x(times[i]), h / 2 + 12, '#7fd0ff55'); });
      times.forEach((t, i) => { line(c, x(t), h / 2 + 12, x(t), h - 4, i === selected ? '#ffdf77' : '#ffb178', i === selected ? 3 : 2); c.fillStyle = '#ffd59a'; c.fillText(String(i + 1), x(t) + 3, h - 6); });
      c.fillStyle = '#9fb7b4'; c.fillText('detected onsets', 4, 12); c.fillText('new times (timefile)', 4, h / 2 + 24);
      return;
    }
    const f = field(), list = entries(), zero = yOf(f.log ? 1 : clamp(0, (f.view || f.range)[0], (f.view || f.range)[1]), f, h);
    line(c, 0, zero, w, zero, '#3f5555');
    for (const bar of bars(w)) {
      const v = list[bar.entry]?.[fieldIx]; if (!Number.isFinite(v)) continue;
      const yy = yOf(v, f, h);
      c.fillStyle = bar.entry === selected ? '#ffdf77' : bar.grain !== undefined && bar.grain >= list.length ? '#ffb17888' : '#ffb178';
      c.fillRect(bar.x0 + 1, Math.min(yy, zero), Math.max(1, bar.x1 - bar.x0 - 2), Math.max(1, Math.abs(zero - yy)));
      if (bar.x1 - bar.x0 > 26) { c.fillStyle = '#e8f2ef'; c.fillText(fmt(v, 2), bar.x0 + 3, yy < zero ? yy + 11 : yy - 3); }
    }
    c.fillStyle = '#9fb7b4'; c.fillText(f.name + (allMode() ? ' · every grain plays all entries' : onsets?.length ? ' · bar = entry each grain receives' : ''), 4, 12);
  }
  function laneTime(e) { const r = $('grainLane').getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * laneSpan(); }
  // Pointer on the lane: select and drag a bar or a time; double-click adds a time.
  function bindLane() {
    const canvas = $('grainLane');
    canvas.addEventListener('pointerdown', e => {
      if (!on() || e.button !== 0) return;
      const r = canvas.getBoundingClientRect(), px = e.clientX - r.left;
      if (ed() === 'times') {
        const times = numbers(), tol = 7 / r.width * laneSpan(), t = laneTime(e);
        let best = -1; times.forEach((v, i) => { if (Math.abs(v - t) <= tol && (best < 0 || Math.abs(v - t) < Math.abs(times[best] - t))) best = i; });
        selected = best; paintLane(); if (best < 0) return;
      } else {
        const bar = bars(r.width).find(b => px >= b.x0 && px < b.x1); if (!bar) return;
        selected = bar.entry; setBar(e);
      }
      dragging = 'lane'; canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => { if (dragging !== 'lane') return; if (ed() === 'times') moveTime(e); else setBar(e); });
    canvas.addEventListener('lostpointercapture', () => { if (dragging === 'lane') dragging = null; });
    canvas.addEventListener('dblclick', e => {
      if (ed() !== 'times') return;
      const times = numbers(), t = Number(laneTime(e).toFixed(4));
      if (times.some(v => Math.abs(v - t) < .001)) return;
      times.push(t); times.sort((a, b) => a - b); selected = times.indexOf(t); writeEntries(times.map(v => [v]));
    });
  }
  function setBar(e) {
    const r = $('grainLane').getBoundingClientRect(), list = entries(), f = field();
    if (!list[selected]) return;
    list[selected][fieldIx] = vOf(e.clientY - r.top, f, r.height); writeEntries(list);
  }
  function moveTime(e) {
    const times = numbers(), i = selected; if (i < 0) return;
    const lo = (times[i - 1] ?? -.001) + .001, hi = (times[i + 1] ?? Infinity) - .001;
    times[i] = Number(clamp(laneTime(e), Math.max(0, lo), hi).toFixed(4)); writeEntries(times.map(v => [v]));
  }
  // ---- panel
  // Panel: status, help text, buttons, lane and text field.
  function mountSource(holder) {
    const kids = [el('h3', {text: 'Grain map'}), el('output', {id: 'grainStatus', class: 'subtle', 'aria-live': 'polite', text: status})];
    if (opts.help) kids.push(el('p', {class: 'subtle', text: opts.help}));
    if (EDIT === 'code') kids.push(el('label', {}, opts.label + ' ', el('input', {id: 'grainCode', value: opts.init || '', spellcheck: 'false', oninput: changed})));
    if (EDIT && EDIT !== 'code') {
      const controls = el('div', {class: 'controls'});
      if (fields.length > 1) controls.append(el('label', {}, 'Lane shows ', el('select', {id: 'grainField', onchange: e => { fieldIx = Number(e.target.value); setSnaps(); paintLane(); }}, ...fields.map((f, i) => new Option(f.name, i)))));
      if (fields.some(f => f.snaps)) controls.append(el('label', {}, 'Snap ', el('select', {id: 'grainSnap'})));
      controls.append(el('button', {type: 'button', id: 'grainFill', text: EDIT === 'times' ? 'Take detected onsets' : 'One entry per grain', onclick: fill}),
        el('button', {type: 'button', text: 'Clear', onclick: () => { selected = -1; $('grainList').value = ''; changed(); }}));
      if (EDIT === 'times') controls.append(el('button', {type: 'button', text: 'Delete selected time', onclick: () => { const t = numbers(); if (selected < 0) return; t.splice(selected, 1); selected = -1; writeEntries(t.map(v => [v])); }}));
      kids.push(el('div', {id: 'grainEditor'}, controls, el('canvas', {id: 'grainLane', class: 'canvas', style: 'width:100%;height:110px;display:block;touch-action:none', 'aria-label': 'Grain lane'}),
        el('label', {class: 'grain-list'}, opts.label + ' ', el('textarea', {id: 'grainList', rows: EDIT === 'values' ? 2 : 4, spellcheck: 'false', oninput: changed}))));
    }
    panel = el('div', {id: 'grainMap', class: 'grain-ranges'}, ...kids); holder.append(panel);
    if ($('grainList')) { $('grainList').value = opts.init || ''; bindLane(); setSnaps(); new ResizeObserver(paintLane).observe($('grainLane')); }
  }
  function setSnaps() {
    const s = $('grainSnap'); if (!s) return;
    const list = field().snaps || [['Off', 0]]; s.replaceChildren(...list.map(([name, step]) => new Option(name, step)));
    s.parentElement.hidden = !field().snaps;
  }
  // Fills the list with one entry per grain, repeating the present entries, or copies the detected onsets.
  function fill() {
    if (!onsets?.length) { status = 'No grains found yet: adjust the gate first.'; showStatus(); return; }
    if (ed() === 'times') { writeEntries(onsets.map(t => [t])); return; }
    const list = entries(), dflt = fields.map(f => f.init ?? (f.log ? 1 : 0));
    writeEntries(onsets.map((_, i) => list.length ? list[i % list.length].slice() : dflt.slice()));
  }
  function render() { if (panel) panel.hidden = !on(); if ($('grainEditor')) $('grainEditor').hidden = !editing(); paintLane(); detect(); }
  // Checks of the text in each editor form.
  function problem() {
    if (!on() || !ed()) return '';
    if (ed() === 'code') {
      const code = $('grainCode').value.trim(), m = /^([A-Za-z]+)([:-])([A-Za-z])$/.exec(code);
      if (!m) return 'Reorder code: letters, then “:” (or “-”) and one final letter, for example adb:c.';
      if (/[A-Z]$/.test(code)) return 'Reorder code: write the final letter in lower case.';
      if (m[3].toLowerCase().charCodeAt(0) - m[1][0].toLowerCase().charCodeAt(0) <= 0) return 'Reorder code: the final letter must come after the first letter of the pattern (the pattern must advance).';
      return '';
    }
    const list = entries();
    if (!list.length) return 'Enter at least one entry in ' + opts.label.replace(/ \(.*/, '') + '.';
    if (ed() === 'times') {
      const t = list.map(e => e[0]);
      return t.some((v, i) => !Number.isFinite(v) || v < 0 || (i && v <= t[i - 1])) ? 'Timefile: times from 0 upwards, each later than the one before.' : '';
    }
    for (const [i, e] of list.entries()) {
      if (e.length !== fields.length) return 'Entry ' + (i + 1) + ' needs ' + fields.length + ' numbers.';
      for (const [k, f] of fields.entries()) if (!Number.isFinite(e[k]) || e[k] < f.range[0] || e[k] > f.range[1]) return 'Entry ' + (i + 1) + ': ' + f.name + ' must lie between ' + fmt(f.range[0], 6) + ' and ' + fmt(f.range[1], 6) + '.';
    }
    return '';
  }
  // The datafile for CDP, or the reorder code itself, which is a command argument.
  function argument(tables) {
    if (ed() === 'code') return $('grainCode').value.trim();
    // opts.timeUnit 'samples': CDP reads the times as sample counts (GRAIN GREV mode 7, mono only: GREV-001).
    const value = v => ed() === 'times' && opts.timeUnit === 'samples' ? String(Math.round(v * ctx.source.rate)) : cdpNumber(v);
    tables[file] = ed() === 'pairs' ? entries().map(e => e.map(v => cdpNumber(v)).join(' ')).join('\n') + '\n' : entries().map(e => value(e[0])).join('\n') + '\n';
    return file;
  }
  function loadText(name, t) {
    if (!EDIT || EDIT === 'code' || name !== file) return undefined;
    $('grainList').value = t.trim(); changed(); return entries().length + ' entries';
  }
  function sourceLoaded() { onsets = null; selected = -1; lastKey = ''; status = 'Finding grains…'; showStatus(); detect(); }
  function save() { return EDIT === 'code' ? {grainCode: $('grainCode').value} : EDIT ? {grainList: $('grainList').value} : {}; }
  function restore(p) { if (EDIT === 'code' && typeof p.grainCode === 'string') $('grainCode').value = p.grainCode; else if (EDIT && EDIT !== 'code' && typeof p.grainList === 'string') $('grainList').value = p.grainList; }
  return {mountSource, render, update: () => { detect(); }, drawSource, pointerDown, pointerMove, pointerLost, problem, argument, loadText, sourceLoaded, save, restore,
    get onsets() { return onsets; }, get status() { return status; }};
};

// ---------------------------------------------------------------- MODULE: PSOW worker jobs (Pitch trace, FOF map)
// Custom worker jobs for the PSOW pages. Each step runs one CDP program with only its own side module loaded.
//   pitchtrace: pvoc anal 1 → repitch getpitch 1 (flags) → ptobrk withzeros (min-pitch-dur), as the PSOW manual gives it.
//   psowcuts:   one run of psowcuts.wasm (psow.c with one added print loop, library/tools/psowcuts.patch): prints every
//               cut point (grain start, in samples) that the PSOW programs compute from the source and the pitch trace.
//   psowlocate: the unchanged psow.wasm, `psow locate` once per grain start (slow; it checks the measurement build).
const PSOW_JOBS = function (CUSTOM) {
  // step() loads one program and runs it; printed() accepts programs that write no file.
  const step = (data, prog, argv, inputs, tables, out, so, se) =>
    cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, so, se, out);
  const printed = async (...a) => { try { await step(...a); } catch (e) { if (!/wrote no output file/.test(e.message)) throw e; } };
  CUSTOM.pitchtrace = async data => {
    const so = [], se = [];
    const ana = (await step(data, 'pvoc', ['anal', '1', '/in.wav', '/a.ana'], {'/in.wav': data.wav}, {}, /^a\.ana$/, so, se))[0].bytes;
    const frq = (await step(data, 'repitch', ['getpitch', '1', '/a.ana', '/o.ana', '/p.frq', ...data.flags], {'/a.ana': ana}, {}, /^p\.frq$/, so, se))[0].bytes;
    const txt = (await step(data, 'ptobrk', ['withzeros', '/p.frq', '/p.txt', String(data.minDur)], {'/p.frq': frq}, {}, /^p\.txt$/, so, se))[0].bytes;
    return {outs: [{name: 'p.txt', bytes: txt}], log: so.join('\n')};
  };
  CUSTOM.psowcuts = async data => {
    const so = [], se = [];
    await printed(data, 'psowcuts', ['locate', '/in.wav', '/p.txt', '0'], {'/in.wav': data.wav}, {'/p.txt': data.trace}, /^$/, so, se);
    const cuts = [...so.join('\n').matchAll(/CUT (\d+)/g)].map(m => m[1]).join(' ');
    return {outs: [{name: 'cuts.txt', bytes: new TextEncoder().encode(cuts)}]};
  };
  CUSTOM.psowlocate = async data => {
    const cuts = []; let t = 0;
    for (;;) {
      const so = [], se = [];
      try { await printed(data, 'psow', ['locate', '/in.wav', '/p.txt', t.toFixed(6)], {'/in.wav': data.wav}, {'/p.txt': data.trace}, /^$/, so, se); }
      catch (e) { if (/too close to end/i.test(e.message)) break; throw e; }
      const m = /NEAREST GRAIN START ([\d.]+)/.exec(so.join('\n')); if (!m) break;
      const s = Math.round(Number(m[1]) * data.rate); if (cuts.length && s <= cuts[cuts.length - 1]) break;
      cuts.push(s); t = (s + 1) / data.rate; self.postMessage({progress: cuts.length});
    }
    return {outs: [{name: 'cuts.txt', bytes: new TextEncoder().encode(cuts.join(' '))}]};
  };
};
// PTOBRK renders with the pitchtrace job (def.workerCode = CDP.psowJobs).
CDP.psowJobs = PSOW_JOBS;
// Runs one of the jobs above in a new worker and returns its result through onDone.
function psowWorker(job, message, engines, onDone, onProgress) {
  const w = new Worker(blobURL([workerSource(PSOW_JOBS)], 'text/javascript'), {type: 'module'});
  w.onmessage = ({data}) => { if (data.progress !== undefined) { onProgress?.(data.progress); return; } w.terminate(); onDone(data); };
  w.onerror = e => { w.terminate(); onDone({error: e.message}); };
  w.postMessage({custom: job, ...message, core: CDP_ENGINE['cdp-core.wasm'], side: Object.fromEntries(engines.map(n => [n + '.wasm', CDP_ENGINE[n + '.wasm']]))});
  return w;
}
// Pitch conversions and note names for the two modules below.
const midiOf = hz => 69 + 12 * Math.log2(hz / 440), hzOf = m => 440 * 2 ** ((m - 69) / 12);
const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
function noteName(m) {
  const r = Math.round(m), c = Math.round((m - r) * 100);
  return NOTE_NAMES[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? '+' : '−') + Math.abs(c) + 'c' : '');
}

// ---------------------------------------------------------------- MODULE: Pitch trace (PSOW pitch-brkpnt-data)
// The time/Hz breakpoint file every PSOW program reads first. On loading a mono source the page makes it with CDP, by the
// chain of the PSOW manual: pvoc anal 1 → repitch getpitch 1 (without -z) → ptobrk withzeros … 20. Negative values are
// CDP's markers: −2 no signal (NOT_SOUND), −1 no pitch (NOT_PITCH). The trace is drawn on a pitch axis with note names,
// aligned in time with the Source display, and can be edited: drag a timepoint (time and pitch), Shift-click to add one,
// Alt/Option-click or Delete to remove one, the Draw tool to paint a line, octave shifts, Undo and Re-detect.
// Shape (Linear, Step, Curved) sets how the file is written between timepoints: Linear keeps the timepoints, Step holds each
// value until the next timepoint, Curved writes 8 rows per segment of a Catmull-Rom curve in pitch. The dashed line shows the
// value PSOW uses to size its grain windows: the nearest timepoint (psow.c read_validpitch_wsize_in_samps_from_brktable).
// Options: file (default '/pitch.txt'). Other modules read it through ctx.module('pitchTrace'): text, points, version,
// ready, valueAt(t) (Hz or null).
CDP.modules.pitchTrace = function (ctx, opts = {}) {
  // opts.source(ctx): another mono source than the Source player (PSOW INTERLEAVE, REPLACE: infile2), with opts.prefix for
  // the element ids, opts.key for the preset ('pitchTrace' by default) and opts.name for messages.
  // opts.minDur(ctx): min-pitch-dur comes from the page (PTOBRK), so the panel has no field for it. opts.readOnly: the trace
  // is a view of CDP's file (PTOBRK, which writes it unchanged): no editing tools, and no checks on the trace.
  const SRC = () => opts.source ? opts.source(ctx) : ctx.source, ID = s => (opts.prefix || '') + s, KEY = opts.key || 'pitchTrace', NAME = opts.name || 'Pitch trace';
  const file = opts.file || '/pitch.txt', ENGINES = ['pvoc', 'repitch', 'ptobrk'];
  const nyq = () => ctx.rate / 2;
  // repitch getpitch 1 options (cdp2k/parstruct.c "tgsnlh" + "a"; ranges and defaults cdp2k/tklib1.c, case PITCH).
  const DETECT = [
    {id: 't', desc: 'Tuning range within which harmonics count as in tune', unit: 'semitones', lo: 0, hi: () => 6, init: () => 1},
    {id: 'g', desc: 'Adjacent pitched windows needed to register a pitch', lo: 0, hi: () => 32767, init: () => 2, integer: true},
    {id: 's', desc: 'Signal to noise ratio: quieter windows count as noise', unit: 'dB', lo: 0, hi: () => 1000, init: () => 80},
    {id: 'n', desc: 'How many of the 8 loudest peaks must be harmonics', lo: 1, hi: () => 8, init: () => 5, integer: true},
    {id: 'l', desc: 'Lowest acceptable pitch', unit: 'Hz', lo: 10, hi: () => nyq() / 8, init: () => 10},
    {id: 'h', desc: 'Highest acceptable pitch', unit: 'Hz', lo: 10, hi: () => nyq() / 8, init: () => nyq() / 8}];
  // pts are the timepoints [seconds, Hz or marker]; origin says where they came from; version tells the FOF map that
  // the trace changed.
  let pts = null, shape = 'linear', origin = 'none', version = 0, status = 'Load a mono source: CDP will find its pitch trace.';
  let worker = null, sel = -1, drag = null, history = [], view = [45, 70], detect = {a: false, minDur: 20}, panel = null, log = '';
  for (const d of DETECT) detect[d.id] = null;   // null: CDP's default, flag left out
  const voiced = () => (pts || []).filter(p => p[1] > 0);
  // After every change of the trace. remember() stores a step for Undo.
  const changed = (why = 'edited') => { origin = why; version++; ctx.markChanged(); ctx.update(); paint(); ctx.redrawSource(); showStatus(); };
  const remember = () => { history.push(JSON.stringify(pts)); if (history.length > 50) history.shift(); };
  // ---- the file
  function runs() {   // voiced runs as [t, midi] lists; markers stay single rows
    const out = []; let cur = null;
    for (const [t, v] of pts || []) { if (v > 0) { if (!cur) out.push(cur = []); cur.push([t, midiOf(v)]); } else { cur = null; out.push({marker: [t, v]}); } }
    return out;
  }
  function written() {   // rows [t, v] as written to the file, by the shape
    const rows = [];
    for (const r of runs()) {
      if (r.marker) { rows.push(r.marker); continue; }
      if (shape === 'step') r.forEach((p, i) => { if (i && p[0] - r[i - 1][0] > 2e-4) rows.push([p[0] - 1e-4, hzOf(r[i - 1][1])]); rows.push([p[0], hzOf(p[1])]); });
      else if (shape === 'curved' && r.length > 2) {
        for (let i = 0; i < r.length - 1; i++) {
          const p0 = r[Math.max(0, i - 1)], p1 = r[i], p2 = r[i + 1], p3 = r[Math.min(r.length - 1, i + 2)];
          for (let k = 0; k < 8; k++) {
            const s = k / 8, f = (a, b, c, d) => .5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s * s * s);
            rows.push([p1[0] + (p2[0] - p1[0]) * s, hzOf(f(p0[1], p1[1], p2[1], p3[1]))]);
          }
        }
        const e = r[r.length - 1]; rows.push([e[0], hzOf(e[1])]);
      } else r.forEach(p => rows.push([p[0], hzOf(p[1])]));
    }
    return rows;
  }
  const text = () => written().map(([t, v]) => t.toFixed(6) + '\t' + v.toFixed(6)).join('\n') + '\n';
  function valueAt(t) {   // the written curve, linearly between rows (Hz, or null where unvoiced)
    const rows = written(); if (!rows.length) return null;
    let i = rows.findIndex(r => r[0] >= t); if (i < 0) i = rows.length - 1;
    const b = rows[i], a = rows[Math.max(0, i - 1)];
    if (a[1] <= 0 || b[1] <= 0) return (t - a[0] < b[0] - t ? a : b)[1] > 0 ? (t - a[0] < b[0] - t ? a : b)[1] : null;
    return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  }
  function parse(t) {
    const rows = t.split(/\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';')).map(l => l.split(/[\s,]+/).map(Number));
    if (!rows.length || rows.some(r => r.length < 2 || !r.slice(0, 2).every(Number.isFinite))) throw Error('each line needs a time and a frequency in Hz');
    return rows.map(r => [r[0], r[1]]);
  }
  // ---- detection by CDP
  function flags() {
    const f = [];
    for (const d of DETECT) if (detect[d.id] !== null) f.push('-' + d.id + cdpNumber(detect[d.id]));
    if (detect.a) f.push('-a');
    return f;
  }
  const MIN = () => opts.minDur ? opts.minDur(ctx) : detect.minDur;
  const chain = () => 'pvoc anal 1 · repitch getpitch 1' + (flags().length ? ' ' + flags().join(' ') : '') + ' · ptobrk withzeros ' + MIN();
  // Starts the CDP chain; the result replaces the trace.
  function run() {
    if (!SRC()) return;
    if (SRC().channels !== 1) { pts = null; status = 'PSOW needs a mono source (the CDP manual: “They apply only to mono sources”).'; showStatus(); paint(); return; }
    const issue = detectProblem(); if (issue) { status = issue; showStatus(); return; }
    worker?.terminate(); status = 'CDP is finding the pitch trace (' + chain() + ')…'; showStatus();
    const w = worker = psowWorker('pitchtrace', {wav: SRC().bytes, flags: flags(), minDur: MIN()}, ENGINES, data => {
      if (worker !== w) return; worker = null;
      if (data.error) { status = 'CDP could not make a pitch trace · ' + data.error.split('\n').filter(Boolean).pop(); showStatus(); return; }
      try { if (pts) remember(); pts = parse(new TextDecoder().decode(data.out)); } catch (e) { status = 'CDP wrote a pitch trace this page cannot read: ' + e.message; showStatus(); return; }
      log = data.log || ''; fit(); sel = -1; changed('cdp');
    });
  }
  function detectProblem() {
    for (const d of DETECT) {
      const v = detect[d.id]; if (v === null) continue;
      if (!Number.isFinite(v) || v < d.lo || v > d.hi() || (d.integer && !Number.isInteger(v))) return 'Pitch detection: ' + d.desc.toLowerCase() + ' (-' + d.id + ') must lie between ' + fmt(d.lo, 4) + ' and ' + fmt(d.hi(), 4) + '.';
    }
    if (opts.minDur) { const m = MIN(); return Number.isFinite(m) && m >= 1 && m <= 1000 ? '' : 'min-pitch-dur must be 1–1000 ms.'; }
    if (!Number.isInteger(detect.minDur) || detect.minDur < 1 || detect.minDur > 1000) return 'ptobrk min-pitch-dur must be a whole number of milliseconds from 1 to 1000.';
    return '';
  }
  // ---- drawing
  // View range from the pitches present, at least an octave.
  function fit() { const v = voiced().map(p => midiOf(p[1])); if (v.length) view = [Math.floor(Math.min(...v)) - 3, Math.ceil(Math.max(...v)) + 3]; if (view[1] - view[0] < 12) { const c = (view[0] + view[1]) / 2; view = [c - 6, c + 6]; } }
  const X = (t, w) => t / (SRC()?.d || 1) * w, Y = (m, h) => 6 + (h - 18) * (1 - (m - view[0]) / (view[1] - view[0]));
  const T = (x, w) => clamp(x / w, 0, 1) * (SRC()?.d || 1), M = (y, h) => view[0] + (1 - (y - 6) / (h - 18)) * (view[1] - view[0]);
  // Trace: waveform in the background, note lines, marker spans, the values PSOW will use (dashed), the written file
  // (line) and the timepoints (dots).
  function paint() {
    const canvas = $(ID('ptCanvas')); if (!canvas || panel?.hidden) return;
    const b = surface(canvas); if (!b) return;
    const {ctx: c, w, h} = b; c.fillStyle = '#16292b'; c.fillRect(0, 0, w, h);
    const src = SRC();
    if (src) { c.fillStyle = '#25403f'; for (let x = 0; x < w; x++) { const i = Math.floor(x / w * src.low.length), a = Math.max(-src.low[i], src.high[i]); c.fillRect(x, h - 12 - a * (h - 18), 1, a * (h - 18)); } }
    c.font = '11px system-ui'; c.textBaseline = 'middle';
    for (let m = Math.ceil(view[0]); m <= view[1]; m++) {
      const y = Y(m, h), cc = m % 12 === 0; line(c, 0, y, w, y, cc ? '#4b6664' : '#22393a');
      if (cc || (view[1] - view[0] <= 26 && m % 2 === 0)) { c.fillStyle = '#9fb7b4'; c.fillText(noteName(m), 3, y); }
    }
    c.textBaseline = 'alphabetic';
    if (!pts) { c.fillStyle = '#9fb7b4'; c.fillText(status, 40, h / 2); return; }
    for (let i = 0; i < pts.length; i++) if (pts[i][1] <= 0) {   // marker spans: to the next timepoint
      const x0 = X(pts[i][0], w), x1 = X((pts[i + 1] || [src?.d || 1])[0], w);
      c.fillStyle = pts[i][1] === -1 ? '#ff8f6b40' : '#ffffff14'; c.fillRect(x0, 0, Math.max(2, x1 - x0), h - 12);
    }
    // PSOW's grain-window reading: the nearest timepoint, held to the midpoint between timepoints (dashed)
    const rows = written();
    c.save(); c.setLineDash([3, 3]); c.strokeStyle = '#ffd59a99'; c.lineWidth = 1; c.beginPath();
    rows.forEach((r, i) => { if (r[1] <= 0) return; const a = i ? (rows[i - 1][0] + r[0]) / 2 : r[0], z = i < rows.length - 1 ? (r[0] + rows[i + 1][0]) / 2 : r[0], y = Y(midiOf(r[1]), h); c.moveTo(X(a, w), y); c.lineTo(X(z, w), y); });
    c.stroke(); c.restore();
    c.strokeStyle = '#7fd0ff'; c.lineWidth = 2; c.beginPath(); let pen = false;
    for (const [t, v] of rows) { if (v <= 0) { pen = false; continue; } const x = X(t, w), y = Y(midiOf(v), h); if (pen) c.lineTo(x, y); else c.moveTo(x, y); pen = true; }
    c.stroke();
    pts.forEach(([t, v], i) => {
      if (v <= 0) { c.fillStyle = v === -1 ? '#ff8f6b' : '#9fb7b4'; c.fillRect(X(t, w) - 1, h - 12, 3, 8); return; }
      c.beginPath(); c.arc(X(t, w), Y(midiOf(v), h), i === sel ? 5 : 3, 0, 7); c.fillStyle = i === sel ? '#ffdf77' : '#16292b'; c.fill();
      c.strokeStyle = i === sel ? '#ffdf77' : '#7fd0ff'; c.lineWidth = 1.5; c.stroke();
    });
    c.fillStyle = '#9fb7b4'; c.fillText('blue: file as written (' + shape + ') · dashed: value PSOW uses for each grain window · grey band: no signal (−2)', 40, h - 2);
  }
  function readout(i) {
    const r = $(ID('ptRead')); if (!r) return;
    if (i < 0 || !pts?.[i]) { r.textContent = ''; return; }
    const [t, v] = pts[i];
    r.textContent = 'Timepoint ' + (i + 1) + ' of ' + pts.length + ' · ' + fmt(t, 4) + ' s · ' + (v > 0 ? fmt(v, 2) + ' Hz · ' + noteName(midiOf(v)) + ' · period ' + fmt(1000 / v, 3) + ' ms' : v === -2 ? 'no signal (−2)' : v === -1 ? 'no pitch (−1)' : fmt(v, 4));
  }
  function showStatus() { if ($(ID('ptStatus'))) $(ID('ptStatus')).textContent = status_(); }
  function status_() {
    if (!pts) return status;
    const n = pts.length, by = {cdp: 'found by CDP (' + chain() + ')', edited: 'edited here', file: 'loaded from a file', preset: 'from the preset'}[origin] || '';
    return n + ' timepoints, ' + by + '.';
  }
  // ---- editing
  // Nearest timepoint within 8 pixels.
  function hit(px, py, w, h) {
    let best = -1, bd = 64;
    (pts || []).forEach(([t, v], i) => { if (v <= 0) return; const dx = X(t, w) - px, dy = Y(midiOf(v), h) - py, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const snap = m => { const s = Number($(ID('ptSnap'))?.value || 0); return s ? Math.round(m / s) * s : m; };
  const pitchFromY = (py, h) => hzOf(clamp(snap(M(py, h)), midiOf(10), midiOf(nyq())));
  // Pointer and keys: select, drag, add, remove, draw, move by the snap step.
  function bind() {
    const canvas = $(ID('ptCanvas'));
    const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
    canvas.addEventListener('pointerdown', e => {
      if (!pts || e.button !== 0) return;
      const [px, py, w, h] = at(e), i = hit(px, py, w, h);
      if (opts.readOnly) { sel = i; readout(i); paint(); return; }
      if ($(ID('ptTool')).value === 'draw') { remember(); drag = {draw: true, last: T(px, w)}; paintAt(px, py, w, h); canvas.setPointerCapture(e.pointerId); return; }
      if (e.altKey && i >= 0) { remember(); pts.splice(i, 1); sel = -1; readout(-1); changed(); return; }
      if (e.shiftKey && i < 0) {
        remember(); const t = T(px, w); let k = pts.findIndex(p => p[0] > t); if (k < 0) k = pts.length;
        if (pts.some(p => Math.abs(p[0] - t) < 1e-4)) return;
        pts.splice(k, 0, [Number(t.toFixed(6)), pitchFromY(py, h)]); sel = k; readout(k); changed(); drag = {i: k}; canvas.setPointerCapture(e.pointerId); return;
      }
      sel = i; readout(i); paint(); if (i < 0) return;
      remember(); drag = {i}; canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      const [px, py, w, h] = at(e);
      if (!drag) { if (pts) { const m = M(py, h); $(ID('ptHover')).textContent = fmt(T(px, w), 3) + ' s · ' + noteName(snap(m)) + ' · ' + fmt(hzOf(snap(m)), 2) + ' Hz'; } return; }
      if (drag.draw) { paintAt(px, py, w, h); return; }
      const i = drag.i, lo = i ? pts[i - 1][0] + 1e-4 : 0, hi = i < pts.length - 1 ? pts[i + 1][0] - 1e-4 : SRC().d + .05;
      pts[i] = [Number(clamp(T(px, w), lo, hi).toFixed(6)), pitchFromY(py, h)]; readout(i); changed();
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    canvas.addEventListener('keydown', e => {
      if (sel < 0 || !pts?.[sel] || opts.readOnly) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { remember(); pts.splice(sel, 1); sel = -1; readout(-1); changed(); e.preventDefault(); }
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && pts[sel][1] > 0) {
        remember(); const s = Number($(ID('ptSnap')).value) || 1; pts[sel][1] = hzOf(snap(midiOf(pts[sel][1]) + (e.key === 'ArrowUp' ? s : -s))); readout(sel); changed(); e.preventDefault();
      }
    });
  }
  function paintAt(px, py, w, h) {   // Draw tool: replace the timepoints between the last and this pointer time, one every 10 ms
    const t = clamp(T(px, w), 0, SRC().d), a = Math.min(drag.last, t), z = Math.max(drag.last, t), v = pitchFromY(py, h);
    pts = pts.filter(p => p[0] < a - 1e-6 || p[0] > z + 1e-6);
    const add = []; for (let x = a; x <= z + 1e-9; x += .01) add.push([Number(x.toFixed(6)), v]);
    if (!add.length || Math.abs(add[add.length - 1][0] - t) > 1e-6) add.push([Number(t.toFixed(6)), v]);
    pts = [...pts, ...add].sort((p, q) => p[0] - q[0]).filter((p, i, l) => !i || p[0] - l[i - 1][0] > 1e-6);
    drag.last = t; sel = -1; changed();
  }
  // Shifts the whole trace by an octave.
  function octave(k) { if (!pts) return; remember(); pts = pts.map(([t, v]) => [t, v > 0 ? clamp(v * k, 10, nyq()) : v]); fit(); changed(); }
  // Turns the selected timepoint into a no-signal marker, or back into the pitch of its nearest neighbour.
  function setMarker() {
    if (sel < 0 || !pts?.[sel]) { status = 'Select a timepoint first.'; showStatus(); return; }
    remember(); const v = pts[sel][1];
    if (v > 0) pts[sel][1] = -2;
    else { const n = voiced(); const near = n.reduce((a, p) => !a || Math.abs(p[0] - pts[sel][0]) < Math.abs(a[0] - pts[sel][0]) ? p : a, null); pts[sel][1] = near ? near[1] : 220; }
    readout(sel); changed();
  }
  // ---- panel
  // Panel: tools, canvas, readouts and the detection settings.
  function mountSource(holder) {
    const num = d => el('label', {}, d.desc + ' (-' + d.id + ', ' + fmt(d.lo, 4) + '–' + (d.id === 'l' || d.id === 'h' ? 'nyquist ÷ 8' : d.id === 'g' ? 'analysis windows' : fmt(d.hi(), 4)) + (d.unit ? ' ' + d.unit : '') + ', default ' + (d.id === 'h' ? 'nyquist ÷ 8' : fmt(d.init(), 4)) + ') ',
      el('input', {type: 'number', id: ID('pt-') + d.id, step: d.integer ? '1' : 'any', placeholder: 'default', oninput: e => { detect[d.id] = e.target.value === '' ? null : Number(e.target.value); showDetect(); }}));
    panel = el('div', {id: ID('pitchTrace'), class: 'grain-ranges'},
      el('h3', {text: NAME + ' (' + (opts.native || 'pitch-brkpnt-data') + ', time and Hz)'}),
      el('output', {id: ID('ptStatus'), class: 'subtle', 'aria-live': 'polite', text: status}),
      el('p', {class: 'subtle', text: opts.help || 'PSOW cuts the source into grains one pitch period long, so this trace decides where every grain starts and ends. Drag a timepoint to move it; Shift-click adds one; Alt/Option-click or Delete removes one; ↑ ↓ move the selected timepoint by the snap step. A deliberately wrong trace is a musical control too: an octave low gives grains two periods long.'}),
      el('div', {class: 'controls'}, ...(opts.readOnly ? [] : [
        el('label', {}, 'Tool ', el('select', {id: ID('ptTool')}, new Option('Edit timepoints', 'edit'), new Option('Draw', 'draw'))),
        el('label', {}, 'Snap ', el('select', {id: ID('ptSnap')}, new Option('Off', '0'), new Option('Semitone', '1'), new Option('Quarter-tone', '0.5'))),
        el('label', {}, 'Shape ', el('select', {id: ID('ptShape'), onchange: e => { shape = e.target.value; changed(origin === 'cdp' ? 'edited' : origin); }}, new Option('Linear', 'linear'), new Option('Step', 'step'), new Option('Curved', 'curved'))),
        el('button', {type: 'button', text: 'Octave down', onclick: () => octave(.5)}), el('button', {type: 'button', text: 'Octave up', onclick: () => octave(2)}),
        el('button', {type: 'button', text: 'No signal ↔ pitched', title: 'Turn the selected timepoint into a no-signal marker (−2), or back into a pitch', onclick: setMarker}),
        el('button', {type: 'button', text: 'Undo', onclick: () => { if (!history.length) return; pts = JSON.parse(history.pop()); sel = -1; readout(-1); changed(); }})]),
        el('button', {type: 'button', text: 'Fit view', onclick: () => { fit(); paint(); }}),
        el('button', {type: 'button', id: ID('ptDetect'), text: 'Re-detect (CDP)', onclick: run})),
      el('canvas', {id: ID('ptCanvas'), class: 'canvas', tabindex: '0', style: 'width:100%;height:200px;display:block;touch-action:none', 'aria-label': 'Pitch trace editor'}),
      el('div', {class: 'axis'}, el('span', {id: ID('ptRead')}), el('span', {id: ID('ptHover')})),
      el('details', {}, el('summary', {text: 'Pitch detection settings (repitch getpitch 1, ptobrk withzeros)'}),
        el('p', {class: 'subtle', text: 'Empty fields leave the flag out, so CDP uses its default. The -z flag (keep unpitched windows as −1) is not offered: the PSOW manual says to leave it out. Analysis: pvoc anal mode 1 with its default settings.'}),
        el('div', {class: 'controls'}, ...DETECT.map(num), el('label', {}, el('input', {type: 'checkbox', id: ID('pt-a'), onchange: e => { detect.a = e.target.checked; showDetect(); }}), ' Alternative pitch-finding algorithm (-a)'),
          opts.minDur ? '' : el('label', {}, 'ptobrk min-pitch-dur (1–1000 ms, manual recommends 20) ', el('input', {type: 'number', id: ID('pt-min'), step: '1', value: '20', oninput: e => { detect.minDur = Number(e.target.value); showDetect(); }}))),
        el('output', {id: ID('ptChain'), class: 'subtle mono'})));
    holder.append(panel); bind(); new ResizeObserver(paint).observe($(ID('ptCanvas'))); showDetect();
  }
  // Shows the command chain, or what is wrong with a setting.
  function showDetect() { const p = detectProblem(); if ($(ID('ptChain'))) $(ID('ptChain')).textContent = p || chain(); if ($(ID('ptDetect'))) $(ID('ptDetect')).disabled = !!p; }
  // Checks that CDP makes on this file, among them the length limit of 0.05 s.
  function problem() {
    if (!SRC()) return '';
    if (SRC().channels !== 1) return 'PSOW needs a mono source.';
    if (opts.readOnly) return '';
    if (!pts) return worker ? 'Waiting for the pitch trace from CDP…' : status;
    if (!voiced().length) return 'The pitch trace needs at least one pitch above 0 Hz (CDP: “It must contain SOME significant frequency information”).';
    if (pts.some((p, i) => i && p[0] <= pts[i - 1][0])) return NAME + ': each time must be later than the one before.';
    if (pts.some(p => p[1] > nyq() || (p[1] <= 0 && p[1] !== -1 && p[1] !== -2) || p[0] < 0)) return NAME + ': values are Hz up to the Nyquist frequency (' + fmt(nyq(), 1) + ' Hz), or the markers −2 (no signal) and −1 (no pitch).';
    const end = pts[pts.length - 1][0];
    if (Math.abs(end - SRC().d) > .05) return NAME + ': the last timepoint (' + fmt(end, 4) + ' s) must lie within 0.05 s of the end of the source (' + fmt(SRC().d, 4) + ' s), or CDP stops with “PITCH DATA FILE DOES NOT CORRESPOND IN LENGTH”.';
    return '';
  }
  function argument(tables) { tables[file] = text(); return file; }
  function loadText(name, t) { if (name !== file) return undefined; const p = parse(t); if (pts) remember(); pts = p; fit(); changed('file'); return p.length + ' timepoints'; }
  // With another source than the page's own, the trace follows changes of that source.
  let followed;
  function follow() { if (!opts.source) return; const s = SRC(), k = s?.bytes || null; if (k === followed) return; followed = k; if (s && origin === 'preset' && pts && Math.abs(pts[pts.length - 1][0] - s.d) <= .05) { status = ''; } else if (s) { pts = null; history = []; sel = -1; origin = 'none'; version++; run(); } else { pts = null; status = 'Load ' + (opts.what || 'the second sound') + '.'; } paint(); showStatus(); }
  // A trace from a preset is kept if it fits the new source; otherwise it is detected again.
  function sourceLoaded() {
    if (opts.source) { follow(); return; }
    if (origin === 'preset' && pts && SRC() && Math.abs(pts[pts.length - 1][0] - SRC().d) <= .05) { status = ''; showStatus(); paint(); return; }
    pts = null; history = []; sel = -1; origin = 'none'; version++; paint(); run();
  }
  function save() { return {[KEY]: {points: pts, shape, origin, detect: {...detect}}}; }
  function restore(p) {
    const s = p[KEY]; if (!s) return;
    if (Array.isArray(s.points)) { worker?.terminate(); worker = null; pts = s.points.map(r => [Number(r[0]), Number(r[1])]); origin = 'preset'; fit(); }
    if (['linear', 'step', 'curved'].includes(s.shape)) { shape = s.shape; if ($(ID('ptShape'))) $(ID('ptShape')).value = shape; }
    if (s.detect) { Object.assign(detect, s.detect); for (const d of DETECT) if ($(ID('pt-') + d.id)) $(ID('pt-') + d.id).value = detect[d.id] ?? ''; if ($(ID('pt-a'))) $(ID('pt-a')).checked = !!detect.a; if ($(ID('pt-min'))) $(ID('pt-min')).value = detect.minDur; showDetect(); }
    version++; paint(); showStatus();
  }
  return {mountSource, render: () => { follow(); paint(); }, update: follow, problem, argument, loadText, sourceLoaded, save, restore, text, valueAt,
    get points() { return pts; }, get version() { return version; }, get ready() { return !!pts && !problem(); }, get busy() { return !!worker; },
    detection: () => ({flags: flags(), minDur: MIN(), chain: chain()})};
};

// ---------------------------------------------------------------- MODULE: FOF map (PSOW)
// The grains (FOFs) of the source as the PSOW programs cut them, with the current pitch trace. The positions come from CDP:
//   Fast (default): one run of psowcuts.wasm, a measurement build of psow.c that prints its cut list (about 0.1–0.3 s).
//   psow locate: the unchanged psow.wasm, `psow locate` once per grain (one run per grain, so far slower). When both have run
//   on the same trace the status says whether they agree.
// Grain starts are drawn on the Source display and, zoomed, in the map; chunks of segcnt grains are shaded and numbered, with
// a label under each chunk saying what the process does to it. A click selects a chunk for the grain lens (one chunk
// enlarged, with its period and pitch). Options:
//   trace: id of the Pitch trace module (default 'pitchTrace'); segcnt: id of the segcnt field (default 'segcnt');
//   chunks(cuts, ctx): the chunks the process reads, as [{a, b, label, kept}] in samples (default: PSOW STRETCH's grouping);
//   predict(chunks, ctx): {segments: [{t0, t1, chunk}], caption} on the output clock, drawn as the Predicted output strip.
CDP.modules.fofMap = function (ctx, opts = {}) {
  // opts.source(ctx), opts.prefix: the grains of another source (PSOW INTERLEAVE, REPLACE: infile2), with opts.trace naming its
  // Pitch trace; nothing is drawn on the Source display then.
  const SRC = () => opts.source ? opts.source(ctx) : ctx.source, ID = s => (opts.prefix || '') + s;
  let lastSrc = null;
  const traceId = opts.trace || 'pitchTrace', segId = opts.segcnt || 'segcnt';
  // cuts are the grain starts in samples; cutsFor is the trace they belong to; other is the last result of the other
  // search method.
  let cuts = null, cutsFor = null, other = null, status = 'The grains appear once the pitch trace is ready.', worker = null, lastKey = '', timer = 0;
  let win = null, selChunk = 0, panning = null, panel = null;
  const trace = () => ctx.module(traceId);
  const rate = () => SRC()?.rate || 44100;
  const segcnt = () => Math.max(1, Math.round(ctx.state[segId] || 1));
  // PSOW STRETCH, DUPL, STRTRANS: chunk n runs from the end of the previous chunk (0 for the first) to cut j−1, 2j−1 …
  const stretchChunks = (c, j) => { const out = []; let here = 0; for (let n = j - 1; n < c.length; n += j) { out.push({a: here, b: c[n]}); here = c[n]; } return out; };
  function chunks() {
    if (!cuts?.length) return [];
    const list = opts.chunks ? opts.chunks(cuts, ctx) : stretchChunks(cuts, segcnt());
    return list.map((ch, i) => ({...ch, i}));
  }
  // ---- detection
  const finder = () => $(ID('fofFinder'))?.value || 'fast';
  // Starts a search when the trace, the source or the method has changed.
  function detect() {
    const tr = trace(); if (!SRC() || !tr?.points || tr.problem?.()) { cuts = null; status = tr?.points ? 'Fix the pitch trace first.' : 'The grains appear once the pitch trace is ready.'; showStatus(); paintAll(); return; }
    if (SRC().bytes !== lastSrc) { const keep = lastSrc === null; lastSrc = SRC().bytes; if (!keep) { cuts = null; cutsFor = null; other = null; win = null; selChunk = 0; autoSel = null; } }
    const key = finder() + '|' + tr.version + '|' + SRC().name + SRC().d;
    if (key === lastKey) return; lastKey = key;
    clearTimeout(timer); timer = setTimeout(() => run(tr.text(), finder()), 300);
  }
  // Runs the search and, when both methods have been used on the same trace, compares their results.
  function run(text, how) {
    worker?.terminate(); const t0 = performance.now();
    status = how === 'fast' ? 'CDP is finding the grains (measurement build, one run)…' : 'CDP psow locate is finding the grains one by one…'; showStatus();
    const msg = {wav: SRC().bytes, trace: new TextEncoder().encode(text), rate: rate()};
    const w = worker = psowWorker(how === 'fast' ? 'psowcuts' : 'psowlocate', msg, [how === 'fast' ? 'psowcuts' : 'psow'], data => {
      if (worker !== w) return; worker = null;
      if (data.error) { cuts = []; status = 'CDP could not find grains with this pitch trace · ' + data.error.split('\n').filter(Boolean).pop(); showStatus(); paintAll(); ctx.update(); return; }
      const list = new TextDecoder().decode(data.out).trim().split(/\s+/).filter(Boolean).map(Number);
      const secs = fmt((performance.now() - t0) / 1000, 2);
      if (other && other.text === text && other.how !== how) {
        const same = other.cuts.length === list.length && other.cuts.every((v, i) => v === list[i]);
        const diff = same ? 0 : list.filter((v, i) => v !== other.cuts[i]).length + Math.abs(other.cuts.length - list.length);
        status = list.length + ' grain starts · ' + (how === 'fast' ? 'measurement build' : 'psow locate') + ', ' + secs + ' s · ' + (same ? 'identical to the ' + (how === 'fast' ? 'psow locate' : 'measurement build') + ' result' : 'differs from the ' + (how === 'fast' ? 'psow locate' : 'measurement build') + ' result at ' + diff + ' positions');
      } else status = list.length + ' grain starts found by CDP · ' + (how === 'fast' ? 'measurement build (psowcuts), one run' : 'psow locate, ' + list.length + ' runs') + ', ' + secs + ' s';
      cuts = list; cutsFor = text; other = {text, how, cuts: list};
      if (!win) home();
      showStatus(); paintAll(); ctx.redrawSource(); ctx.update();
    }, n => { status = 'CDP psow locate: ' + n + ' grain starts so far…'; showStatus(); });
  }
  function showStatus() { if ($(ID('fofStatus'))) $(ID('fofStatus')).textContent = status; }
  // ---- view window (seconds)
  function home() {   // a window of about 0.12 s a third of the way in, with its first chunk selected
    const d = SRC()?.d || 1, a = cuts?.length ? cuts[Math.floor(cuts.length / 3)] / rate() : 0, span = Math.min(d, .12);
    win = [clamp(a, 0, d - span), clamp(a, 0, d - span) + span];
    const first = chunks().find(ch => ch.a / rate() >= win[0]); selChunk = first ? first.i : 0;
  }
  function zoom(k) { if (!win || !SRC()) return; const d = SRC().d, c = (win[0] + win[1]) / 2, span = clamp((win[1] - win[0]) * k, .005, d); win = [clamp(c - span / 2, 0, d - span), 0]; win[1] = win[0] + span; paintAll(); ctx.redrawSource(); }
  // Grain starts and the frame of the zoomed window on the source display.
  // ---- drawing
  function drawSource(box) {
    if (opts.source || !cuts || !SRC()) return;
    const {ctx: c, w, h} = box, d = SRC().d;
    c.strokeStyle = '#7fd0ff66'; c.lineWidth = 1; c.beginPath();
    for (const s of cuts) { const x = Math.round(s / rate() / d * w) + .5; c.moveTo(x, 0); c.lineTo(x, 6); }
    c.stroke();
    if (win) { c.strokeStyle = '#ffb178'; c.lineWidth = 1.5; c.strokeRect(win[0] / d * w, 1, Math.max(2, (win[1] - win[0]) / d * w), h - 2); }
  }
  function wave(c, a, b, x0, x1, h, ink) {   // samples a..b (s) drawn between x0 and x1
    const s = SRC().samples, r = rate(); c.strokeStyle = ink; c.lineWidth = 1; c.beginPath();
    for (let x = Math.floor(x0); x < x1; x++) {
      const i0 = Math.floor((a + (x - x0) / (x1 - x0) * (b - a)) * r), i1 = Math.max(i0 + 1, Math.floor((a + (x + 1 - x0) / (x1 - x0) * (b - a)) * r));
      let lo = 1, hi = -1; for (let i = Math.max(0, i0); i < Math.min(s.length, i1); i++) { lo = Math.min(lo, s[i]); hi = Math.max(hi, s[i]); }
      if (hi < lo) continue; c.moveTo(x + .5, h * (.5 - .46 * hi)); c.lineTo(x + .5, h * (.5 - .46 * lo) + .6);
    }
    c.stroke();
  }
  // Zoomed map: chunks, waveform, grain starts and labels.
  function paintMap() {
    const canvas = $(ID('fofCanvas')); if (!canvas || panel?.hidden) return;
    const b = surface(canvas); if (!b) return; const {ctx: c, w, h} = b;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    if (!SRC() || !cuts || !win) { c.fillStyle = '#9fb7b4'; c.font = '12px system-ui'; c.fillText(status, 8, h / 2); return; }
    const r = rate(), X = t => (t - win[0]) / (win[1] - win[0]) * w, list = chunks();
    c.font = '11px system-ui';
    for (const ch of list) {
      const x0 = X(ch.a / r), x1 = X(ch.b / r); if (x1 < 0 || x0 > w) continue;
      c.fillStyle = ch.i === selChunk ? '#ad4b2e88' : ch.kept === false ? '#00000055' : ch.i % 2 ? '#7fd0ff14' : '#7fd0ff2a'; c.fillRect(x0, 0, x1 - x0, h);
    }
    wave(c, win[0], win[1], 0, w, h, '#c1d4b5');
    c.strokeStyle = '#e8f2efcc'; c.beginPath();
    for (const s of cuts) { const x = Math.round(X(s / r)) + .5; if (x < 0 || x > w) continue; c.moveTo(x, 0); c.lineTo(x, 9); c.moveTo(x, h - 9); c.lineTo(x, h); }
    c.stroke();
    for (const ch of list) {
      const x0 = X(ch.a / r), x1 = X(ch.b / r); if (x1 < 0 || x0 > w || x1 - x0 < 14) continue;
      c.fillStyle = '#d8f0ff'; c.fillText(String(ch.i + 1), x0 + 3, 21);
      if (ch.label && c.measureText(ch.label).width + 6 < x1 - x0) { c.fillStyle = ch.kept === false ? '#9fb7b4' : '#ffd59a'; c.fillText(ch.label, x0 + 3, h - 12); }
    }
    $(ID('fofWin')).textContent = fmt(win[0], 4) + '–' + fmt(win[1], 4) + ' s · ' + list.length + ' chunks of ' + segcnt() + (segcnt() > 1 ? ' grains' : ' grain');
  }
  // Grain lens: the selected chunk with a small margin, its length and its pitch.
  function paintLens() {
    const canvas = $(ID('fofLens')); if (!canvas || panel?.hidden) return;
    const b = surface(canvas); if (!b) return; const {ctx: c, w, h} = b;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    const ch = chunks()[selChunk]; if (!ch || !SRC()) { $(ID('fofLensInfo')).textContent = ''; return; }
    const r = rate(), pad = Math.max(8, (ch.b - ch.a) * .08), a = (ch.a - pad) / r, z = (ch.b + pad) / r, X = t => (t - a) / (z - a) * w;
    c.fillStyle = '#ad4b2e33'; c.fillRect(X(ch.a / r), 0, X(ch.b / r) - X(ch.a / r), h);
    wave(c, a, z, 0, w, h, '#e8f2ef');
    c.strokeStyle = '#7fd0ffaa'; c.beginPath(); for (const s of cuts) if (s > ch.a && s < ch.b) { const x = Math.round(X(s / r)) + .5; c.moveTo(x, 0); c.lineTo(x, h); } c.stroke();
    line(c, X(ch.a / r), 0, X(ch.a / r), h, '#ffb178', 2); line(c, X(ch.b / r), 0, X(ch.b / r), h, '#ffb178', 2);
    const n = cuts.filter(s => s >= ch.a && s < ch.b).length || 1, per = (ch.b - ch.a) / n / r, tv = trace()?.valueAt(ch.a / r);
    $(ID('fofLensInfo')).textContent = 'Chunk ' + (ch.i + 1) + ' of ' + chunks().length + ' · ' + fmt(ch.a / r, 6) + '–' + fmt(ch.b / r, 6) + ' s · ' + (ch.b - ch.a) + ' samples · ' + n + (n > 1 ? ' grains' : ' grain') +
      ' · mean grain ' + fmt(per * 1000, 3) + ' ms (' + fmt(1 / per, 1) + ' Hz)' + (tv ? ' · trace ' + fmt(tv, 1) + ' Hz' : '') + (ch.label ? ' · ' + ch.label : '');
  }
  // Predicted output: where each chunk goes on the output clock.
  function paintOut() {
    const canvas = $(ID('fofOut')); if (!canvas || !opts.predict) return;
    const b = surface(canvas); if (!b) return; const {ctx: c, w, h} = b;
    c.fillStyle = '#16292b'; c.fillRect(0, 0, w, h);
    const list = chunks(); if (!list.length) { $(ID('fofOutInfo')).textContent = ''; return; }
    const p = opts.predict(list, ctx), end = Math.max(1e-6, ...p.segments.map(s => s.t1)), X = t => t / end * w;
    for (const s of p.segments) { c.fillStyle = s.chunk === selChunk ? '#ffb178' : s.chunk % 2 ? '#6f9c86' : '#8fbca6'; c.fillRect(X(s.t0), 8, Math.max(1, X(s.t1) - X(s.t0)), h - 16); }
    $(ID('fofOutInfo')).textContent = p.caption || '';
  }
  // opts.select(list, ctx) → index of the chunk the process acts on (GRAB, SUSTAIN, LOCATE …): selected and scrolled into view
  // whenever it changes.
  let autoSel = null;
  // Moves the selection and the window to the chunk that the process will act on.
  function follow() {
    if (!opts.select || !cuts?.length || !SRC()) return;
    const list = chunks(), i = opts.select(list, ctx); if (i == null || i < 0 || i >= list.length) return;
    const key = i + ':' + list[i].a + ':' + list[i].b; if (key === autoSel) return; autoSel = key; selChunk = i;
    const r = rate(), ch = list[i], d = SRC().d, span = Math.min(d, Math.max(win ? win[1] - win[0] : .12, (ch.b - ch.a) / r * 1.6));
    if (!win || ch.a / r < win[0] || ch.b / r > win[1] || win[1] - win[0] < span) { const a = clamp((ch.a + ch.b) / 2 / r - span / 2, 0, d - span); win = [a, a + span]; ctx.redrawSource(); }
  }
  function paintAll() { follow(); if (selChunk >= chunks().length) selChunk = 0; paintMap(); paintLens(); paintOut(); }
  // ---- interaction on the map
  // Pointer: a click selects a chunk, a drag scrolls, the wheel with Ctrl or Cmd zooms.
  function bind() {
    const canvas = $(ID('fofCanvas'));
    canvas.addEventListener('pointerdown', e => {
      if (!win || !cuts) return;
      const r = canvas.getBoundingClientRect(), t = win[0] + (e.clientX - r.left) / r.width * (win[1] - win[0]), s = t * rate();
      const ch = chunks().find(x => s >= x.a && s < x.b);
      panning = {x: e.clientX, win: win.slice(), moved: false, ch}; canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!panning) return; const r = canvas.getBoundingClientRect(), dx = e.clientX - panning.x; if (Math.abs(dx) > 3) panning.moved = true;
      if (!panning.moved) return;
      const d = SRC().d, span = panning.win[1] - panning.win[0], a = clamp(panning.win[0] - dx / r.width * span, 0, d - span); win = [a, a + span]; paintMap(); ctx.redrawSource();
    });
    canvas.addEventListener('lostpointercapture', () => { if (panning && !panning.moved && panning.ch) { selChunk = panning.ch.i; paintAll(); } panning = null; });
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.25 : .8); }, {passive: false});
  }
  // Panel with the three views and their buttons.
  function mountSource(holder) {
    panel = el('div', {id: ID('fofMap'), class: 'grain-ranges'},
      el('h3', {text: opts.title || 'FOF map'}), el('output', {id: ID('fofStatus'), class: 'subtle', 'aria-live': 'polite', text: status}),
      el('p', {class: 'subtle', text: opts.help || 'Grain starts found by CDP with the pitch trace above. Chunks of segcnt grains are shaded and numbered; the label under each chunk says what the process does to it. Click a chunk to see it in the grain lens; drag to scroll; Ctrl/⌘ + wheel zooms. The orange frame on the Source display marks this window.'}),
      el('div', {class: 'controls'},
        el('label', {}, 'Grain finder ', el('select', {id: ID('fofFinder'), onchange: () => { lastKey = ''; detect(); }},
          new Option('Fast: one CDP run (measurement build of psow)', 'fast'), new Option('Check: psow locate, one run per grain (slow)', 'locate'))),
        el('button', {type: 'button', text: 'Zoom in', onclick: () => zoom(.5)}), el('button', {type: 'button', text: 'Zoom out', onclick: () => zoom(2)}),
        el('button', {type: 'button', text: 'Whole source', onclick: () => { if (SRC()) { win = [0, SRC().d]; paintAll(); ctx.redrawSource(); } }}),
        el('button', {type: 'button', text: '◀ Chunk', onclick: () => step(-1)}), el('button', {type: 'button', text: 'Chunk ▶', onclick: () => step(1)}),
        el('span', {id: ID('fofWin'), class: 'subtle'})),
      el('canvas', {id: ID('fofCanvas'), class: 'canvas wave', style: 'height:140px;touch-action:none', 'aria-label': 'FOF map: grains of the source, click a chunk to inspect it'}),
      el('h3', {text: 'Grain lens'}), el('canvas', {id: ID('fofLens'), class: 'canvas wave', style: 'height:110px', 'aria-label': 'The selected chunk, enlarged'}),
      el('div', {id: ID('fofLensInfo'), class: 'subtle mono'}),
      opts.predict ? el('h3', {text: 'Predicted output'}) : null,
      opts.predict ? el('canvas', {id: ID('fofOut'), class: 'canvas', style: 'width:100%;height:56px;display:block', 'aria-label': 'Where the chunks go in the output'}) : null,
      opts.predict ? el('div', {id: ID('fofOutInfo'), class: 'subtle'}) : null);
    holder.append(panel); bind();
    for (const id of [ID('fofCanvas'), ID('fofLens'), ID('fofOut')]) if ($(id)) new ResizeObserver(paintAll).observe($(id));
  }
  function step(k) { const n = chunks().length; if (!n) return; selChunk = clamp(selChunk + k, 0, n - 1); const ch = chunks()[selChunk], r = rate(), span = win[1] - win[0];
    if (ch.a / r < win[0] || ch.b / r > win[1]) { const a = clamp(ch.a / r - span * .2, 0, SRC().d - span); win = [a, a + span]; ctx.redrawSource(); } paintAll(); }
  // Problems that need the grain list; the render itself does not wait for the map.
  function problem() {
    const tr = trace(); if (!SRC() || !tr?.ready) return '';
    if (worker || cutsFor !== tr.text()) return '';   // the render does not need the map: CDP finds the grains itself
    if (cuts && opts.check) { const issue = opts.check(cuts, ctx); if (issue) return issue; }   // checks that need CDP's grains
    if (cuts?.length && segcnt() >= cuts.length) return 'segcnt (' + segcnt() + ') must be smaller than the number of grains CDP finds with this pitch trace (' + cuts.length + '), or CDP stops with “Insufficient Grains in source”.';
    return '';
  }
  function sourceLoaded() { cuts = null; cutsFor = null; other = null; win = null; selChunk = 0; lastKey = ''; autoSel = null; status = 'The grains appear once the pitch trace is ready.'; showStatus(); paintAll(); }
  return {mountSource, drawSource, problem, sourceLoaded, render: () => { detect(); paintAll(); }, update: () => { detect(); paintAll(); },
    get cuts() { return cuts; }, get chunks() { return chunks(); }, stretchChunks};
};

// ---------------------------------------------------------------- Source cycle picker (sub-editor of a process module)
// Shared by process pages that read a whole file as ONE waveform cycle and offer a region of a
// longer file as that cycle, cut by CDP's own `sfedit zcut 1` before the main program (BROWNIAN mode 1).
// Same behaviour as the cycle picker in defs/crystal.js (single region): overview waveform with the region, zoomed
// sub-waveform with zero-crossing ticks, snap rising / any / off, ±1 cycle, start and end fields.
// sfedit zcut (CDP8 dev/editsf/cut.c find_zero) moves each end to the nearest sample where the sign changes: the first
// sample of a new positive or negative run. Those samples are fixed points of find_zero, so a region snapped here is
// cut exactly as shown. Times are written a quarter sample after the crossing, which rounds or truncates to the same
// sample. CRYSTAL keeps its own copy for now (it also handles one region per vertex).
// Usage: const pick = CDP.cyclePicker(ctx, {prefix}); holder.innerHTML += pick.html(); pick.wire(); pick.draw();
//        pick.region → [start, end] s (settable, for presets); pick.zcut(out) → argv for sfedit; pick.problem() → text.
const CYCLE_SNAP = [['rising', 'Rising zero crossings (− to +)'], ['any', 'Any zero crossing'], ['off', 'No snap (zcut still moves the ends)']];
const cycLine = (c, a, b, col) => { c.strokeStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
const cycSign = v => v > 0 ? 1 : v < 0 ? -1 : 0;

CDP.cyclePicker = (ctx, opts = {}) => {
  const P = opts.prefix || 'cyc', q = id => document.getElementById(P + id);
  let region = opts.region || [0, .05], zoom = null, snapMode = 'rising', drag = null;
  const samplesOf = () => ctx.source?.samples || new Float32Array(1);
  const rate = () => ctx.source?.rate || 48000;
  const toTime = i => (i + .25) / rate();
  // Crossing sample indexes in [a, b): i where sample i starts a new sign run (rising: from negative to ≥ 0).
  function crossings(a, b, mode = snapMode) {
    const x = samplesOf(), out = [], lo = Math.max(1, a | 0), hi = Math.min(x.length, Math.ceil(b));
    let prev = 0; for (let k = lo - 1; k >= 0 && !prev; k--) prev = cycSign(x[k]);
    for (let i = lo; i < hi; i++) {
      const sg = cycSign(x[i]); if (!sg) continue;
      if (prev && sg !== prev && (mode !== 'rising' || sg > 0)) out.push(i);
      prev = sg;
    }
    return out;
  }
  // Nearest crossing within 50 ms, or the time itself when there is none.
  function snapTime(t, mode = snapMode) {
    if (mode === 'off' || !ctx.source) return t;
    const c = t * rate(), span = rate() * .05, list = crossings(c - span, c + span, mode);
    if (!list.length) return t;
    return toTime(list.reduce((b, i) => Math.abs(i - c) < Math.abs(b - c) ? i : b));
  }
  // Zoom window: the region and a quarter of its length on both sides.
  function fitZoom() { const [a, b] = region, d = ctx.source?.d || 1, m = Math.max((b - a) * .25, 128 / rate()); zoom = [Math.max(0, a - m), Math.min(d, b + m)]; }
  const band = (c, W, H, t0, t1) => { const X = t => (t - t0) / (t1 - t0) * W; c.fillStyle = '#aacbbe55'; c.fillRect(X(region[0]), 0, Math.max(1, X(region[1]) - X(region[0])), H); };
  // Overview with the region and the zoom frame, then the zoomed view and the readout.
  function draw() {
    if (!q('region') || !ctx.source || q('box').hidden) return;
    const s = surface(q('region')); if (!s) return; const {ctx: c, w, h} = s, d = ctx.source.d;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); CDP.util.waveform(s, ctx.source);
    band(c, w, h, 0, d);
    if (!zoom) fitZoom();
    c.strokeStyle = '#ffb178'; c.strokeRect(zoom[0] / d * w, 1, Math.max(2, (zoom[1] - zoom[0]) / d * w), h - 2);
    drawZoom();
    const [st, en] = region;
    if (document.activeElement !== q('regStart')) q('regStart').value = fmt(st, 6);
    if (document.activeElement !== q('regEnd')) q('regEnd').value = fmt(en, 6);
    const cyc = crossings(st * rate() + 1, en * rate(), 'rising').length;
    q('regRead').textContent = fmt((en - st) * 1000, 3) + ' ms · ' + Math.round((en - st) * rate()) + ' samples · ' +
      (snapMode === 'rising' ? (cyc + 1) + ' cycle' + (cyc ? 's' : '') + ' (rising to rising) · ≈ ' + fmt((cyc + 1) / (en - st), 1) + ' Hz' : cyc + ' rising crossing' + (cyc === 1 ? '' : 's') + ' inside');
  }
  // Zoomed waveform, scaled to its peak: crossing ticks, single samples when they are far enough apart, region ends.
  function drawZoom() {
    const s = surface(q('zoom')); if (!s) return; const {ctx: c, w, h} = s, x = samplesOf(), R = rate(), [t0, t1] = zoom;
    const a = Math.floor(t0 * R), b = Math.min(x.length, Math.ceil(t1 * R)), X = i => (i / R - t0) / (t1 - t0) * w;
    let peak = 1e-6; for (let i = a; i < b; i++) peak = Math.max(peak, Math.abs(x[i]));   // display gain: the window's peak fills the height
    const gain = Math.min(1 / peak, 1000), Y = v => h / 2 - v * gain * (h / 2 - 16);
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    band(c, w, h, t0, t1);
    cycLine(c, [0, h / 2], [w, h / 2], '#4f6e70');
    for (const i of crossings(a, b, 'any')) { const up = x[i] > 0; cycLine(c, [X(i), up ? h / 2 - 14 : h / 2], [X(i), up ? h / 2 : h / 2 + 14], up ? '#9fe0a8' : '#5d7573'); }
    c.strokeStyle = '#c1d4b5'; c.beginPath();
    if (b - a <= w * 2) { for (let i = a; i < b; i++) i === a ? c.moveTo(X(i), Y(x[i])) : c.lineTo(X(i), Y(x[i])); c.stroke(); if (b - a <= w / 4) { c.fillStyle = '#c1d4b5'; for (let i = a; i < b; i++) c.fillRect(X(i) - 1.5, Y(x[i]) - 1.5, 3, 3); } }
    else { for (let px = 0; px < w; px++) { const i0 = a + Math.floor(px / w * (b - a)), i1 = a + Math.floor((px + 1) / w * (b - a)); let lo = 1, hi = -1; for (let i = i0; i <= i1 && i < b; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); } c.moveTo(px, Y(hi)); c.lineTo(px, Y(lo) + .6); } c.stroke(); }
    for (const [t, lab] of [[region[0], 'start'], [region[1], 'end']]) { const px = (t - t0) / (t1 - t0) * w; cycLine(c, [px, 0], [px, h], '#ffb178'); c.fillStyle = '#ffb178'; c.font = '11px system-ui'; c.fillText(lab, Math.min(px + 3, w - 30), 12); }
    c.fillStyle = '#9db5b0'; c.font = '10px ui-monospace,monospace'; c.fillText(fmt(t0, 4) + ' s · display ×' + fmt(gain, 1), 3, h - 4); const r = fmt(t1, 4) + ' s'; c.fillText(r, w - c.measureText(r).width - 3, h - 4);
  }
  // Every change of the region passes here: snap, limits, order.
  function setRegion(st, en, snap = true) {
    const d = ctx.source?.d || 1;
    if (snap) { st = snapTime(st); en = snapTime(en); }
    st = clamp(st, 0, d); en = clamp(en, 0, d); if (en < st) [st, en] = [en, st];
    region = [Math.round(st * 1e6) / 1e6, Math.round(en * 1e6) / 1e6];
    ctx.markChanged(); ctx.update();
  }
  // Moves the end of the region by one rising crossing.
  function stepCycle(dir) {
    const [st, en] = region, R = rate(), c = en * R;
    const list = dir > 0 ? crossings(c + 1, c + R * .2, 'rising') : crossings(Math.max(st * R + 1, c - R * .2), c - .5, 'rising');
    const i = dir > 0 ? list[0] : list.at(-1); if (i === undefined) return;
    setRegion(st, toTime(i), false); if (toTime(i) > zoom[1]) fitZoom();
  }
  // Pointer on the overview draws a new region.
  function wireRegion(canvas) {
    const t = e => { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * (ctx.source?.d || 1); };
    canvas.onpointerdown = e => { if (!ctx.source) return; drag = {region: t(e)}; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => { if (drag?.region !== undefined) { setRegion(drag.region, t(e)); fitZoom(); } };
    canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
  }
  // Pointer on the zoom: drag an end, or draw a new region; the wheel zooms around the pointer.
  function wireZoom(canvas) {
    const t = e => { const r = canvas.getBoundingClientRect(); return zoom[0] + (e.clientX - r.left) / r.width * (zoom[1] - zoom[0]); };
    const px = (e, tt) => { const r = canvas.getBoundingClientRect(); return Math.abs((tt - zoom[0]) / (zoom[1] - zoom[0]) * r.width - (e.clientX - r.left)); };
    canvas.onpointerdown = e => {
      if (!ctx.source) return; const [st, en] = region; canvas.setPointerCapture(e.pointerId);
      drag = px(e, st) < 8 ? {zoomEnd: 'start'} : px(e, en) < 8 ? {zoomEnd: 'end'} : {zoomNew: snapTime(t(e))};
    };
    canvas.onpointermove = e => {
      if (!zoom) return;
      if (!drag || (!drag.zoomEnd && drag.zoomNew === undefined)) { canvas.style.cursor = px(e, region[0]) < 8 || px(e, region[1]) < 8 ? 'ew-resize' : 'crosshair'; return; }
      const [st, en] = region, now = t(e);
      if (drag.zoomEnd === 'start') setRegion(snapTime(now), en, false);
      else if (drag.zoomEnd === 'end') setRegion(st, snapTime(now), false);
      else setRegion(drag.zoomNew, snapTime(now), false);
    };
    canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
    canvas.onwheel = e => {
      e.preventDefault(); const d = ctx.source?.d || 1, at = t(e), k = e.deltaY > 0 ? 1.25 : 0.8, minW = 32 / rate();
      let w = clamp((zoom[1] - zoom[0]) * k, minW, d), a = at - (at - zoom[0]) * w / (zoom[1] - zoom[0]);
      a = clamp(a, 0, d - w); zoom = [a, a + w]; draw();
    };
  }
  // HTML of the picker, then the handlers. The caller inserts the HTML and calls wire().
  const html = () =>
    '<div id="' + P + 'box"><div class="lanehead"><strong>Region used as the cycle</strong><small>drag on the waveform</small></div><canvas id="' + P + 'region" class="canvas" style="height:70px" aria-label="Source region used as the cycle"></canvas>' +
    '<div class="lanehead"><strong>Zoom</strong><small>drag the start or end line, or drag a new region · wheel zooms · green ticks: rising zero crossings</small></div><canvas id="' + P + 'zoom" class="canvas" style="height:170px;cursor:crosshair" aria-label="Zoomed source around the cycle region"></canvas>' +
    '<div class="controls"><label>Snap to <select id="' + P + 'snap">' + CYCLE_SNAP.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select></label><button id="' + P + 'fit">Zoom to region</button><button id="' + P + 'less">− 1 cycle</button><button id="' + P + 'more">+ 1 cycle</button></div>' +
    '<div class="controls"><label>Start <input type="number" id="' + P + 'regStart" step="0.0001" min="0" style="width:8em"> s</label><label>End <input type="number" id="' + P + 'regEnd" step="0.0001" min="0" style="width:8em"> s</label><span class="mono" id="' + P + 'regRead"></span></div>' +
    '<p class="subtle">The page runs <code>sfedit zcut 1 in.wav cycle.wav start end</code> first: zcut moves both ends to the nearest zero crossing (sign change), so the loop point of the cycle does not click. With snap on, the ends shown here are exactly where zcut cuts. Rising-to-rising gives whole cycles of a periodic sound. The command panel shows both steps.</p></div>';
  function wire() {
    wireRegion(q('region')); wireZoom(q('zoom'));
    q('snap').onchange = e => { snapMode = e.target.value; draw(); };
    q('fit').onclick = () => { fitZoom(); draw(); };
    q('more').onclick = () => stepCycle(1); q('less').onclick = () => stepCycle(-1);
    q('regStart').onchange = q('regEnd').onchange = () => setRegion(Number(q('regStart').value), Number(q('regEnd').value));
  }
  return {html, wire, draw, setRegion, fitZoom, crossings,
    get region() { return region; }, set region(r) { region = r.map(Number); zoom = null; },
    zcut: out => ['zcut', '1', '/in.wav', out, cdpNumber(region[0]), cdpNumber(region[1])],
    problem: () => { const d = ctx.source?.d ?? Infinity; return region[1] - region[0] < .002 || region[1] > d + 1e-9 ? 'The cycle region must be at least 2 ms long and inside the source.' : ''; }};
};

// ---------------------------------------------------------------- MODULE: score editor (Ordered source bank + Output events)
// Event-score processes (SEQUENCE2) do not use parameter fields or curves. The editor places events
// on an output-time × MIDI-pitch plane; each event names a bank slot, a gain and an optional length limit.
// Ported from Sequence2.html. The definition gives the text, the CDP limits and the command.
CDP.score = function (def) {
  // Limits from the definition, then the page: source bank, timeline, event controls, table and score text.
  const key = def.key, title = def.title, S = def.score;
  const round = v => Number(v.toFixed(9)), secs = v => round(v) + ' s';
  const decimal = cdpNumber;
  const [spliceLo, spliceHi] = S.splice.range, [attenLo, attenHi] = S.attenuation.range;
  buildShell(def, {layout: {inputMap: true,
    source: '<div class="head"><h2>Source bank</h2><select id="sourceView" aria-label="Source display"><option value="wave">Waveform</option><option value="spectrum">Spectrogram</option></select><label class="button">Add WAVs<input multiple type="file" id="file" accept=".wav,.wave,audio/wav" aria-label="Add source WAVs"></label></div>' +
      '<div class="controls"><label>Source <select id="bankSelect" aria-label="Source to inspect"></select></label>' +
      '<label>Reference MIDI pitch (0–127) <input id="refPitch" type="number" min="0" max="127" step="any"></label>' +
      '<button id="earlier">Move up</button><button id="later">Move down</button>' +
      '<label class="button">Link / replace WAV<input id="relink" type="file" accept=".wav,.wave,audio/wav"></label><button id="dropSource">Remove source</button></div>' +
      '<p class="subtle">' + S.sourceNote + '</p>' +
      '<div class="axis"><span id="filename">Load a WAV to begin</span><span id="srcinfo"></span></div>' +
      '<div class="sourceplot"><input id="sourceSeek" type="range" aria-label="Source playback position" title="Move playback cursor · Space plays or pauses" min="0" max="1" step="any" value="0" disabled><canvas id="source" class="wave canvas" tabindex="-1" aria-label="Click to seek in the selected source waveform"></canvas><span id="playline" hidden></span></div>' +
      '<div class="axis"><span>0 s</span><span id="playread" aria-label="Source playhead"></span><span id="sourceend"></span></div><audio controls hidden id="sourceAudio"></audio><div role="alert" class="msg" id="filemsg"></div>',
    sections: ['<div class="head"><h2>Output timeline</h2><span id="extentInfo" class="subtle"></span></div>' +
      '<div class="controls timing"><label>Span <input id="span" type="number" min="0" step="any" value="4"></label><select id="unit" aria-label="Timeline units"><option value="s">Seconds</option><option value="b">Quarter-note beats</option></select><label>♩ BPM <input id="bpm" type="number" value="60" min="0" step="any"></label><label>Grid <select id="grid"></select></label><label><input id="snap" type="checkbox"> Snap time</label></div>' +
      '<div class="controls"><strong>Draw with</strong><span class="controls" role="group" aria-label="Drawing source" id="palette"></span></div>' +
      '<div class="plot"><canvas class="canvas ruler" id="ruler" aria-label="Output time ruler"></canvas><canvas class="canvas paper-plot" id="pitchLabels" aria-label="Target MIDI pitch"></canvas><canvas class="canvas paper-plot" id="events" tabindex="0" aria-label="Time and pitch editor. Click to add an event. Drag its onset to move it in time and pitch."></canvas></div>' +
      '<div class="controls"><span>Pitch view (MIDI)</span><label>Min <input id="pitchLow" type="number" min="0" max="127" step="any" value="48"></label><label>Max <input id="pitchHigh" type="number" min="0" max="127" step="any" value="72"></label><button id="setRange">Set</button><button id="scaleRange">Rescale pitches</button><label><input type="checkbox" id="pitchSnap"> Snap to semitone</label></div>' +
      '<p class="subtle">' + S.help + '</p>' +
      '<div class="controls"><label>Event <select id="eventSelect"></select></label><label>Event source <select id="eventSource"></select></label><label>Time <input id="eventTime" type="number" min="0" step="any" value="0"></label><label>Target MIDI pitch (0–127) <input id="pitch" type="number" min="0" max="127" step="any" value="60"></label><label>Gain (≥ 0) <input id="gain" type="number" min="0" step="any" value="1"></label><label>Limit to (s) <input id="limit" type="number" placeholder="Full length" title="Leave empty for the full transposed source. Enter seconds to shorten." min="0.002" step="any"></label><button id="add">Add event</button><button id="apply">Update selected</button><button id="remove">Remove</button><button id="clear">Clear all</button><button id="audition">Audition from event</button></div>' +
      '<details class="scorePanel" id="scorePanel"><summary>Event table</summary><div class="scoreWrap"><table class="score"><thead><tr><th>Event</th><th>Source</th><th>Output time (s)</th><th>MIDI pitch</th><th>Gain</th><th>Duration limit (s)</th></tr></thead><tbody id="rows"></tbody></table></div>' +
      '<details><summary>Paste or load score</summary><textarea id="scoreText" rows="4" aria-label="CDP score: reference pitches, followed by source number, seconds, target MIDI pitch, gain and duration"></textarea><div class="controls"><button id="pasteScore">Apply text</button>' + textFileControls('loadScore', 'saveScore') + '</div></details></details>' +
      '<div class="controls"><label>' + S.splice.label + ' <input id="splice" type="number" value="' + S.splice.init + '" min="' + spliceLo + '" max="' + spliceHi + '" step="any"></label><label>' + S.attenuation.label + ' <input id="atten" type="number" value="' + S.attenuation.init + '" min="' + attenLo + '" max="' + attenHi + '" step="any"></label></div>' +
      '<div class="msg" id="validation" role="alert"></div><div class="msg" id="feedback" role="status"></div>'],
    dialogs: ['<dialog id="spanDialog"><h2>Change timeline span</h2><div class="controls"><button id="keepSpan">Keep onset times</button><button id="fitSpan">Rescale onsets</button><button id="cancelSpan">Cancel</button></div></dialog>']}});
  $('cancelSpan').onclick = () => $('spanDialog').close();
  const audio = $('sourceAudio');

  // ------------------------------------------------------------ source player
  function play() { if (!source || $('manual').open) return; if (audio.paused) { $('outAudio').pause(); audio.play().catch(err => $('status').textContent = err.message); } else audio.pause(); }
  document.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && (e.target === $('sourceSeek') || !e.target.closest('input,textarea,select,button,audio,summary,a,[contenteditable]'))) { e.preventDefault(); play(); } });
  let anim = 0;
  function cursor() { if (!source) return; const t = audio.currentTime || 0; $('playline').style.left = clamp(t / source.d * 100, 0, 100) + '%'; $('sourceSeek').value = t; $('playread').textContent = secs(t); }
  function tick() { cursor(); if (!audio.paused) anim = requestAnimationFrame(tick); }
  audio.onplay = () => { $('outAudio').pause(); cancelAnimationFrame(anim); tick(); };
  audio.onpause = () => { cancelAnimationFrame(anim); cursor(); }; audio.onseeked = cursor;
  $('sourceSeek').oninput = () => { const t = Number($('sourceSeek').value); audio.currentTime = t; $('playline').style.left = clamp(t / source.d * 100, 0, 100) + '%'; $('playread').textContent = secs(t); };
  $('outAudio').onplay = () => audio.pause();

  // ------------------------------------------------------------ state
  let source, result, job, sourceURL, resultURL;
  // score is the list of events {id, src, t, pitch, gain, dur}, always sorted by time; times are in seconds also when
  // beats are shown.
  let score = [], selected = null, serial = 0, span = 4, unit = 's', bpm = 60, axis = [48, 72], atten = S.attenuation.init, splice = S.splice.init;
  let paintId = null, pendingSpan, fresh = false, queuedAudition = null, drag = null;
  const factor = () => unit === 'b' ? bpm / 60 : 1;
  const note = message => $('feedback').textContent = message;
  const positive = v => Number.isFinite(v) && v > 0;
  const inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  const validAxis = r => Array.isArray(r) && r.length === 2 && r.every(v => inRange(v, 0, 127)) && r[0] < r[1];
  // Sounding length of an event: the source length after transposition, or the limit if that is shorter.
  function durationOf(e) {
    const src = slotById(e.src);
    return src?.audio ? Math.min(e.dur ?? Infinity, src.audio.d * 2 ** ((src.ref - e.pitch) / 12)) : 0;
  }
  function nextId() { let id; do id = 'event-' + (++serial); while (score.some(e => e.id === id)); return id; }
  // First thing wrong with an event, or ''.
  function rowError({t, pitch, gain, src, dur}, slots = bank) {
    if (!Number.isFinite(t) || t < 0) return 'Use a non-negative output time.';
    if (!slots.some(s => s.id === src)) return 'Choose an event source from the bank.';
    if (!inRange(pitch, 0, 127)) return 'Target pitch must lie between MIDI 0 and 127.';
    if (dur !== null && (!Number.isFinite(dur) || dur <= .002)) return 'Event duration must exceed 0.002 seconds.';
    if (!Number.isFinite(gain) || gain < 0) return 'Event gain must be zero or greater.';
    return '';
  }
  // CDP counts samples in a signed 32-bit integer.
  function capacityError(events) {
    const missing = bankError(); if (missing) return missing;
    const first = bank[0].audio;
    for (const e of events) {
      if (e.dur * first.rate * first.channels >= 2147483647) return 'Duration limit exceeds the CDP sample range.';
      const end = (e.t + durationOf(e)) * first.rate * first.channels;
      const slot = slotById(e.src), naturalSamples = slot.audio.samples.length * first.channels * 2 ** ((slot.ref - e.pitch) / 12);
      if (naturalSamples >= 2147483583) return 'The transposed source is too long for CDP, even with a shorter event limit.';
      if (end >= 2147483647) return 'This score exceeds the CDP sample limit for the loaded WAV.';
    }
    return '';
  }
  function problem() { return capacityError(score); }
  // Error line and the state of the Render buttons.
  function validate() {
    const msg = capacityError(score); $('validation').textContent = bank.length ? msg : '';
    $('render').disabled = !!job || !score.length || !!msg;
    $('audition').disabled = $('render').disabled || !selected;
  }
  // After an edit: a running render is stopped and the result is marked as out of date.
  function changed() {
    if (job) stopJob();
    fresh = false; queuedAudition = null;
    $('status').textContent = result ? 'Settings changed · player contains the previous render.' : bankError() ? bankError() : score.length ? 'Ready to render.' : 'Place an event to render.';
  }
  // Selects an event and shows its values in the fields.
  function select(id) {
    selected = score.find(e => e.id === id) ?? null;
    $('eventSelect').value = selected?.id ?? '';
    if (selected) {
      $('eventTime').value = round(selected.t * factor()); $('pitch').value = selected.pitch; $('gain').value = selected.gain;
      $('eventSource').value = selected.src; $('limit').value = selected.dur ?? '';
    }
    $('apply').disabled = $('remove').disabled = !selected;
    $('dropSource').disabled = !activeId || score.some(e => e.src === activeId);
    for (const [k, {row}] of tableRows) row.setAttribute('aria-selected', String(k === selected?.id));
    validate(); drawTimeline();
  }
  // Source palette. Event selection and source audition do not change the drawing tool.
  function refreshPalette() {
    if (!slotById(paintId)) paintId = bank[0]?.id ?? null;
    $('palette').replaceChildren(...bank.map((s, i) => {
      const b = el('button', {text: (i + 1) + ' · ' + s.name, 'aria-pressed': String(s.id === paintId)});
      b.style.borderBottom = '3px solid ' + sourceColor(s.id);
      b.onclick = () => { paintId = s.id; showSource(s.id); refreshPalette(); };
      return b;
    }));
  }
  // Refreshes everything that depends on the score and the bank.
  function sync() {
    refreshPalette();
    slotOptions($('eventSource'), slotById($('eventSource').value)?.id ?? activeId ?? bank[0]?.id);
    $('splice').value = splice;
    $('span').value = round(span * factor()); $('unit').value = unit; $('bpm').value = bpm;
    $('pitchLow').value = axis[0]; $('pitchHigh').value = axis[1]; $('atten').value = atten;
    $('eventSelect').replaceChildren(...score.map((e, i) => new Option(String(i + 1), e.id)));
    $('clear').disabled = $('saveScore').disabled = !score.length;
    let end = 0, hidden = 0;
    for (const e of score) { end = Math.max(end, e.t + durationOf(e)); if (e.t > span || e.pitch < axis[0] || e.pitch > axis[1]) hidden++; }
    $('extentInfo').textContent = score.length + ' event' + (score.length === 1 ? '' : 's') + (score.length && !bankError() ? ' · End ≈ ' + secs(round(end * 1000) / 1000) : '') + (hidden ? ' · ' + hidden + ' outside view' : '');
    refreshRows(); select(selected?.id);
  }
  // commit() replaces the score; write() checks one event before that. All edits use these two.
  function commit(list, id) { score = list.sort((a, b) => a.t - b.t); selected = score.find(e => e.id === id) ?? null; note(''); changed(); sync(); }
  function write(t, pitch, gain, id = null, src = $('eventSource').value, dur = $('limit').value === '' ? null : $('limit').valueAsNumber) {
    const event = {t, pitch, gain, src, dur, id: id ?? nextId()}, msg = rowError(event);
    if (msg) { note(msg); return false; }
    commit(id ? score.map(e => e.id === id ? event : e) : [...score, event], event.id); return true;
  }
  function removeSelected() {
    if (!selected) return; const index = score.indexOf(selected), list = score.filter(e => e !== selected);
    commit(list, list[Math.min(index, list.length - 1)]?.id);
  }
  $('add').onclick = () => write($('eventTime').valueAsNumber / factor(), $('pitch').valueAsNumber, $('gain').valueAsNumber, null, paintId);
  $('apply').onclick = () => { if (selected) write($('eventTime').valueAsNumber / factor(), $('pitch').valueAsNumber, $('gain').valueAsNumber, selected.id); };
  $('remove').onclick = removeSelected; $('clear').onclick = () => commit([], null);
  $('eventSelect').onchange = () => select($('eventSelect').value);

  // ------------------------------------------------------------ event table. Rows are keyed by event identity, so unisons stay apart.
  const tableRows = new Map();
  // One table row; every cell writes through write().
  function makeRow(id) {
    const row = el('tr'), cells = [], button = el('button'), picker = el('select', {'aria-label': 'Event source'});
    row.append(el('td', {}, button), el('td', {}, picker));
    button.onclick = () => select(id);
    picker.onfocus = () => select(id);
    picker.onchange = () => { const e = score.find(e => e.id === id); write(e.t, e.pitch, e.gain, id, picker.value, e.dur); };
    for (const [k, label] of [['t', 'Output seconds'], ['pitch', 'Target MIDI pitch'], ['gain', 'Gain'], ['dur', 'Duration limit in seconds']]) {
      const input = el('input', {type: 'number', step: 'any', 'aria-label': label, min: 0, max: k === 'pitch' ? 127 : null, placeholder: k === 'dur' ? 'Full length' : null});
      input.onfocus = () => select(id);
      input.onchange = () => {
        const current = score.find(e => e.id === id); if (!current) return;
        const edited = {...current, [k]: k === 'dur' && input.value === '' ? null : input.valueAsNumber};
        if (!write(edited.t, edited.pitch, edited.gain, id, edited.src, edited.dur)) input.value = current[k];
      };
      row.append(el('td', {}, input)); cells.push(input);
    }
    return {row, button, cells, picker};
  }
  // Rows are reused by event id, so a field being edited keeps the focus.
  function refreshRows() {
    if (!$('scorePanel').open) return;
    const body = $('rows'), ids = new Set(score.map(e => e.id));
    for (const [id, {row}] of tableRows) if (!ids.has(id)) { row.remove(); tableRows.delete(id); }
    score.forEach((e, i) => {
      if (!tableRows.has(e.id)) tableRows.set(e.id, makeRow(e.id));
      const {row, button, cells, picker} = tableRows.get(e.id); button.textContent = i + 1; slotOptions(picker, e.src);
      [e.t, e.pitch, e.gain, e.dur].forEach((v, j) => { if (cells[j].value === '' || cells[j].valueAsNumber !== v) cells[j].value = v ?? ''; });
      if (body.children[i] !== row) body.insertBefore(row, body.children[i] ?? null);
      row.setAttribute('aria-selected', String(e.id === selected?.id));
    });
  }
  $('scorePanel').ontoggle = refreshRows;

  // ------------------------------------------------------------ score text (CDP sequence file)
  function cdpDuration(e) {
    if (e.dur !== null) return e.dur;
    const a = slotById(e.src)?.audio;
    if (!a) throw Error('Link the source WAV to export its full transposed length.');
    // Allow for sample rounding so a natural ending never triggers the cutoff splice.
    return Math.max(.002001, (Math.ceil(durationOf(e) * a.rate) + 2) / a.rate);
  }
  // Score text: a line of reference pitches, then one line per event with the source as a file number.
  function scoreText() {
    const numbers = new Map(bank.map((s, i) => [s.id, i + 1]));
    const rows = [bank.map(s => s.ref), ...score.map(e => [numbers.get(e.src), e.t, e.pitch, e.gain, cdpDuration(e)])];
    return rows.map(row => row.map(decimal).join(' ')).join('\n') + '\n';
  }
  // Reads a score text and checks it completely before anything is replaced.
  function importScore(text) {
    const lines = text.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith(';'));
    const nums = s => s.split(/\s+/).map(v => /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(v) ? Number(v) : NaN);
    if (bank.length < 2) throw Error('Load the source bank in CDP file order before importing a score.');
    const refs = nums(lines[0] ?? '');
    if (refs.length !== bank.length || !refs.every(v => inRange(v, 0, 127))) throw Error('The first score row needs one MIDI reference pitch per source, in bank order.');
    const list = lines.slice(1).map((s, i) => {
      const cells = nums(s), [num, t, pitch, gain, dur] = cells;
      if (cells.length !== 5 || !Number.isInteger(num) || !bank[num - 1]) throw Error('Score row ' + (i + 2) + ' needs a valid source number, time, pitch, gain and duration.');
      const e = {id: nextId(), src: bank[num - 1].id, t, pitch, gain, dur}, msg = rowError(e);
      if (msg) throw Error('Score row ' + (i + 2) + ' · ' + msg); return e;
    });
    if (!list.length || list.some((e, i) => i && e.t < list[i - 1].t)) throw Error('Enter at least one event and order rows by output time.');
    bank.forEach((s, i) => s.ref = refs[i]); $('refPitch').value = slotById(activeId)?.ref ?? '';
    span = Math.max(span, list.at(-1).t);
    for (const e of list) axis = [Math.min(axis[0], e.pitch), Math.max(axis[1], e.pitch)];
    commit(list, list[0].id);
  }
  function run(fn) { try { fn(); } catch (err) { note(err.message); } }
  $('pasteScore').onclick = () => run(() => importScore($('scoreText').value));
  wireTextFile('loadScore', 'saveScore', importScore, scoreText, key + '-score.txt', note);
  // MIDI file → events of the source chosen under "Draw with". Chords stay chords: every note is one event.
  $('audition').after(midiButton('loadMidi', file => {
    const src = slotById(paintId); if (!src) throw Error('add the source WAVs first');
    const events = c => c.notes.map(n => {
      const e = {id: nextId(), src: src.id, t: round(n.t), pitch: clamp(n.p + c.pitch, 0, 127), gain: c.velocity ? round(n.vel / 127) : 1, dur: c.lengths ? Math.max(.003, round(n.dur)) : null};
      return e.dur !== null && src.audio && e.dur >= durationOf({...e, dur: null}) ? {...e, dur: null} : e;
    });
    return midiImport(file, MIDI_EVENTS({pitch: {label: 'Transpose (semitones)', value: 0}, lengths: true, limits: [0, 127], number: (n, c) => n.p + c.pitch,
      help: 'Each note becomes one event of source “' + src.name + '”, chosen under “Draw with”. To give each track its own source, import the tracks one at a time and keep the present events.',
      apply: c => {
        const list = events(c), all = c.existing === 'add' ? [...score, ...list] : list;
        if (c.bpm) bpm = c.bpm; span = Math.max(c.existing === 'add' ? span : 0, Number(c.length.toFixed(3)));
        for (const e of list) axis = [Math.min(axis[0], e.pitch), Math.max(axis[1], e.pitch)];
        commit(all, list[0].id); note(list.length + ' events imported from ' + file.name + '.');
      }}));
  }, note));

  // Time unit, grid, span and pitch range. A change of span or range offers to keep or rescale the events.
  // ------------------------------------------------------------ timeline view settings
  function gridOptions(value) {
    const values = unit === 's' ? [.01, .05, .1, .25, .5, 1, 2, 5] : [.125, 1 / 6, .25, 1 / 3, .5, 2 / 3, 1, 2, 4];
    const fractions = new Map([[1 / 6, '1/6'], [1 / 3, '1/3'], [2 / 3, '2/3']]);
    $('grid').replaceChildren(...values.map(v => new Option(fractions.get(v) ?? v, String(v))));
    $('grid').value = String(values.includes(value) ? value : unit === 's' ? .25 : 1);
  }
  $('unit').onchange = () => { unit = $('unit').value; gridOptions(); sync(); };
  $('bpm').onchange = () => { const n = $('bpm').valueAsNumber; if (positive(n)) bpm = n; sync(); };
  $('grid').onchange = () => drawTimeline();
  $('span').onchange = () => {
    const s = $('span').valueAsNumber / factor(); if (!positive(s)) { note('Enter a positive timeline span.'); sync(); return; }
    if (score.length && s !== span) { pendingSpan = s; $('spanDialog').showModal(); } else span = s; sync();
  };
  $('keepSpan').onclick = () => { span = pendingSpan; $('spanDialog').close(); sync(); };
  $('fitSpan').onclick = () => {
    const list = score.map(e => ({...e, t: e.t / span * pendingSpan})); $('spanDialog').close();
    if (list.some(e => rowError(e))) { note('Rescaled time is out of range.'); return; }
    span = pendingSpan; commit(list, selected?.id);
  };
  function range(fit) {
    const r = [$('pitchLow').valueAsNumber, $('pitchHigh').valueAsNumber];
    if (!validAxis(r)) { note('Choose increasing pitch limits between MIDI 0 and 127.'); return; }
    if (!fit) { axis = r; note(''); sync(); return; }
    const list = score.map(e => ({...e, pitch: round(r[0] + (e.pitch - axis[0]) / (axis[1] - axis[0]) * (r[1] - r[0]))}));
    if (list.some(e => rowError(e))) { note('This rescale would move an event outside MIDI 0–127.'); return; }
    axis = r; commit(list, selected?.id);
  }
  $('setRange').onclick = () => range(false); $('scaleRange').onclick = () => range(true);
  $('atten').onchange = () => {
    const v = $('atten').valueAsNumber; if (!inRange(v, attenLo, attenHi)) { note(S.attenuation.error); $('atten').value = atten; return; }
    atten = v; note(''); changed(); sync();
  };
  $('splice').onchange = () => {
    const v = $('splice').valueAsNumber; if (!inRange(v, spliceLo, spliceHi)) { note(S.splice.error); $('splice').value = splice; return; }
    splice = v; changed(); sync();
  };
  function sourceColor(id) {
    const colors = ['#476d5b', '#376781', '#765e83', '#766531', '#486f74', '#734e60'];
    let hash = 0; for (const c of id) hash = (Math.imul(31, hash) + c.charCodeAt(0)) >>> 0;
    return colors[hash % colors.length];
  }

  // ------------------------------------------------------------ output timeline. Only horizontal extent changes with playback speed.
  const yOf = (p, h) => 6 + (axis[1] - p) / (axis[1] - axis[0]) * (h - 12);
  // Duration handle: the editable end of the selected event, in output seconds.
  function durationHandle(end, w, y, h) { return end > span || end < 0 ? null : {x: end / span * w, y: y + 12 < h - 4 ? y + 12 : y - 12}; }
  const hitsDurationHandle = (h, pos) => h && Math.abs(pos.x - h.x) <= 7 && Math.abs(pos.y - h.y) <= 5;
  function paintDurationHandle(c, h, barY) { if (!h) return; line(c, h.x, barY, h.x, h.y, '#ad4b2e'); c.fillStyle = '#ad4b2e'; c.fillRect(h.x - 4, h.y - 4, 8, 8); }
  function selectedHandle(w, h) {
    if (!selected || !slotById(selected.src)?.audio || !inRange(selected.pitch, ...axis)) return null;
    return durationHandle(selected.t + durationOf(selected), w, yOf(selected.pitch, h), h);
  }
  // Timeline: grid, pitch lines, one bar per event, the selected event last, playback cursor.
  function drawTimeline() {
    const ruler = surface('ruler'), s = surface('events'), labels = surface('pitchLabels');
    if (!s || !ruler || !labels) return;
    const {ctx, w, h} = s, lc = labels.ctx;
    const g = Number($('grid').value) / factor(); if (!positive(g)) return;
    const step = g * Math.max(1, Math.ceil(span / g / (w / 10)));
    const every = Math.max(1, Math.ceil(55 / (w * step / span)));
    ruler.ctx.font = lc.font = '10px ui-monospace,monospace'; lc.textAlign = 'right';
    lc.fillStyle = ruler.ctx.fillStyle = '#40534b';
    for (let i = 0; i <= Math.floor(span / step) && i <= w; i++) {
      const x = i * step / span * w; line(ctx, x, 0, x, h, '#cdd5c9');
      if (i % every === 0 && x < w - 45) ruler.ctx.fillText(String(round(i * step * factor())), x + 2, ruler.h - 4);
    }
    ruler.ctx.textAlign = 'right'; ruler.ctx.fillText(String(round(span * factor())), w - 2, ruler.h - 4); ruler.ctx.textAlign = 'left';
    const target = (axis[1] - axis[0]) / Math.max(1, h / 31);
    const tickSize = [.001, .01, .05, .1, .25, .5, 1, 2, 3, 6, 12, 24, 48].find(v => v >= target) ?? 48;
    for (let k = Math.ceil(axis[0] / tickSize); k <= Math.floor(axis[1] / tickSize); k++) {
      const p = round(k * tickSize), y = yOf(p, h); line(ctx, 0, y, w, y, p === 0 ? '#84968a' : '#d4dacf', p === 0 ? 1.5 : 1);
      lc.fillText(String(p), labels.w - 5, clamp(y + 3, 9, h - 1));
    }
    function bar(e, on) {
      if (e.t > span || e.pitch < axis[0] || e.pitch > axis[1]) return;
      const x = clamp(e.t / span * w, 1, w - 1), y = yOf(e.pitch, h), ink = on ? '#ad4b2e' : sourceColor(e.src);
      if (slotById(e.src)?.audio) { ctx.fillStyle = ink; ctx.globalAlpha = on ? .8 : .46; ctx.fillRect(x, y - 3, Math.min(w - x, durationOf(e) / span * w), 6); ctx.globalAlpha = 1; }
      line(ctx, x, y - 6, x, y + 6, ink, on ? 3 : 2); ctx.fillStyle = ink; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    for (const e of score) if (e !== selected) bar(e, false);
    if (selected) { bar(selected, true); paintDurationHandle(ctx, selectedHandle(w, h), yOf(selected.pitch, h)); }
    if (fresh && result) { const x = $('outAudio').currentTime / span * w; if (x <= w) line(ctx, x, 0, x, h, '#24393b'); }
  }
  // Pointer position as time and pitch, with the snap settings applied.
  function plotPosition(e) { const b = $('events').getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; }
  function plotValues(pos) {
    const {x, y, w, h} = pos, step = Number($('grid').value) / factor(), time = clamp(x / w, 0, 1) * span;
    const p = axis[1] - clamp((y - 6) / (h - 12), 0, 1) * (axis[1] - axis[0]);
    return [round(clamp($('snap').checked ? Math.round(time / step) * step : time, 0, span)),
      clamp($('pitchSnap').checked ? Math.round(p) : Math.round(p * 100) / 100, ...axis)];
  }
  // A press takes the duration handle, an event (repeated clicks cycle through overlapping ones), or adds an event.
  $('events').onpointerdown = e => {
    if (e.button !== 0) return;
    const canvas = $('events'), pos = plotPosition(e);
    if (hitsDurationHandle(selectedHandle(pos.w, pos.h), pos)) {
      drag = {kind: 'duration', pointer: e.pointerId, id: selected.id, start: pos, end: selected.t + durationOf(selected)};
      canvas.setPointerCapture(e.pointerId); return;
    }
    const hits = score.filter(n => n.t <= span && inRange(n.pitch, ...axis) && Math.abs(pos.x - n.t / span * pos.w) <= 7 && Math.abs(pos.y - yOf(n.pitch, pos.h)) <= 7);
    if (hits.length) { const index = hits.findIndex(n => n.id === selected?.id); select(hits[(index + 1) % hits.length].id); }
    else { const [t, p] = plotValues(pos); if (!write(t, p, 1, null, paintId, null)) return; }
    drag = {pointer: e.pointerId, id: selected.id, start: pos, t: selected.t, p: selected.pitch, gain: selected.gain, src: selected.src, dur: selected.dur};
    canvas.setPointerCapture(e.pointerId);
  };
  $('events').onpointermove = e => {
    if (!drag) { const pos = plotPosition(e); $('events').style.cursor = hitsDurationHandle(selectedHandle(pos.w, pos.h), pos) ? 'ew-resize' : 'crosshair'; return; }
    if (drag.pointer !== e.pointerId) return;
    const pos = plotPosition(e), dx = pos.x - drag.start.x, dy = pos.y - drag.start.y;
    if (drag.kind === 'duration') {
      const event = score.find(n => n.id === drag.id);
      if (!event || (!drag.moved && !dx)) return;
      drag.moved = true;
      const natural = durationOf({...event, dur: null}), end = drag.end + dx / pos.w * span;
      const step = Number($('grid').value) / factor();
      const snapped = $('snap').checked && step > 0 ? Math.round(end / step) * step : end;
      const length = Math.max(.002001, round(snapped - event.t));
      const dur = end >= event.t + natural - 1e-10 || length >= natural ? null : length;
      if (dur !== event.dur) write(event.t, event.pitch, event.gain, event.id, event.src, dur);
      return;
    }
    if (!dx && !dy) return;
    const [t, p] = plotValues({...pos, x: drag.t / span * pos.w + dx, y: yOf(drag.p, pos.h) + dy});
    write(dx ? t : drag.t, dy ? p : drag.p, drag.gain, drag.id, drag.src, drag.dur);
  };
  $('events').onlostpointercapture = () => drag = null;
  $('events').onkeydown = e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); } };
  // Draws source, timeline and result.
  function draw() {
    const s = surface('source');
    if (s && source) { if ($('sourceView').value === 'spectrum') s.ctx.drawImage(spectralImage(source), 0, 0, s.w, s.h); else waveform(s, source); }
    drawTimeline(); const r = surface('result'); if (r && result) waveform(r, result);
  }

  // ------------------------------------------------------------ ordered source bank
  // A slot id is separate from the WAV content (SHA-256) and from the CDP file number (bank order).
  let bank = [], activeId = null, bankSerial = 0, bankEpoch = 0, bankQueue = Promise.resolve();
  const slotById = id => bank.find(s => s.id === id);
  function slotId() { let id; do id = 'source-' + (++bankSerial); while (slotById(id)); return id; }
  function slotOptions(menu, id) {
    menu.replaceChildren(...bank.map((s, i) => new Option((i + 1) + ' · ' + s.name + (s.audio ? '' : ' (link WAV)'), s.id)));
    menu.value = id ?? '';
  }
  function bankFiles() { return Object.fromEntries(bank.map((s, i) => ['/in' + (i + 1) + '.wav', s.audio.bytes])); }
  function bankError() {
    if (bank.length < 2) return 'Add at least two source WAVs.';
    const missing = bank.find(s => !s.audio);
    return missing ? 'Link the WAV for ' + missing.name + '.' : '';
  }
  function compatible(slots) {
    const loaded = slots.filter(s => s.audio), first = loaded[0]?.audio;
    if (loaded.some(s => s.audio.channels !== first.channels || s.audio.rate !== first.rate)) throw Error('All source WAVs must have the same sample rate and channel count.');
  }
  // Reads a WAV and its SHA-256, which identifies the sound in presets.
  async function loadAsset(file) {
    const bytes = new Uint8Array(await file.arrayBuffer()), audioData = parseWave(bytes);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return {name: file.name, hash: Array.from(hash, c => c.toString(16).padStart(2, '0')).join(''), audio: audioData};
  }
  // Shows one slot in the source display and player.
  function showSource(id, chooseForEvents = false) {
    const slot = slotById(id); activeId = slot?.id ?? null; source = slot?.audio ?? null; audio.pause();
    if (sourceURL) URL.revokeObjectURL(sourceURL);
    sourceURL = source ? blobURL([source.bytes], 'audio/wav') : null;
    if (sourceURL) audio.src = sourceURL; else { audio.removeAttribute('src'); audio.load(); }
    $('filename').textContent = slot ? slot.name + (source ? '' : ' · WAV required') : 'Add source WAVs to begin';
    $('sourceend').textContent = source ? secs(source.d) : ''; $('srcinfo').textContent = source ? source.channels + ' ch · ' + source.rate + ' Hz' : '';
    $('sourceAudio').hidden = $('playline').hidden = $('sourceSeek').disabled = !source;
    $('sourceSeek').max = source?.d ?? 1; $('sourceSeek').value = 0; $('playline').style.left = '0%'; $('playread').textContent = source ? '0 s' : '';
    slotOptions($('bankSelect'), activeId);
    $('refPitch').disabled = $('relink').disabled = !slot; $('refPitch').value = slot?.ref ?? '';
    const i = bank.indexOf(slot); $('earlier').disabled = i < 1; $('later').disabled = i < 0 || i === bank.length - 1;
    $('dropSource').disabled = !slot || score.some(e => e.src === activeId);
    $('dropSource').title = $('dropSource').disabled && slot ? 'Reassign or remove events using this source first.' : '';
    if (chooseForEvents && slot && !selected) { $('eventSource').value = slot.id; $('pitch').value = slot.ref; }
    draw();
  }
  function bankChanged(id) { changed(); sync(); showSource(id, true); }
  // Loads files one group after another (bankQueue). A file with the hash of an unlinked slot is linked to it.
  // bankEpoch cancels loads begun before a preset.
  function loadBank(files, replaceId = null) {
    const revision = bankEpoch;
    bankQueue = bankQueue.then(async () => {
      if (!files.length || revision !== bankEpoch) return;
      try {
        const assets = await Promise.all(files.map(loadAsset));
        if (revision !== bankEpoch) return;
        const next = bank.map(s => ({...s})); let chosen;
        for (const asset of assets) {
          const matches = replaceId ? next.filter(s => s.id === replaceId) : next.filter(s => !s.audio && s.hash === asset.hash);
          if (replaceId && !matches.length) throw Error('The selected slot has been removed.');
          if (!matches.length) { const slot = {id: slotId(), ref: 60}; matches.push(slot); next.push(slot); }
          for (const slot of matches) Object.assign(slot, asset);
          chosen = matches[0].id;
        }
        compatible(next); bank = next; $('filemsg').textContent = ''; bankChanged(chosen);
      } catch (err) { if (revision === bankEpoch) $('filemsg').textContent = err.message; }
    });
    return bankQueue;
  }
  $('file').onchange = async e => { const files = Array.from(e.target.files); e.target.value = ''; await loadBank(files); };
  $('relink').onchange = async e => { const files = Array.from(e.target.files); e.target.value = ''; if (activeId) await loadBank(files, activeId); };
  $('bankSelect').onchange = () => showSource($('bankSelect').value, true);
  $('refPitch').onchange = () => {
    const s = slotById(activeId), v = $('refPitch').valueAsNumber; if (!s) return;
    if (!inRange(v, 0, 127)) { note('Reference pitch must be between MIDI 0 and 127.'); $('refPitch').value = s.ref; return; }
    s.ref = v; bankChanged(s.id);
  };
  // Bank order is the CDP file number, so moving a slot changes the command but not the events.
  function moveSource(delta) {
    const i = bank.findIndex(s => s.id === activeId), j = i + delta; if (i < 0 || j < 0 || j >= bank.length) return;
    [bank[i], bank[j]] = [bank[j], bank[i]]; bankChanged(activeId);
  }
  $('earlier').onclick = () => moveSource(-1); $('later').onclick = () => moveSource(1);
  $('dropSource').onclick = () => {
    const i = bank.findIndex(s => s.id === activeId); if (i < 0 || score.some(e => e.src === activeId)) return;
    bank.splice(i, 1); bankChanged(bank[Math.min(i, bank.length - 1)]?.id);
  };
  $('sourceView').onchange = draw;
  $('source').onclick = e => { if (!source) return; const r = $('source').getBoundingClientRect(); audio.currentTime = clamp((e.clientX - r.left) / r.width, 0, 1) * source.d; cursor(); };

  // Audio is not stored in a preset: slots without a matching loaded WAV must be linked again.
  // ------------------------------------------------------------ presets (format unchanged from Sequence2.html)
  function preset() {
    return {process: def.processId, version: 1, name: $('presetName').value.trim() || def.presetName,
      sources: bank.map(({id, name, hash, ref}) => ({id, name, hash, referencePitch: ref})),
      parameters: {attenuation: atten, spliceMs: splice, events: score.map(e => ({id: e.id, sourceId: e.src, timeSeconds: e.t, midiPitch: e.pitch, gain: e.gain, durationSeconds: e.dur}))},
      editor: {span, unit, bpm, paintSource: paintId, activeSource: activeId, grid: Number($('grid').value), snap: $('snap').checked, pitchSnap: $('pitchSnap').checked, axis: [...axis]}};
  }
  function restore(p) {
    const ed = p?.editor, a = p?.parameters;
    if (p?.version !== 1 || p.process !== def.processId || !Array.isArray(p.sources) || !Array.isArray(a?.events) || !inRange(a.attenuation, attenLo, attenHi) || !inRange(a.spliceMs, spliceLo, spliceHi) ||
      !validAxis(ed?.axis) || !positive(ed.bpm) || !positive(ed.span) || !['s', 'b'].includes(ed.unit)) throw Error('Choose a complete ' + def.presetName + ' preset.');
    // Loaded WAVs with the same hash are reused.
    const existing = new Map(bank.filter(s => s.audio).map(s => [s.hash, s.audio]));
    const slots = p.sources.map(s => {
      if (typeof s?.id !== 'string' || !s.id || typeof s.name !== 'string' || !s.name || !inRange(s.referencePitch, 0, 127) || !/^[0-9a-f]{64}$/.test(s.hash)) throw Error('Invalid source in preset.');
      return {id: s.id, name: s.name, hash: s.hash, ref: s.referencePitch, audio: existing.get(s.hash) ?? null};
    });
    if (new Set(slots.map(s => s.id)).size !== slots.length) throw Error('Duplicate source slot in preset.');
    const list = a.events.map(e => ({id: e?.id, src: e?.sourceId, t: e?.timeSeconds, pitch: e?.midiPitch, gain: e?.gain, dur: e?.durationSeconds}));
    const ids = new Set();
    for (const e of list) { if (typeof e.id !== 'string' || !e.id || ids.has(e.id) || rowError(e, slots)) throw Error('Invalid event in preset.'); ids.add(e.id); }
    compatible(slots); bankEpoch++; bank = slots; activeId = slotById(ed.activeSource)?.id ?? bank[0]?.id ?? null;
    paintId = slotById(ed.paintSource)?.id ?? activeId;
    ({span, unit, bpm} = ed); axis = [...ed.axis]; atten = a.attenuation; splice = a.spliceMs;
    $('presetName').value = typeof p.name === 'string' ? p.name : def.presetName;
    $('snap').checked = !!ed.snap; $('pitchSnap').checked = !!ed.pitchSnap; gridOptions(ed.grid); commit(list, list[0]?.id); showSource(activeId);
  }
  $('savePreset').onclick = () => { const p = preset(); download(p.name + '.' + key + '.json', JSON.stringify(p, null, 2), 'application/json'); };
  wireTextLoad($('loadPreset'), text => restore(JSON.parse(text)), note);

  // ------------------------------------------------------------ command and render
  // CDP reads the score in chunks of 199 characters. Long rows break only between values.
  function command() {
    const text = scoreText().trimEnd().split('\n').map(row => {
      const lines = [''];
      for (const word of row.split(' ')) { if (lines.at(-1).length + word.length > 195) lines.push(''); lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word; }
      return lines.join('\n');
    }).join('\n') + '\n';
    $('inputMap').textContent = bank.map((s, i) => '/in' + (i + 1) + '.wav  ' + s.name + '  ·  MIDI ' + s.ref).join('\n');
    return {argv: [def.argv0, ...bank.map((s, i) => '/in' + (i + 1) + '.wav'), '/out.wav', '/score.txt', decimal(atten), S.splice.flag + decimal(splice)], tables: {'/score.txt': text}};
  }
  // "Audition from event" renders first if needed, then plays from that event.
  function audition(t) { const out = $('outAudio'); out.currentTime = t; out.play().catch(err => note(err.message)); }
  function onRendered() { fresh = true; drawTimeline(); if (queuedAudition !== null) { const t = queuedAudition; queuedAudition = null; audition(t); } }
  const workerURL = blobURL([workerSource()], 'text/javascript');
  function stopJob() { job?.terminate(); job = null; $('cancel').hidden = true; validate(); }
  $('cancel').onclick = () => { stopJob(); $('status').textContent = 'Render cancelled.'; };
  // Same worker protocol as the ordinary pages.
  function startRender() {
    if ($('render').disabled || !source || problem() || job) return;
    const {argv, tables} = command(); $('command').textContent = def.program + ' ' + argv.join(' ');
    $('tableFiles').replaceChildren(...Object.entries(tables).map(([k, v]) => { const box = el('details'); box.append(el('summary', {text: k}), el('pre', {text: v})); return box; }));
    $('stdout').textContent = $('stderr').textContent = ''; $('status').textContent = 'Rendering…';
    try {
      const worker = new Worker(workerURL, {type: 'module'}); job = worker; $('cancel').hidden = false; validate();
      worker.onmessage = ({data}) => {
        if (job !== worker) return;
        stopJob(); $('stdout').textContent = data.stdout || ''; $('stderr').textContent = data.stderr || '';
        try {
          if (data.error) throw Error(data.error);
          const rendered = parseWave(data.out, true), url = blobURL([data.out], 'audio/wav');
          if (resultURL) URL.revokeObjectURL(resultURL); resultURL = url; result = rendered;
          $('outAudio').hidden = false; $('outAudio').src = url; $('download').disabled = false; $('download').dataset.filename = key + '.wav';
          $('resultend').textContent = secs(result.d);
          $('status').textContent = 'Rendered · ' + secs(result.d) + ' · ' + result.channels + ' ch · ' + result.rate + ' Hz'; draw(); onRendered();
        } catch (err) { $('status').textContent = 'Render failed · ' + err.message + (result ? ' · player contains the previous render.' : ''); }
      };
      worker.onerror = e => { if (job !== worker) return; stopJob(); $('status').textContent = 'Worker error · ' + e.message; $('stderr').textContent = e.message; };
      worker.postMessage({argv, tables, inputs: bankFiles(), core: CDP_ENGINE['cdp-core.wasm'],
        side: Object.fromEntries(def.engine.map(n => [n + '.wasm', CDP_ENGINE[n + '.wasm']]))});
    } catch (err) { stopJob(); $('status').textContent = err.message; }
  }
  $('render').onclick = () => { queuedAudition = null; startRender(); };
  $('audition').onclick = () => { if (!selected || $('audition').disabled) return; if (fresh) audition(selected.t); else { queuedAudition = selected.t; startRender(); } };
  $('notices').href = blobURL([window.CDP_LEGAL || ''], 'text/plain');
  $('download').onclick = () => { if (resultURL) el('a', {href: resultURL, download: $('download').dataset.filename}).click(); };
  $('result').onclick = e => { if (!result) return; const b = $('result').getBoundingClientRect(); $('outAudio').currentTime = clamp((e.clientX - b.left) / b.width, 0, 1) * result.d; };
  $('outAudio').addEventListener('timeupdate', drawTimeline);
  $('outAudio').addEventListener('seeked', drawTimeline);

  // ------------------------------------------------------------ start
  $('presetName').value = def.presetName;
  gridOptions(); sync(); showSource(null); new ResizeObserver(draw).observe($('events'));
  CDP.page = {command, preset, restore, problem, get result() { return result; }};
};
})();
