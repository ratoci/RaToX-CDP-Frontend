// MIXTWARP: tklib1.c range Q 0–1 (6), ±BIG_TIME (7–8), 0–BIG_TIME (9–16); BIG_TIME=32767.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE, lineModes = Array.from({length: 15}, (_, i) => i + 2);
  const q = (id, desc, mode, range, rangeText, init, unit) => ({id, native: 'Q', desc, type: 'number', range, rangeText, init, unit,
    modes: [mode], value: s => CDP.util.cdpNumber(s[id])});
  const qIds = ['scatter', 'shift', 'add', 'fixed', 'createAdd', 'createMul', 'createExp', 'enlarge', 'enlargeAdd', 'enlargeMul', 'enlargeExp'];
  CDP.process(R.page('TIMEWARP', {
    intro: 'Changes the timing pattern of the mixfile. Select active sound lines for a partial warp; mode 1 sorts the whole mixfile by time.',
    modes: [
      {label: 'Sort by entry time'}, {label: 'Reverse timing pattern'}, {label: 'Reverse timing pattern and names'},
      {label: 'Freeze gaps at first gap'}, {label: 'Freeze gaps and names'}, {label: 'Scatter entry times'},
      {label: 'Shift selected entry times'}, {label: 'Add to each gap'}, {label: 'Create constant gaps'},
      {label: 'Create gaps with arithmetic increments'}, {label: 'Create gaps with linear multipliers'}, {label: 'Create gaps with exponential multipliers'},
      {label: 'Multiply each gap'}, {label: 'Enlarge gaps with arithmetic increments'}, {label: 'Enlarge gaps with linear multipliers'},
      {label: 'Enlarge gaps with exponential multipliers'}
    ],
    modules: R.modules({lines: (s, mode) => mode !== 1}),
    params: [
      q('scatter', 'Time scatter', 6, [0, 1], '0–1, fraction of adjacent gaps', .5),
      q('shift', 'Shift time', 7, [-32767, 32767], '−32767 to 32767 s', 0, 's'),
      q('add', 'Add to gaps', 8, [-32767, 32767], '−32767 to 32767 s', .1, 's'),
      q('fixed', 'Constant entry gap', 9, [0, 32767], '0–32767 s', .1, 's'),
      q('createAdd', 'Increment from first gap', 10, [0, 32767], '0–32767 s', .1, 's'),
      q('createMul', 'Multiplier of first gap: Q, 2Q, 3Q…', 11, [0, 32767], '0–32767, ratio', .1),
      q('createExp', 'Multiplier of first gap: Q, Q², Q³…', 12, [0, 32767], '0–32767, ratio', .1),
      q('enlarge', 'Multiply gaps', 13, [0, 32767], '0–32767, ratio', .1),
      q('enlargeAdd', 'Add Q, 2Q, 3Q… to successive gaps', 14, [0, 32767], '0–32767 s', .1, 's'),
      q('enlargeMul', 'Multiply gaps by Q, 2Q, 3Q…', 15, [0, 32767], '0–32767, ratio', .1),
      q('enlargeExp', 'Multiply gaps by Q, Q², Q³…', 16, [0, 32767], '0–32767, ratio', .1),
      ...R.lines(lineModes)
    ],
    argv: mode => ['@module:maquette', '@out', ...(mode >= 6 ? [qIds[mode - 6]] : []), 'start', 'end'],
    check(s, ctx) {
      const m = ctx.module('maquette'); if (m.problem() || ctx.mode === 1) return '';
      const issue = R.rangeProblem(s); if (issue) return issue;
      const all = R.active(m), chosen = R.selected(m, s);
      if ([2, 3].includes(ctx.mode) && chosen.length < 2) return 'TIMEWARP reversal needs at least two selected sound lines.';
      if (ctx.mode === 6 && all.length < 2) return 'TIMEWARP scatter needs at least two sound lines (SUBMIX-024).';
      if ([7, 8].includes(ctx.mode)) {
        const first = Math.max(s.start - 1, 1), last = s.end ?? all.length;
        let time = ctx.mode === 7 ? all[first - 1]?.time : all[0].time;
        for (let i = ctx.mode === 7 ? first : 1; i < (ctx.mode === 7 ? last : all.length); i++) {
          const offset = (ctx.mode === 7 ? i === first : i >= first && i < last) ? (ctx.mode === 7 ? s.shift : s.add) : 0;
          time += all[i].time - all[i-1].time + offset;
          if (time < 0) return 'TIMEWARP would generate a negative entry time at sound line ' + (i + 1) + '.';
        }
      }
      return '';
    },
    notes: [
      S.note('Timing pattern', 'The transformations work on gaps between consecutive entries in file order; sort first if the intended pattern is chronological. Modes 10–12 retain the first gap and generate later gaps from it. Mode 16 can grow very rapidly for Q above 1; CDP refuses arithmetic overflow.'),
      S.note('Names', 'Modes 3 and 5 replace only file names, not channel counts. Native output may require channel-count corrections before mixing.'),
      S.note('SUBMIX-024', 'Engine fault (mixshuf1.c scatter_times). A one-line mixfile has no adjacent timegap, yet the scatter routine reads both timediff[0] and timediff[linecnt−2]. The page requires at least two lines for scatter. Other modes preserve CDP results.'),
      S.note('Native line range', 'All modes except sorting accept inclusive -s/-e sound-line numbers; blank end uses the final active sound line. Comments and muted lines are discarded.')
    ]
  }));
})();
