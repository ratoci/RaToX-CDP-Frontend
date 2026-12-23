// PSOW pages · which engine runs each program of the PSOW chapter, and the settings, notes and chunk rules they share.
// Every PSOW page takes its program, argv0 and engine from PSOW_CMD, so a corrected kernel can replace CDP's in this one
// place (as defs/grain-common.js does for GRAIN). A replacement must accept the same command lines.
// The Pitch trace module makes the pitch-brkpnt-data with pvoc, repitch and ptobrk; the FOF map finds the grains with
// psowcuts (a measurement build of psow.c, library/tools/psowcuts.patch) or with psow locate. Renders use psow.wasm unchanged.
window.PSOW_KERNEL = {
  name: 'CDP8 PSOW chapter programs (cdp-wasm 0.7.0)',
  engines: {psow: ['psow'], fofex: ['fofex'], tweet: ['tweet'], ptobrk: ['pvoc', 'repitch', 'ptobrk']}
};
window.PSOW_CMD = (program, argv0) => ({program, argv0, engine: window.PSOW_KERNEL.engines[program] || [program]});

window.PSOW_COMMON = (() => {
  const note = (id, text) => ({id, text});
  const paths = (name, command) => ({cdp: 'Time domain › PSOW › ' + name, command});
  const timeline = {sourceClock: true};
  // segcnt: grains per chunk (psow.c setup_psow_param_ranges_and_defaults; "i", not time-varying).
  const segcnt = (hi = 256) => ({id: 'segcnt', native: 'segcnt', type: 'integer', desc: 'Grains in each chunk', range: [1, hi], rangeText: '1–' + hi + ', below the number of grains found', init: 1});
  // dur of SUSTAIN and SUSTAIN2 is the whole output, source included. It starts at source + 2 s and follows a longer source.
  const holdDur = d => Math.round((d + 2) * 1000) / 1000;
  const holdTimeline = {native: 'dur', desc: 'Output duration (the whole result: source + hold time)', unit: 's', range: [.01, 32767], rangeText: 'longer than the source; set to source + 2 s when a sound is loaded', init: holdDur, extend: holdDur};
  const durProblem = c => c.source && c.curves.duration <= c.source.d ? 'dur is the length of the whole output, source included, so it must be longer than the source (' + Number(c.source.d.toFixed(4)) + ' s). For example ' + holdDur(c.source.d) + ' s holds the grain for about 2 s.' : '';
  const modules = extra => [{use: 'pitchTrace'}, {use: 'fofMap', ...extra}];
  // Chunks as psow.c reads them for STRETCH, DUPL and STRTRANS: from the end of the previous chunk (0 for the first) to
  // cut j−1, 2j−1 … (j = segcnt). Anything after the last whole chunk is dropped.
  function chunks(cuts, j) { const out = []; let here = 0; for (let n = j - 1; n < cuts.length; n += j) { out.push({a: here, b: cuts[n]}); here = cuts[n]; } return out; }
  const at = (c, id, samples) => c.curves.valueAt(id, samples / c.source.rate);
  // A source time edited on the waveform (GRAB, SUSTAIN, LOCATE, CUTATGRAIN, SUSTAIN2).
  const marker = (id, label) => ({id, label, get: s => s[id], set: (s, t, c) => { s[id] = Math.round(Math.max(0, Math.min(t, c.source.d)) * 1e6) / 1e6; }, scale: (s, k) => { s[id] *= k; }});
  // The grain that contains sample s, as GRAB and CHOP find it: the last cut at or before s (−1 before the first cut).
  function grainAt(cuts, s) { let n = 0; while (n < cuts.length && cuts[n] < s) n++; if (n < cuts.length && cuts[n] === s) n++; return n - 1; }
  // The grain LOCATE and CUTATGRAIN report: the first cut at or after s (PSOW-003); −1 when there is none.
  const nextGrain = (cuts, s) => cuts.findIndex(v => v >= s);
  // psow.c vibrato(): the shift added to the write position after a grain or chunk of len samples (static state per render).
  function vibrato(rate) {
    let val = 0, pos = 0;
    return (len, frq, dep) => { const L = Math.round(rate / frq), adv = val === 0 ? 0 : len / L; pos = (pos + adv * 2 * Math.PI) % (2 * Math.PI); val += len; return Math.round(Math.sin(pos) * (2 ** (dep / 12) - 1) * len); };
  }
  // The second input (infile2) of IMPOSE, INTERLEAVE and REPLACE, read from the Labelled sources module, parsed once per file.
  const parsed = new WeakMap();
  // The second sound of a two-sound process, parsed once per file.
  function second(ctx) {
    const f = ctx.module('labelledSources')?.list?.()[1]; if (!f) return null;
    let w = parsed.get(f.bytes); if (!w) { w = {...CDP.util.parseWave(f.bytes), bytes: f.bytes, name: f.name}; parsed.set(f.bytes, w); }
    return w;
  }
  // Pitch trace and FOF map of infile1 (the Source player) and infile2. The second pair uses its own element ids and preset key.
  const modules2 = (extra, extra2) => [{use: 'pitchTrace', native: 'pbrk1'}, {use: 'fofMap', title: 'FOF map · infile1', ...extra},
    {use: 'pitchTrace', key: 'pitchTrace2', prefix: 'b-', native: 'pbrk2', name: 'Pitch trace of infile2', what: 'infile2 (the second sound)', source: second, file: '/pitch2.txt'},
    {use: 'fofMap', key: 'fofMap2', prefix: 'b-', title: 'FOF map · infile2', trace: 'pitchTrace2', source: second, ...extra2}];
  // Single grains from the start of the sound: 0–cut 0, cut 0–cut 1 … (REINFORCE, SPACE, SYNTH).
  const grains = cuts => cuts.map((b, i) => ({a: i ? cuts[i - 1] : 0, b}));
  // FOFEX: the FOF unit length from a fofbank header (“is a fofbank file”, then the int as 8 hex digits of its little-endian
  // bytes); 0 when the sound is not a fofbank.
  function fofUnit(bytes) {
    const text = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 8192))), m = /is a fofbank file\n([0-9A-Fa-f]{8})/.exec(text);
    if (!m) return 0; const h = m[1]; return parseInt(h.slice(6, 8) + h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2), 16);
  }
  const secs = (c, n) => Number((n / c.source.rate).toFixed(3)) + ' s';
  const NOTES = [
    note('PSOW-001', 'Documentation. The usage text says the pitch data “may contain zeros (no signal) but NOT pitch-zeros (no pitch)”. CDP writes both as negative values: −2 for no signal (NOT_SOUND, as ptobrk withzeros writes it) and −1 for no pitch (NOT_PITCH, only with repitch getpitch -z). When PSOW finds the grains it treats any negative value as unpitched and uses the nearest pitched timepoint; only GRAB and SUSTAIN tell −2 and −1 apart.'),
    note('PSOW-002', 'Engine. PSOW reads the pitch trace in two ways. The length of each grain window comes from the nearest timepoint, without interpolation (psow.c read_validpitch_wsize_in_samps_from_brktable); the envelope in which it looks for grain boundaries reads the trace with linear interpolation, also between a −2 marker and a pitch. The Pitch trace shows the nearest-timepoint reading as a dashed line.'),
    note('PSOW-003', 'Engine. PSOW LOCATE reports the first grain start at or after the given time, not the nearest one: psow.c compares the distance to the next grain with a negative difference, so the test never chooses the earlier grain. The FOF map’s “psow locate” finder relies on this to step from grain to grain.'),
    note('FOF map', 'The grain positions come from CDP. The fast finder runs psowcuts.wasm, which is psow.c from CDP8 28bc42c with one added loop that prints the cut list PSOW computes (library/tools/psowcuts.patch, build in library/tools/build-engines.md). The check finder runs the unchanged psow.wasm (psow locate) once per grain; when both have run on the same trace the map says whether they agree. Renders always use the unchanged psow.wasm.')
  ];
  return {note, paths, timeline, holdTimeline, durProblem, segcnt, modules, chunks, at, marker, grainAt, nextGrain, vibrato, grains, second, modules2, secs, fofUnit, NOTES};
})();
