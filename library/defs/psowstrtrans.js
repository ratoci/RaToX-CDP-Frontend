// PSOW STRTRANS · definition for cdp-lib
// CDP: psow strtrans infile outfile pitch-brkpnt-data timestretch segcnt trans
// timestretch "D" 1–10 (default 1), segcnt "i" 1–32767, trans "D" −24 to +24 semitones (psow.c setup_psow_param_ranges_and_defaults).
// psow.c case PSOW_STRFILL: chunks are placed as in STRETCH (start × timestretch); the gap to the next chunk's position is
// filled with copies of the chunk, each starting chunk length ÷ 2^(trans/12) after the previous one, so positive trans
// overlaps the copies (higher pitch) and negative trans spaces them. timestretch is read at both chunk ends, trans at the end.
(function () {
  const P = window.PSOW_COMMON;
  // Output positions of the copies of one chunk.
  function copies(c, ch) {
    const op = Math.round(ch.a * P.at(c, 'tstretch', ch.a)), next = Math.round(ch.b * P.at(c, 'tstretch', ch.b));
    const step = (ch.b - ch.a) / 2 ** (P.at(c, 'trans', ch.b) / 12), list = [];
    for (let sum = 0, place = op; sum < next - op; sum += step, place += step) list.push(Math.round(place));
    return list;
  }
  CDP.process({
    key: 'psowstrtrans', ...PSOW_CMD('psow', 'strtrans'), title: 'PSOW STRTRANS', processId: 'cdp.psow.strtrans',
    paths: P.paths('STRTRANS', 'psow strtrans'), manual: 'psowstrtrans', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Stretches the sound by placing the chunks further apart and filling each gap with copies of the chunk. trans sets how closely the copies follow each other, which shifts the pitch without changing the vowel; the two settings interact.',
    groups: {musical: {'Placement': ['tstretch'], 'Pitch': ['trans']}},
    params: [
      {id: 'tstretch', native: 'timestretch', type: 'curve', desc: 'Time-stretch of the chunk positions', range: [1, 10], rangeText: '1–10', init: 2, view: [1, 4]},
      P.segcnt(32767),
      {id: 'trans', native: 'trans', type: 'curve', desc: 'Transposition by the overlap of the copies', unit: 'semitones', range: [-24, 24], rangeText: '−24 to +24 semitones', init: 0, pitch: 'st', view: [-12, 12]}],
    modules: P.modules({
      chunks: (cuts, c) => P.chunks(cuts, c.state.segcnt).map(ch => ({...ch, label: '×' + copies(c, ch).length})),
      // Predicted output. Counts the chunks that get no copy.
      predict: (list, c) => {
        const segments = [], r = c.source.rate;
        for (const ch of list) for (const o of copies(c, ch)) segments.push({t0: o / r, t1: (o + ch.b - ch.a) / r, chunk: ch.i});
        const dropped = list.filter(ch => !copies(c, ch).length).length;
        return {segments, caption: 'Output ' + Number(Math.max(0, ...segments.map(s => s.t1)).toFixed(4)) + ' s: ' + segments.length + ' copies of ' + list.length + ' chunks.' + (dropped ? ' ' + dropped + ' chunks get no copy (their gap is zero or negative).' : '') + ' Overlapping copies are summed; psow.c has no normalising pass for STRTRANS. CDP then removes very short events and smooths bad grain edges, which this view does not show.'};
      }}),
    argv: ['@module:pitchTrace', 'tstretch', 'segcnt', 'trans'],
    notes: [...P.NOTES,
      P.note('PSOW-004', 'Engine. A time-varying timestretch is not accumulated: each chunk is placed at its source start time × the timestretch value at that time (psow.c: opos = here × param). The Predicted output follows CDP’s rule.'),
      P.note('PSOW-006', 'Documentation. The usage text and the manual say trans “interacts with timestretch in unpredictable ways”. In psow.c the interaction is fixed: the number of copies is the gap to the next chunk position divided by (chunk length ÷ 2^(trans/12)), rounded up. The Predicted output computes it.')]
  });
})();
