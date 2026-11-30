// GRAINEX EXTEND · definition for cdp-lib
// CDP: grainex extend infile outfile wsiz trof plus stt end      (standalone/grainex.c; mono sources only)
// Ranges (setup_grextend_param_ranges_and_defaults): wsiz 8/srate×1000 ms to duration/3 ×1000 ms (5), trof 0.000002–0.999998
// (0.2), plus 0.000002–3600 s (1), stt 0–duration (0), end 0–duration (duration). All "d".
(function () {
  const G = window.GRAIN_COMMON;
  const marker = (id, label) => ({id, label, get: s => s[id], set: (s, t, c) => { s[id] = Math.round(Math.max(0, Math.min(t, c.source.d)) * 1e4) / 1e4; }, scale: (s, k) => { s[id] *= k; }});
  CDP.process({
    key: 'grainex', ...GRAIN_CMD('grainex', 'extend'), title: 'GRAINEX EXTEND', processId: 'cdp.grainex.extend',
    paths: G.paths('GRAINEX', 'grainex extend'), manual: 'grainex',
    intro: 'Finds grains between stt and end by envelope troughs and zero crossings (as GRAIN GREV does) and lengthens that part of the sound by about “plus” seconds, by repeating its grains.',
    sourceCheck: (_s, c) => c.source && c.source.channels !== 1 ? 'This process works only on mono files.' : '',
    markers: [marker('stt', 'stt'), marker('end', 'end')],
    params: [
      {id: 'wsiz', native: 'wsiz', type: 'number', desc: 'Envelope window: about a third of the grains to find', unit: 'ms', range: [(_d, r) => 8 / r * 1000, d => d / 3 * 1000],
        rangeText: '8 samples to a third of the source duration', init: 5},
      {id: 'trof', native: 'trof', type: 'number', desc: 'Trough depth relative to the neighbouring peaks', range: [2e-6, 1 - 2e-6], rangeText: 'above 0 and below 1', init: .2},
      {id: 'plus', native: 'plus', type: 'number', desc: 'Duration to add', unit: 's', range: [2e-6, 3600], rangeText: '0.000002–3600 s', init: 1},
      {id: 'stt', native: 'stt', type: 'number', desc: 'Start of the grain material', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 0},
      {id: 'end', native: 'end', type: 'number', desc: 'End of the grain material', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => d}],
    modules: [G.map({gate: null, detect: 'grev', grev: ['wsiz', 'trof'],
      help: 'Grains found by GRAIN GREV mode 6 with the same window and trough settings. GRAINEX has its own copy of this search (grevex in grainex.c) and uses only the grains between stt and end.'})],
    argv: ['wsiz', 'trof', 'plus', 'stt', 'end'],
    check: s => s.end <= s.stt ? 'The end of the grain material must come after its start.' : '',
    notes: [
      G.note('GRAINEX-001', 'CDP accepts only mono sources. The output can be longer than the source plus “plus” (the manual reports 10.8 s added for plus = 2.5); a 2 s test source with plus = 1 gave about 4 s.'),
      G.note('GRAINEX-002', 'Engine. With too few troughs between stt and end CDP stops with “Insufficient valid troughs” or “INSUFFICIENT PEAKS IN THE FILE AREA SPECIFIED”; lower trof or widen the area.')]
  });
})();
