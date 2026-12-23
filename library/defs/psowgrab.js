// PSOW GRAB · definition for cdp-lib
// CDP: psow grab infile outfile pitch-brkpnt-data time dur segcnt density spectrans rand gain
// psow.c reads the parameters in this order ("DddiDDDd": PS_TIME 1, PS_DUR 2, PS_SEGS 3, PS_DENS 4, PS_TRNS 5, PS_RAND 6,
// PS_GAIN 7); the usage text and the manual name spectrans before density (PSOW-007). Ranges (setup_psow_param_ranges_and_defaults):
// time 0–duration (duration/2), dur 0–32767 (1; 0 grabs one chunk), segcnt 1–256 (1), density 0.001–100 (1),
// spectrans 0.125–8 as a ratio (1), rand 0–1 (0), gain 0–1 (1, not 0).
// case PSOW_FREEZE: the chunk starts at the last grain start at or before time and holds segcnt grains (to the end of
// the file if it reaches it). It is written at 0, then every round(chunk length ÷ density) samples until dur; density,
// spectrans and rand are read at the output time. spectrans resamples the chunk (the spectrum moves, the step does not).
(function () {
  const P = window.PSOW_COMMON;
  // The chunk at the chosen time, or null when it goes past the last grain.
  function grab(cuts, c) {
    const s = Math.round(c.state.time * c.source.rate), n = P.grainAt(cuts, s), j = c.state.segcnt, N = c.source.samples.length;
    if (n < 0 || n + j > cuts.length) return null;
    return {a: cuts[n], b: n + j === cuts.length ? N : cuts[n + j], n};
  }
  // Positions of the copies in the output (psow.c, without the randomisation CDP always adds: PSOW-008).
  function copies(ch, c) {
    const r = c.source.rate, len = ch.b - ch.a, max = c.state.single ? 0 : Math.round(c.curves.duration * r), out = [];
    let here = 0;
    for (let guard = 0; guard < 200000; guard++) {
      const t = here / r, inc = c.curves.valueAt('spectrans', t), written = Math.abs(inc - 1) < 1e-6 ? len : 1 + Math.ceil(len / inc);
      out.push({at: here, len: written});
      if (max === 0) break;
      const step = Math.max(1, Math.round(len / c.curves.valueAt('density', t)));
      here += step; if (here >= max) break;
    }
    return out;
  }
  CDP.process({
    key: 'psowgrab', ...PSOW_CMD('psow', 'grab'), title: 'PSOW GRAB', processId: 'cdp.psow.grab',
    paths: P.paths('GRAB', 'psow grab'), manual: 'psowgrab', dataPanel: true, mono: true,
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [.001, 32767], rangeText: '0–32767 s; 0 with “One chunk only”', init: 1},
    intro: 'Takes one chunk of segcnt pitch-synchronous grains at the given time and builds a new sound from copies of it. density sets how often the copies follow each other (which sets the pitch); spectrans moves the spectrum without moving the pitch. With “One chunk only” CDP writes the chunk once (dur 0), the input PSOW INTERP expects.',
    groups: {musical: {'Copies': ['density', 'rand'], 'Spectrum': ['spectrans']}},
    params: [
      {id: 'time', native: 'time', type: 'number', desc: 'Time of the grain to grab', unit: 's', range: [0, d => d], rangeText: '0 to source duration; click the waveform', init: d => d / 2},
      {id: 'single', type: 'switch', desc: 'One chunk only (writes dur 0)'},
      P.segcnt(256),
      {id: 'density', native: 'density', type: 'curve', desc: 'Copies per chunk length', range: [.001, 100], rangeText: '0.001–100; 1 = end to end, 2 = overlapping by half (an octave up), 0.5 = a gap as long as the chunk', init: 1, view: [.25, 4]},
      {id: 'spectrans', native: 'spectrans', type: 'curve', desc: 'Spectrum transposition, as a ratio', range: [.125, 8], rangeText: '0.125–8 (ratio; 2 = an octave up)', init: 1, view: [.5, 2]},
      {id: 'rand', native: 'rand', type: 'curve', desc: 'Randomisation of the copy positions', range: [0, 1], rangeText: '0–1', init: 0, view: [0, 1]},
      {id: 'gain', common: 'gain', native: 'gain', type: 'number', desc: 'Gain', range: [0, 1], rangeText: 'above 0, up to 1', init: 1}],
    markers: [P.marker('time', 'time')],
    modules: P.modules({
      chunks: (cuts, c) => { const g = grab(cuts, c); return g ? [{a: g.a, b: g.b, label: 'grabbed'}] : []; },
      select: list => list.length ? 0 : null,
      check: (cuts, c) => {
        const s = Math.round(c.state.time * c.source.rate), n = P.grainAt(cuts, s);
        if (n < 0) return 'time is before the first grain CDP finds (' + P.secs(c, cuts[0]) + '). There psow.c reads a grain start from before its list; choose a later time.';
        if (n + c.state.segcnt > cuts.length) return 'There are only ' + (cuts.length - n) + ' grains from the grain at time to the end of the sound; lower segcnt or choose an earlier time.';
        return '';
      },
      // Predicted output: the copies of the grabbed chunk.
      predict: (list, c) => {
        if (!list.length) return {segments: [], caption: ''};
        const r = c.source.rate, cs = copies(list[0], c), end = Math.max(...cs.map(x => x.at + x.len));
        return {segments: cs.map(x => ({t0: x.at / r, t1: (x.at + x.len) / r, chunk: 0})),
          caption: c.state.single ? 'Output: the chunk once, ' + (list[0].b - list[0].a) + ' samples.' :
            'Output about ' + Number((end / r).toFixed(4)) + ' s: ' + cs.length + ' copies of the ' + (list[0].b - list[0].a) + '-sample chunk. CDP moves every step at random by up to half its length even with rand 0, so the real positions differ.'};
      }}),
    argv: ['@module:pitchTrace', 'time', '@duration', 'segcnt', 'density', 'spectrans', 'rand', 'gain'],
    transformCommand: (cmd, c) => { if (c.state.single) cmd.argv[5] = '0'; return cmd; },
    check: s => s.gain <= 0 ? 'gain must be above 0 (CDP: “ZERO output gain specified”).' : '',
    notes: [...P.NOTES,
      P.note('PSOW-007', 'Documentation. The usage text and the manual give the order “spectrans density”; psow.c reads density as the fourth number and spectrans as the fifth, as the manual’s own examples write them. The manual also swaps the two ranges, and spectrans is a ratio (0.125–8, 1 = no change), not semitones. The page writes CDP’s order.'),
      P.note('PSOW-008', 'Engine. GRAB shares a check with SUSTAIN that converts SUSTAIN’s transposition from semitones to a ratio. In GRAB that slot holds rand, so rand becomes 2^(rand/12): 1 for rand 0, 1.06 for rand 1. Every render therefore moves each copy at random by up to half a step, and two renders with the same settings differ.'),
      P.note('PSOW-011', 'Engine. A time before the first grain start makes psow.c read the grain before the start of its list. The page asks for a later time.'),
      P.note('GRAB', 'CDP reads density, spectrans and rand at the output time, so their curves run on the output timeline (0 to dur). If the copies overlap and the sum goes above full scale, CDP says so after the render (“Output overloaded: set gain to …”).')]
  });
})();
