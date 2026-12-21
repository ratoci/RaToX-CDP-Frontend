// MIXSWARP: tklib1.c Q bounds; parstruct.c mode 3–6 two doubles, mode 8 one integer.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE, bands = [3, 4, 5, 6], rangeModes = [1, 2, ...bands];
  const pan = (id, desc, init, modes, native = 'Q') => ({id, native, desc, type: 'number', range: [-1, 1],
    rangeText: '−1 left to 1 right; 0 centre', init, modes, value: s => CDP.util.cdpNumber(s[id])});
  CDP.process(R.page('SPACEWARP', {
    intro: 'Changes the spatial distribution of selected sound lines. The amber band in Pan view marks the requested position range; in mode 8 click a block to choose the sound line to invert.',
    modes: [
      {label: 'All selected sounds at one position'}, {label: 'Narrow spatial spread'}, {label: 'Sequence leftwards'},
      {label: 'Sequence rightwards'}, {label: 'Random positions'}, {label: 'Random positions alternating halves'},
      {label: 'Invert alternate lines'}, {label: 'Invert one line'}
    ],
    modules: R.modules({lines: (s, mode) => rangeModes.includes(mode), lineTarget: (s, mode) => mode === 8 ? 'line' : null,
      panBand: (s, mode) => bands.includes(mode) ? [s.q1, s.q2] : mode === 1 ? [s.position, s.position] : null}),
    params: [
      pan('position', 'Position', 0, [1]),
      {id: 'narrow', native: 'Q', desc: 'Spread multiplier', type: 'number', range: [0, 1], rangeText: '0–1; 0 = centre, 1 = unchanged', init: .5, modes: [2], value: s => CDP.util.cdpNumber(s.narrow)},
      pan('q1', 'First position boundary', -1, bands, 'Q1'), pan('q2', 'Second position boundary', 1, bands, 'Q2'),
      {id: 'line', native: 'Q', desc: 'Sound line to invert', type: 'integer', range: [1, R.maxLine],
        rangeText: '1 to active sound-line count; select a block', init: 1, modes: [8]},
      ...R.lines(rangeModes)
    ],
    argv: mode => ['@module:maquette', '@out', ...({1: ['position'], 2: ['narrow'], 3: ['q1', 'q2'], 4: ['q1', 'q2'],
      5: ['q1', 'q2'], 6: ['q1', 'q2'], 7: [], 8: ['line']}[mode]), 'start', 'end'],
    check(s, ctx) {
      const m = ctx.module('maquette'); if (m.problem()) return '';
      if (rangeModes.includes(ctx.mode)) {
        const issue = R.rangeProblem(s); if (issue) return issue;
      }
      if ([3, 4].includes(ctx.mode)) {
        const times = R.selected(m, s).map(e => e.time);
        if (times.length && Math.max(...times) - Math.min(...times) <= .000002)
          return 'SPACEWARP modes 3–4 need selected sounds with different entry times.';
      }
      return '';
    },
    notes: [
      S.note('SUBMIX-017', 'Usage omission (ap_mix.c usage2; parstruct.c MIXSWARP). Mode 3 reads two pan boundaries, Q1 and Q2, as modes 4–6 do. Verified with −1 and 1.'),
      S.note('Position range', 'The native boundaries are −1 through 1 inclusive; CDP sorts Q1 and Q2 internally. Narrowing multiplies the positions by Q, including zero and one. Coincident stereo channel positions in modes 1 and 3–6 do not change the file’s channel count.'),
      S.note('Time and inversion', 'Modes 3–4 use absolute entry time within the selected range to sequence positions, not line number. Modes 7 and 8 invert existing pan words, including mono pan words; short lines without pan words remain unchanged. No -s/-e in modes 7–8.')
    ]
  }));
})();
