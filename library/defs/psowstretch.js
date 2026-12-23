// PSOW STRETCH · definition for cdp-lib
// CDP: psow stretch infile outfile pitch-brkpnt-data timestretch segcnt
// timestretch "D" 0.1–10 (default 1), segcnt "i" 1–256 (psow.c setup_psow_param_ranges_and_defaults). Mono only.
// Each chunk keeps its length and starts at (its source start × timestretch read at that time); overlaps are summed and the
// whole output is normalised if it exceeds full scale (psow.c psoa_weird, case PSOW_STRETCH).
(function () {
  const P = window.PSOW_COMMON;
  const pos = (c, ch) => Math.round(ch.a * P.at(c, 'tstretch', ch.a));
  CDP.process({
    key: 'psowstretch', ...PSOW_CMD('psow', 'stretch'), title: 'PSOW STRETCH', processId: 'cdp.psow.stretch',
    paths: P.paths('STRETCH', 'psow stretch'), manual: 'psowstretch', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Moves the pitch-synchronous grains apart (timestretch above 1) or together (below 1) without stretching the grains themselves, so the pitch follows the grain rate while the vowel colour stays. Chunks of segcnt grains move as one block.',
    params: [
      {id: 'tstretch', native: 'timestretch', type: 'curve', desc: 'Time-stretch of the chunk positions', range: [.1, 10], rangeText: '0.1–10; 2 doubles the time between chunks', init: 2, view: [.1, 4]},
      P.segcnt(256)],
    modules: P.modules({
      chunks: (cuts, c) => P.chunks(cuts, c.state.segcnt).map(ch => ({...ch, label: '→' + P.secs(c, pos(c, ch))})),
      // Predicted output: the chunks at their stretched positions, with a note when they overlap.
      predict: (list, c) => {
        const segments = list.map(ch => ({t0: pos(c, ch) / c.source.rate, t1: (pos(c, ch) + ch.b - ch.a) / c.source.rate, chunk: ch.i}));
        const overlap = segments.some((s, i) => i && s.t0 < segments[i - 1].t1);
        return {segments, caption: 'Output ' + Number(Math.max(...segments.map(s => s.t1)).toFixed(4)) + ' s, ' + list.length + ' chunks. ' + (overlap ? 'Chunks overlap here: CDP sums them and normalises the output if it exceeds full scale.' : 'Gaps between chunks are silent.') + ' CDP then removes very short events and smooths bad grain edges, which this view does not show.'};
      }}),
    argv: ['@module:pitchTrace', 'tstretch', 'segcnt'],
    notes: [...P.NOTES,
      P.note('PSOW-004', 'Engine. A time-varying timestretch is not accumulated: each chunk is placed at its source start time × the timestretch value at that time (psow.c: opos = here × param). A falling curve can therefore place a later chunk before an earlier one. The Predicted output follows CDP’s rule.')]
  });
})();
