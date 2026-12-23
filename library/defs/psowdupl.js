// PSOW DUPL · definition for cdp-lib
// CDP: psow dupl infile outfile pitch-brkpnt-data repeat-cnt segcnt
// repeat-cnt "I" 2–256 (default 2), segcnt "i" 1–256 (psow.c setup_psow_param_ranges_and_defaults). Mono only.
// Each chunk is written repeat-cnt times in a row; repeat-cnt is read at the chunk's source start (psow.c case PSOW_DUPL).
(function () {
  const P = window.PSOW_COMMON;
  const reps = (c, ch) => Math.round(P.at(c, 'repeats', ch.a));
  CDP.process({
    key: 'psowdupl', ...PSOW_CMD('psow', 'dupl'), title: 'PSOW DUPL', processId: 'cdp.psow.dupl',
    paths: P.paths('DUPL', 'psow dupl'), manual: 'psowdupl', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Lengthens the sound by writing each chunk of segcnt pitch-synchronous grains several times in a row. The pitch and the vowel colour stay; with segcnt 1 the result is as smooth as this process allows.',
    params: [
      {id: 'repeats', native: 'repeat-cnt', type: 'curve', integer: true, desc: 'Times each chunk is written', range: [2, 256], rangeText: '2–256, whole numbers', init: 2, view: [2, 16]},
      P.segcnt(256)],
    modules: P.modules({
      chunks: (cuts, c) => P.chunks(cuts, c.state.segcnt).map(ch => ({...ch, label: '×' + reps(c, ch)})),
      // Predicted output: each chunk repeated.
      predict: (list, c) => {
        const segments = []; let t = 0;
        for (const ch of list) { const len = (ch.b - ch.a) / c.source.rate; for (let k = 0; k < reps(c, ch); k++) { segments.push({t0: t, t1: t + len, chunk: ch.i}); t += len; } }
        return {segments, caption: 'Output ' + Number(t.toFixed(4)) + ' s: ' + list.length + ' chunks, ' + segments.length + ' copies in a row. CDP then removes very short events and smooths bad grain edges, which this view does not show.'};
      }}),
    argv: ['@module:pitchTrace', 'repeats', 'segcnt'],
    notes: [...P.NOTES]
  });
})();
