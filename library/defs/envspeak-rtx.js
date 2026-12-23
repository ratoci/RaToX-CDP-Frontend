// RTX ENVSPEAK · render layer for RTX EnvSpeak (not used by the CDP page).
// CDP ENVSPEAK reads repet and ratio at the wrong moment in modes 5, 6, 8 and 9 (ENVSPEAK-001, ENVSPEAK-002).
// RTX EnvSpeak avoids this: it runs ENVSPEAK once for each distinct set of values, each run with fixed values
// and the same cut list, and then takes each syllable from the run made with that syllable's values.
// To find CDP's own join points in each output, the source is written with two channels per source channel:
// channel 2c holds source channel c, channel 2c+1 a position code (frame × 2^-24). The output keeps only the
// source channels. Sources are limited to 2^24 frames.
window.ENVSPEAK_RTX = {
  // api: {source, state, mode, segments(), isEnvMode(), base(m), valueAt(id, t)}
  job(api) {
    const {source, state, mode} = api;
    const s = api.segments(), b = [0, ...s.trofs, s.frames], n = b.length - 1, bm = api.base(mode), vals = [];
    const at = (id, f) => api.valueAt(id, f / source.rate);
    for (let i = 0; i < n; i++) vals.push(i < state.offset ? null : {repet: Math.round(at('repet', b[i + 1])), rand: +at('rand', b[i + 1]).toFixed(6), ...(bm === 8 || bm === 9 ? {ratio: +at('ratio', b[i + 1]).toFixed(6)} : {})});
    const cutMode = api.isEnvMode() ? mode + 12 : mode, ch = source.channels, F = source.samples.length, C = ch * 2;
    const pcm = cdpSamples(source.bytes), coded = new Float32Array(F * C);
    for (let k = 0; k < F; k++) for (let c = 0; c < ch; c++) { coded[k * C + 2 * c] = pcm[k * ch + c]; coded[k * C + 2 * c + 1] = k * 2 ** -24; }
    const wav = new Uint8Array(44 + coded.length * 4), v = new DataView(wav.buffer), w = (o, t) => { for (let i = 0; i < 4; i++) wav[o + i] = t.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + coded.length * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, C, true);
    v.setUint32(24, source.rate, true); v.setUint32(28, source.rate * C * 4, true); v.setUint16(32, C * 4, true); v.setUint16(34, 32, true); w(36, 'data'); v.setUint32(40, coded.length * 4, true);
    new Float32Array(wav.buffer, 44).set(coded);
    const tables = {'/cuts.txt': b.slice(1, -1).map(f => ((f + .5) / source.rate).toFixed(9)).join('\n') + '\n'};
    const keys = [], runs = [], use = [];
    vals.forEach((x, i) => {
      if (!x) return; const k = JSON.stringify(x); let r = keys.indexOf(k);
      if (r < 0) { r = keys.length; keys.push(k); runs.push(['envspeak', String(cutMode), '/in.wav', '-f/out.wav', '/cuts.txt', String(state.splice), String(state.offset), String(x.repet), String(x.rand), ...(x.ratio !== undefined ? [String(x.ratio)] : [])]); }
      use[i] = r;
    });
    const rtx = {runs, use, bounds: b, offset: state.offset, ch, rate: source.rate};
    const commandText = runs.map((r, i) => '# run ' + (i + 1) + ' · syllables ' + use.map((u, k) => u === i ? k + 1 : null).filter(Boolean).join(', ') + '\nenvspeak ' + r.join(' ')).join('\n');
    return {message: {custom: 'rtxEnvspeak', rtx, inputs: {'/in.wav': wav}, tables}, commandText, tables};
    // Decode the source as CDP does (16-bit ÷ 32767), interleaved.
    function cdpSamples(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = i => String.fromCharCode(...bytes.subarray(i, i + 4));
      let p = 12, type, ch, bits, data, len;
      while (p + 8 <= bytes.length) { const sz = v.getUint32(p + 4, true), b = p + 8; if (tag(p) === 'fmt ') { type = v.getUint16(b, true); ch = v.getUint16(b + 2, true); bits = v.getUint16(b + 14, true); if (type === 65534) type = v.getUint16(b + 24, true); } if (tag(p) === 'data') { data = b; len = sz; break; } p = b + sz + (sz % 2); }
      const n = len / (bits / 8), out = new Float32Array(n);
      for (let i = 0; i < n; i++) { const q = data + i * bits / 8;
        out[i] = type === 3 ? v.getFloat32(q, true) : bits === 16 ? v.getInt16(q, true) / 32767 : bits === 24 ? ((bytes[q] << 8 | bytes[q + 1] << 16 | bytes[q + 2] << 24) >> 8) / 8388607 : bits === 32 ? v.getInt32(q, true) / 2147483647 : (bytes[q] - 128) / 127; }
      return out;
    }
  },
  // Runs inside the render worker (added to it as source text).
  workerCode: function (CUSTOM) {
    // Samples of a 32-bit float WAV written by CDP.
    function floatData(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let p = 12;
      while (p + 8 <= bytes.length) { const id = String.fromCharCode(...bytes.subarray(p, p + 4)), sz = v.getUint32(p + 4, true);
        if (id === 'data') { const a = bytes.byteOffset + p + 8; return new Float32Array(bytes.buffer.slice(a, a + sz - sz % 4)); }
        p += 8 + sz + (sz & 1); }
      throw Error('CDP output has no data chunk.');
    }
    // Builds a 32-bit float WAV from interleaved samples.
    function floatWav(f, ch, rate) {
      const out = new Uint8Array(44 + f.length * 4), v = new DataView(out.buffer), w = (o, s) => { for (let i = 0; i < 4; i++) out[o + i] = s.charCodeAt(i); };
      w(0, 'RIFF'); v.setUint32(4, 36 + f.length * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, ch, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * ch * 4, true); v.setUint16(32, ch * 4, true); v.setUint16(34, 32, true); w(36, 'data'); v.setUint32(40, f.length * 4, true);
      new Float32Array(out.buffer, 44).set(f); return out;
    }
    // Worker: renders ENVSPEAK once per different setting and joins the wanted syllables. A counter written into
    // extra channels marks the source frame, so each join is found exactly.
    CUSTOM.rtxEnvspeak = async (data, run, stdout) => {
      const {runs, use, bounds, offset, ch} = data.rtx, C = ch * 2, n = bounds.length - 1, done = [];
      for (let r = 0; r < runs.length; r++) {
        stdout.push('Run ' + (r + 1) + ' of ' + runs.length + ': envspeak ' + runs[r].join(' '));
        const f = floatData((await run(runs[r]))[0].bytes), N = f.length / C, Q = [];
        let q = 0;
        for (let i = offset + 1; i < n; i++) { const T = bounds[i];
          while (q + 2 < N && !(f[q * C + 1] * 16777216 === T && f[(q + 1) * C + 1] * 16777216 === T + 1 && f[(q + 2) * C + 1] * 16777216 === T + 2)) q++;
          if (q + 2 >= N) throw Error('Could not find the join before syllable ' + (i + 1) + ' in run ' + (r + 1) + '.');
          Q[i] = q; q++; }
        done.push({f, N, Q});
      }
      const parts = []; for (let i = offset; i < n; i++) { const R = done[use[i]]; parts.push([R, i === offset ? 0 : R.Q[i], i + 1 < n ? R.Q[i + 1] : R.N]); }
      const total = parts.reduce((s, [, a, e]) => s + e - a, 0), out = new Float32Array(total * ch); let o = 0;
      for (const [R, a, e] of parts) for (let q = a; q < e; q++, o++) for (let c = 0; c < ch; c++) out[o * ch + c] = R.f[q * C + 2 * c];
      return floatWav(out, ch, data.rtx.rate);
    };
  }
};
