// PSOW SPLIT · definition for cdp-lib
// CDP: psow split infile outfile pitch-brkpnt-data subharmno uptrans balance
// "Didd". Ranges (setup_psow_param_ranges_and_defaults): subharmno 3–8 (3), uptrans 0–48 semitones (0), balance 0–8 (1).
// psow.c case PSOW_SPLIT: groups of subharmno grains (the first from 0). Each group keeps its place and length, so the
// groups repeat at the source period × subharmno (the subharmonic). Inside a group the grains are written one after the
// other, each average grain length ÷ 2^(uptrans/12) after the previous one (the up-transposed pitch); grains that are all
// zero are skipped. balance ≤ 1: grains 2… of each group × balance. balance > 1: the first grain of each group ÷ balance.
// The loop runs to n ≤ cutcnt, so when the number of grains + 1 is a multiple of subharmno the last group reads one cut
// past the list (PSOW-015).
(function () {
  const P = window.PSOW_COMMON;
  // Splits each group into a kept part and a transposed part, with CDP's rounding.
  function plan(cuts, c) {
    const s = c.state.subno, ratio = 2 ** (c.state.uptrans / 12), N = c.source.samples.length, segments = [], groups = [];
    let opos = 0, end = 0, past = false;
    for (let n = s - 1; n <= cuts.length; n += s) {
      const cut = i => i < cuts.length ? cuts[i] : N; if (n === cuts.length) past = true;
      const m0 = n - s, a = m0 < 0 ? 0 : cuts[m0], tot = cut(n) - a; let avg = 0;
      for (let m = m0; m < n; m++) avg += (m < 0 ? cuts[0] : cut(m + 1) - cuts[m]);
      const step = Math.round(avg / s / ratio); let sp = opos;
      for (let m = m0, k = 0; m < n; m++, k++) { const g0 = m < 0 ? 0 : cuts[m], L = cut(m + 1) - g0; segments.push({t0: sp, t1: sp + L, group: groups.length, first: k === 0}); end = Math.max(end, sp + L); sp += step; }
      groups.push({a, b: cut(n)}); opos += tot;
    }
    return {segments, groups, end, past};
  }
  CDP.process({
    key: 'psowsplit', ...PSOW_CMD('psow', 'split'), title: 'PSOW SPLIT', processId: 'cdp.psow.split',
    paths: P.paths('SPLIT', 'psow split'), manual: 'psowsplit', dataPanel: true, mono: true,
    intro: 'Splits the voice into two pitches made from its own grains: a subharmonic (groups of subharmno grains keep their places, so the group repeats at the period × subharmno) and an upward transposition (the grains inside each group are moved closer together). balance sets the level of the transposed part against the subharmonic.',
    params: [
      {id: 'subno', native: 'subharmno', type: 'integer', desc: 'Subharmonic number (grains in each group)', range: [3, 8], rangeText: '3–8', init: 3},
      {id: 'uptrans', native: 'uptrans', type: 'number', desc: 'Upward transposition of the grains inside each group', unit: 'semitones', range: [0, 48], rangeText: '0–48 semitones', init: 12},
      {id: 'balance', native: 'balance', type: 'number', desc: 'Level of the transposed grains relative to the subharmonic', range: [0, 8], rangeText: '0–8; 1 = equal', init: 1}],
    modules: P.modules({
      chunks: (cuts, c) => plan(cuts, c).groups.map((g, i, all) => ({...g, label: i === all.length - 1 && plan(cuts, c).past ? 'reads past the list' : 'group'})),
      help: 'Grain starts found by CDP with the pitch trace above, in groups of subharmno grains. Each group keeps its place in the output; its grains are moved closer together. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output of the split.
      predict: (list, c) => {
        const cuts = c.module('fofMap').cuts, p = plan(cuts, c), r = c.source.rate;
        return {segments: p.segments.map(s => ({t0: s.t0 / r, t1: s.t1 / r, chunk: s.group})), caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s: ' + p.groups.length + ' groups of ' + c.state.subno + ' grains; inside each group the grains follow each other at the average grain length ÷ ' + Number((2 ** (c.state.uptrans / 12)).toFixed(4)) + '.' + (p.past ? ' The last group reads one cut past CDP’s list: its end depends on a leftover value, so the real length differs a little.' : '') + ' Grains that are all zero are left out by CDP. CDP then removes very short events and smooths bad grain edges.'};
      }}),
    argv: ['@module:pitchTrace', 'subno', 'uptrans', 'balance'],
    notes: [...P.NOTES,
      P.note('PSOW-015', 'Engine. The SPLIT loop runs one step too far (n ≤ cutcnt). When the number of grains + 1 is a multiple of subharmno, the last group uses a cut position from beyond the end of the list: a value left over from the grain search. The end of the output then varies by a few hundred samples. The other groups are not affected.'),
      P.note('SPLIT', 'With uptrans 0 the grains keep their spacing and the output is close to the source. The Predicted output follows psow.c and matched CDP’s output lengths to the sample on the test voice, except when the last group reads past the end of the list.')]
  });
})();
