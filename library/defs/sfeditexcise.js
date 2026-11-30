// SFEDIT EXCISE · definition for cdp-lib
// CDP: sfedit excise mode infile outfile start end [-wsplice]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count (the usage text lists only 1 and 2; CDP accepts 3, EDIT_EXCISE
// maxmode 3 in cdp2k/tklib1.c). start and end 0 to the source length; splice 0–5000 ms, default 15.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditexcise', ...SFEDIT_CMD('sfedit', 'excise'), title: 'SFEDIT EXCISE', processId: 'cdp.sfedit.excise',
    paths: S.paths('EXCISE', 'sfedit excise'), manual: 'sfeditexcise', output: '-f', dataPanel: true,
    intro: 'Removes the part of the source between start and end and joins the remaining parts with a splice.',
    modes: S.UNIT_MODES,
    params: [...S.time('start', 'start', 'Start of the part to remove', .5), ...S.time('end', 'end', 'End of the part to remove', 1), S.splice()],
    markers: [S.marker('start', 'Start'), S.marker('end', 'End')],
    argv: m => [S.tid('start', m), S.tid('end', m), 'splice'],
    check: (s, c) => S.secondsOf(s, c, 'end') <= S.secondsOf(s, c, 'start') ? 'The end must be after the start.' : '',
    notes: [S.note('SFEDIT-002', 'Documentation. The usage text lists modes 1 and 2 only; CDP8 also accepts mode 3 (grouped-sample count), as the manual says.')]
  });
})();
