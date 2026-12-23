// SFEDIT pages · which engine runs each program of the SFEDIT chapter, and settings the SFEDIT pages share.
// Every SFEDIT page takes its program, argv0 and engine from SFEDIT_CMD, so a corrected kernel can replace CDP's in this
// one place (as defs/modify-common.js does for MODIFY). A replacement must accept the same command lines.
window.SFEDIT_KERNEL = {
  name: 'CDP8 SFEDIT chapter programs (cdp-wasm 0.7.0)',
  // program → engine side modules (all in npm cdp-wasm 0.7.0).
  engines: {sfedit: ['sfedit'], cantor: ['cantor'], constrict: ['constrict'], envcut: ['envcut'], isolate: ['isolate'], manysil: ['manysil'],
    packet: ['packet'], partition: ['partition'], prefix: ['prefix'], rejoin: ['rejoin'], retime: ['retime'], silend: ['silend'],
    subtract: ['subtract'], waveform: ['waveform']}
};
window.SFEDIT_CMD = (program, argv0) => ({program, argv0, engine: window.SFEDIT_KERNEL.engines[program] || [program]});

window.SFEDIT_COMMON = (() => {
  const note = (id, text) => ({id, text});
  const paths = (name, command) => ({cdp: 'Time domain › SFEDIT › ' + name, command});
  // The three time units of most `sfedit` programs (EDIT_SECS, EDIT_SAMPS, EDIT_STSAMPS).
  const UNIT_MODES = [{label: 'Time in seconds'}, {label: 'Time as sample count'}, {label: 'Time as grouped-sample count'}];
  const unit = m => m === 2 ? 'samples' : m === 3 ? 'frames' : 's';
  const samples = (d, r, ch) => Math.round(d * r) * (ch || 1), frames = (d, r) => Math.round(d * r);
  // A time parameter in the three units: id (mode 1, seconds), id + 'N' (mode 2, samples), id + 'G' (mode 3, grouped
  // samples). hi(d) gives the upper limit in seconds (default: the source duration). CDP: "dd" in mode 1, "ii" in 2 and 3.
  function time(id, native, desc, init, o = {}) {
    const hi = o.hi || (d => d), modes = o.modes || [1, 2, 3];
    const rt = o.rangeText || '0 to source duration';
    const list = [{id, native, type: 'number', desc, unit: 's', range: [0, hi], rangeText: rt, init, modes: modes.filter(m => m === 1)}];
    if (modes.includes(2)) list.push({id: id + 'N', native, type: 'integer', desc, unit: 'samples', range: [0, (d, r, ch) => samples(hi(d), r, ch)],
      rangeText: rt.replace('source duration', 'sample count of the source') + '; rounded to whole frames', init: Math.round(init * 44100), modes: [2]});
    if (modes.includes(3)) list.push({id: id + 'G', native, type: 'integer', desc, unit: 'grouped samples', range: [0, (d, r) => frames(hi(d), r)],
      rangeText: rt.replace('source duration', 'frame count of the source') + ' (1 = one sample in every channel)', init: Math.round(init * 44100), modes: [3]});
    return list.map(p => ({...p, ...(o.extra || {})}));
  }
  const tid = (id, m) => m === 2 ? id + 'N' : m === 3 ? id + 'G' : id;
  // The value of a time parameter in seconds, whichever unit the mode uses.
  function secondsOf(s, c, id) {
    const src = c.source, m = c.mode; if (m === 1 || !src) return s[id];
    return m === 2 ? s[id + 'N'] / src.channels / src.rate : s[id + 'G'] / src.rate;
  }
  // Stores a time in the unit of the current mode: seconds, samples or frames.
  function setSeconds(s, c, id, t) {
    const src = c.source, m = c.mode, f = Math.round(Math.max(0, Math.min(t, src.d)) * src.rate);
    if (m === 2) s[id + 'N'] = f * src.channels; else if (m === 3) s[id + 'G'] = f; else s[id] = f / src.rate;
  }
  // A marker on the source for a time parameter in any unit (unit modes) or in seconds (o.secondsOnly).
  const marker = (id, label, o = {}) => ({id, label,
    get: (s, c) => o.secondsOnly ? s[id] : secondsOf(s, c, id),
    set: (s, t, c) => { if (o.secondsOnly) s[id] = Math.round(Math.max(0, Math.min(t, c.source.d)) * c.source.rate) / c.source.rate; else setSeconds(s, c, id, t); },
    scale: (s, k) => { s[id] *= k; if (!o.secondsOnly) { s[id + 'N'] = Math.round(s[id + 'N'] * k); s[id + 'G'] = Math.round(s[id + 'G'] * k); } }});
  // -w splice window, 0–5000 ms (EDIT_SPLICEMAX), default 15 ms (EDIT_SPLICELEN).
  const splice = (extra = {}) => ({id: 'splice', common: 'splice', native: 'splice', flag: '-w', type: 'number', desc: 'Splice window', unit: 'ms', range: [0, 5000], rangeText: '0–5000 ms', init: 15, ...extra});
  const mono = (_s, c) => c.source && c.source.channels !== 1 ? 'This process works only on mono files.' : '';
  return {note, paths, UNIT_MODES, unit, time, tid, secondsOf, marker, splice, mono};
})();
