// SFEDIT CUT · definition for cdp-lib
// CDP: sfedit cut mode infile outfile start end [-wsplice]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. Ranges (cdp2k/tklib1.c, EDIT_CUT): start and end 0 to the source
// length in the mode's unit; splice 0–5000 ms (EDIT_SPLICEMAX), default 15. Types "dd" in mode 1, "ii" in modes 2–3.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditcut', ...SFEDIT_CMD('sfedit', 'cut'), title: 'SFEDIT CUT', processId: 'cdp.sfedit.cut',
    paths: S.paths('CUT', 'sfedit cut'), manual: 'sfeditcut', output: '-f', dataPanel: true,
    intro: 'Keeps the part of the source between start and end. The splice window shapes both ends of the cut.',
    modes: S.UNIT_MODES,
    params: [...S.time('start', 'start', 'Start of the segment to keep', .2), ...S.time('end', 'end', 'End of the segment to keep', 1), S.splice()],
    markers: [S.marker('start', 'Start'), S.marker('end', 'End')],
    argv: m => [S.tid('start', m), S.tid('end', m), 'splice'],
    check(s, c) {
      const a = S.secondsOf(s, c, 'start'), b = S.secondsOf(s, c, 'end');
      if (b <= a) return 'The end must be after the start.';
      if (s.splice / 1000 * 2 > b - a + 1e-9) return 'The splice window is applied at both ends: it must be at most half the segment (' + +((b - a) * 500).toFixed(1) + ' ms).';
      return '';
    },
    notes: [S.note('SFEDIT-001', 'Modes 2 and 3: sample counts are rounded to whole frames (multiples of the channel count in mode 2).')]
  });
})();
