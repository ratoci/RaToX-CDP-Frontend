// SFEDIT ZCUT · definition for cdp-lib
// CDP: sfedit zcut mode infile outfile start end   (mono only; cuts at the nearest zero crossings, no splices)
// Modes: 1 seconds, 2 sample count. The manual lists a mode 3; CDP8 has two modes (EDIT_ZCUT maxmode 2, cdp2k/tklib1.c).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditzcut', ...SFEDIT_CMD('sfedit', 'zcut'), title: 'SFEDIT ZCUT', processId: 'cdp.sfedit.zcut',
    paths: S.paths('ZCUT', 'sfedit zcut'), manual: 'sfeditzcut', output: '-f', dataPanel: true,
    intro: 'Keeps the part of a mono source between start and end, cutting at the nearest zero crossings instead of splicing.',
    modes: S.UNIT_MODES.slice(0, 2),
    params: [...S.time('start', 'start', 'Start of the segment to keep (approximate)', .2, {modes: [1, 2]}), ...S.time('end', 'end', 'End of the segment to keep (approximate)', 1, {modes: [1, 2]})],
    markers: [S.marker('start', 'Start'), S.marker('end', 'End')],
    argv: m => [S.tid('start', m), S.tid('end', m)],
    sourceCheck: S.mono,
    check: (s, c) => S.secondsOf(s, c, 'end') <= S.secondsOf(s, c, 'start') ? 'The end must be after the start.' : '',
    notes: [S.note('SFEDIT-003', 'Documentation. The manual lists three modes for ZCUT; CDP8 has two (seconds and sample count), as its usage text says.')]
  });
})();
