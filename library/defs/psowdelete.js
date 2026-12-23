// PSOW DELETE · definition for cdp-lib
// CDP: psow delete infile outfile pitch-brkpnt-data propkeep segcnt
// propkeep "I" 2–20 (default 2; 2 keeps 1 chunk in 2), segcnt "i" 1–256 (psow.c setup_psow_param_ranges_and_defaults). Mono only.
// psow.c case PSOW_DEL: the first kept chunk runs from 0 to cut j (j = segcnt); then it skips (propkeep − 1) × j grains,
// with propkeep read at the start of the chunk just written, keeps the next j grains, and so on. The rest is dropped.
(function () {
  const P = window.PSOW_COMMON;
  // Kept and skipped chunks, computed with the same steps as CDP.
  function plan(cuts, c) {
    const j = c.state.segcnt, out = []; let here = 0, end = 0;
    for (let n = j; n < cuts.length; n += j) {
      out.push({a: here, b: cuts[n], kept: true, label: 'kept'}); end = cuts[n];
      const k = Math.round(P.at(c, 'propkeep', here)), skip = n + (k - 1) * j;
      if (skip >= cuts.length) break;
      out.push({a: cuts[n], b: cuts[skip], kept: false, label: 'deleted'}); end = cuts[skip];
      n = skip; here = cuts[skip];
    }
    const total = Math.round(c.source.d * c.source.rate);
    if (end < total) out.push({a: end, b: total, kept: false, label: 'dropped'});
    return out;
  }
  CDP.process({
    key: 'psowdelete', ...PSOW_CMD('psow', 'delete'), title: 'PSOW DELETE', processId: 'cdp.psow.delete',
    paths: P.paths('DELETE', 'psow delete'), manual: 'psowdelete', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Shortens the sound by keeping one chunk of segcnt grains in every propkeep chunks and joining the kept chunks. Pitch and vowel colour stay. The FOF map shades the deleted chunks.',
    params: [
      {id: 'propkeep', native: 'propkeep', type: 'curve', integer: true, desc: 'Keep 1 chunk in every', range: [2, 20], rangeText: '2–20, whole numbers; 3 keeps 1 chunk in 3', init: 2, view: [2, 20]},
      P.segcnt(256)],
    modules: P.modules({
      chunks: (cuts, c) => plan(cuts, c),
      // Predicted output: the kept chunks joined together.
      predict: (list, c) => {
        const segments = []; let t = 0;
        for (const ch of list) if (ch.kept) { const len = (ch.b - ch.a) / c.source.rate; segments.push({t0: t, t1: t + len, chunk: ch.i}); t += len; }
        return {segments, caption: 'Output ' + Number(t.toFixed(4)) + ' s from ' + segments.length + ' kept chunks. CDP then removes very short events and smooths bad grain edges, which this view does not show.'};
      }}),
    argv: ['@module:pitchTrace', 'propkeep', 'segcnt'],
    notes: [...P.NOTES,
      P.note('PSOW-005', 'Documentation. The usage text gives the command as “psow del”; CDP accepts only “psow delete”, as the manual has it.')]
  });
})();
