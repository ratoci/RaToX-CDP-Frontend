// PSOW IMPOSE · definition for cdp-lib
// CDP: psow impose infile1 infile2 outfile pitch-brkpnt-data depth wsize gate   (the usage text says “psow synth”, PSOW-019)
// "DDdd". Ranges (setup_psow_param_ranges_and_defaults): depth 0–1 (1), wsize 1–200 ms (50), gate −96 to 0 dB (−60).
// psow.c case PSOW_IMPOSE: the grains of infile1 (its pitch trace) give their envelopes to infile2, which is first
// normalised with an envelope of wsize ms (levels below gate count as silence). The loop is SYNTH's: the output is early by
// the first grain start of infile1 (PSOW-014), and it stops at the last grain start of infile1 within infile2's length.
(function () {
  const P = window.PSOW_COMMON;
  CDP.process({
    key: 'psowimpose', ...PSOW_CMD('psow', 'impose'), title: 'PSOW IMPOSE', processId: 'cdp.psow.impose',
    paths: P.paths('IMPOSE', 'psow impose'), manual: 'psowimpose', dataPanel: true, mono: true, timeline: P.timeline,
    intro: 'Imposes the vocal grains of the first sound on the second: the grain envelopes of infile1 shape infile2. depth sets how strongly. Only infile1 needs a pitch trace.',
    params: [
      {id: 'depth', native: 'depth', type: 'curve', desc: 'Depth of the grain envelopes on infile2', range: [0, 1], rangeText: '0–1', init: 1, view: [0, 1]},
      {id: 'wsize', native: 'wsize', type: 'number', desc: 'Window for the envelope of infile2 (normalisation)', unit: 'ms', range: [1, 200], rangeText: '1–200 ms', init: 50},
      {id: 'gate', native: 'gate', type: 'number', desc: 'Level in infile2 taken as silence', unit: 'dB', range: [-96, 0], rangeText: '−96 to 0 dB', init: -60}],
    modules: [{use: 'labelledSources', roles: ['Vocal sound: grains (infile1)', 'Sound to shape (infile2)'], swap: true, title: 'Sounds',
      check: list => CDP.util.parseWave(list[1].bytes).channels !== 1 ? 'infile2 must be mono.' : ''},
      ...P.modules({
        chunks: (cuts, c) => P.grains(cuts),
        help: 'Grains of infile1 found by CDP with the pitch trace above; each gives its envelope to infile2. Drag to pan; Ctrl-wheel zooms.',
        // Predicted output: the grains of the first sound that start inside the second.
        predict: (list, c) => {
          const r = c.source.rate, two = P.second(c); if (!two) return {segments: [], caption: 'Load infile2.'};
          const N2 = two.samples.length, s0 = list.length ? list[0].b : 0, segments = [];
          list.forEach((g, i) => { if (i && g.b <= N2) segments.push({t0: (g.a - s0) / r, t1: (g.b - s0) / r, chunk: i}); });
          if (segments.length) segments[0].t0 = 0;
          const end = segments.length ? segments.at(-1).t1 : 0;
          return {segments, caption: 'Output about ' + Number(end.toFixed(4)) + ' s: CDP writes everything ' + P.secs(c, s0) + ' early (the first grain start of infile1) and stops at the last grain start within infile2 (' + Number((N2 / r).toFixed(4)) + ' s).'};
        }})],
    argv: ['@module:pitchTrace', 'depth', 'wsize', 'gate'],
    notes: [...P.NOTES,
      P.note('PSOW-019', 'Documentation. The usage text for IMPOSE gives the command as “psow synth infile1 infile2 …”; the command is psow impose.'),
      P.note('PSOW-014', 'Engine. IMPOSE uses SYNTH’s loop: the output is early by the first grain start of infile1 and ends at the last grain start (within the length of infile2). The predicted length matched CDP within one sample.')]
  });
})();
