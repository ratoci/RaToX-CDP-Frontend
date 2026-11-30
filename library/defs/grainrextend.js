// GRAIN R_EXTEND · definition for cdp-lib
// CDP: grain r_extend 1 inf outf stt end te get pr rep asc psc rit reg [-s] [-e]
//      grain r_extend 2 inf outf gate usz te get pr rep asc psc skp rit reg [-s] [-e]
//      grain r_extend 3 inf outf stt end get pr       (writes outf, outf1, outf2 …: start, each unit, end)
// Order: CDP reads the parameters in the order of cdp2k/parstruct.c (RRRR_EXTEND "dddidiDD0DD", "dddidiDDiDD",
// "dd0id"): get comes BEFORE pr and rep, unlike the usage text (R_EXTEND-001).
// Ranges (cdp2k/tklib1.c): stt, end 0–duration; gate 0–1 (0); usz 15–1000 ms (15); te 1–32767 (2); get 2–100 (3);
// pr 0–4 octaves (1); rep 1–32767 (2); asc 0–1 (0); psc 0–24 semitones (0); skp 0–8 (0); rit 1–100 (1); reg 0–1 (0).
// rit and reg breakpoint times are counted from the start of the iterated segment, not source times.
(function () {
  const G = window.GRAIN_COMMON;
  const marker = (id, label) => ({id, label, modes: [1, 3], get: s => s[id], set: (s, t, c) => { s[id] = Math.round(Math.max(0, Math.min(t, c.source.d)) * 1e4) / 1e4; }, scale: (s, k) => { s[id] *= k; }});
  CDP.process({
    key: 'grainrextend', ...GRAIN_CMD('grain', 'r_extend'), title: 'GRAIN R_EXTEND', processId: 'cdp.grain.r_extend',
    paths: G.paths('R_EXTEND', 'grain r_extend'), manual: 'grainrextend', dataPanel: true,
    timeline: {init: 2, range: [.01, 32767], label: () => 'Curve span from the start of the iterated segment (s)'},
    intro: 'Extends an iterative sound (a rolled “rrr”, a rattle) by cutting the iterated part into its units and replaying them in a random order with small variations. Mode 1: you mark the iterated part; mode 2: CDP looks for it; mode 3: CDP cuts the sound into its start, each unit and its end.',
    modes: [{label: 'Extend a marked iterated part'}, {label: 'Find the iterated part and extend it'}, {label: 'Cut into start, units and end (several files)'}],
    markers: [marker('stt', 'stt'), marker('end', 'end')],
    outPattern: m => m === 3 ? '^out\\d*\\.wav$' : undefined,
    params: [
      {id: 'stt', native: 'stt', type: 'number', desc: 'Start of the iterated part', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => Math.min(.3, d / 4), modes: [1, 3]},
      {id: 'end', native: 'end', type: 'number', desc: 'End of the iterated part', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => d * .75, modes: [1, 3]},
      {id: 'gate', native: 'gate', type: 'number', desc: 'Level the envelope must pass to count as a unit', range: [0, 1], rangeText: '0–1', init: .1, modes: [2]},
      {id: 'usz', native: 'usz', type: 'number', desc: 'Size of the unit searched for (R_EXTEND-002)', unit: 'ms', range: [15, 1000], rangeText: '15–1000 ms', init: 15, modes: [2]},
      {id: 'te', native: 'te', type: 'number', desc: 'Time-stretch of the iterated part', range: [1, 32767], rangeText: '1–32767', init: 2, modes: [1, 2]},
      {id: 'get', native: 'get', type: 'integer', desc: 'Expected number of units (mode 2: at least)', range: [2, 100], rangeText: '2–100', init: 3},
      {id: 'pr', native: 'pr', type: 'number', desc: 'Pitch range of the iteration (rate of the units)', unit: 'octaves', range: [0, 4], rangeText: '0–4 octaves', init: 1},
      {id: 'rep', native: 'rep', type: 'integer', desc: 'Copies of a unit allowed next to each other', range: [1, 32767], rangeText: '1–32767', init: 2, modes: [1, 2]},
      {id: 'asc', native: 'asc', type: 'curve', desc: 'Random level reduction of each unit', range: [0, 1], rangeText: '0–1: level × random 1 to 1 − asc', init: 0, modes: [1, 2]},
      {id: 'psc', native: 'psc', type: 'curve', desc: 'Random transposition of each unit', unit: 'semitones', range: [0, 24], rangeText: '0–24: ± up to this many semitones', init: 0, view: [0, 12], modes: [1, 2]},
      {id: 'skp', native: 'skp', type: 'integer', desc: 'Units found to skip before processing', range: [0, 8], rangeText: '0–8', init: 0, modes: [2]},
      {id: 'rit', native: 'rit', type: 'curve', desc: 'Slowing of the unit rate (silence inserted)', range: [1, 100], rangeText: '1–100; 1 = no slowing', init: 1, view: [1, 4], modes: [1, 2]},
      {id: 'reg', native: 'reg', type: 'curve', desc: 'Regularity of the slowed rate', range: [0, 1], rangeText: '0–1; 1 = regular', init: 0, modes: [1, 2]},
      {id: 'nostart', flag: '-s', type: 'switch', desc: 'Leave out the sound before the iterated part', modes: [1, 2]},
      {id: 'noend', flag: '-e', type: 'switch', desc: 'Leave out the sound after the iterated part', modes: [1, 2]}],
    modules: [{use: 'numberedWavs', label: 'Part', modes: [3]}],
    argv: m => ({1: ['stt', 'end', 'te', 'get', 'pr', 'rep', 'asc', 'psc', 'rit', 'reg', 'nostart', 'noend'],
      2: ['gate', 'usz', 'te', 'get', 'pr', 'rep', 'asc', 'psc', 'skp', 'rit', 'reg', 'nostart', 'noend'], 3: ['stt', 'end', 'get', 'pr']}[m]),
    check: (s, c) => c.mode !== 2 && s.end <= s.stt ? 'The end of the iterated part must come after its start.' : '',
    notes: [
      G.note('R_EXTEND-001', 'Documentation. The usage text gives the order “te pr rep get”; CDP reads “te get pr rep” (in mode 3: “stt end get pr”). A get value in the third place is refused as out of range 2–100. The page sends CDP’s order. The manual’s usage (with -x, “at T”, “by”) does not match CDP8 at all.'),
      G.note('R_EXTEND-002', 'Engine. In mode 2 the unit size usz does not change the search: CDP traces the envelope with a fixed window of about 5 ms (ap_grain.c, RRR_WSIZENU; 256 samples, 5.8 ms, at 44.1 kHz) and accepts only peaks 3 to 5 windows wide, so it finds units about 17 to 29 ms apart at 44.1 kHz (35 to 57 per second). Slower iterations give “NO ITERATIVE LOCATION FOUND”; use mode 1 for them.'),
      G.note('R_EXTEND-003', 'Documentation. The usage text says rit values other than 1 must be in a breakpoint file; CDP also accepts a fixed value.')]
  });
})();
