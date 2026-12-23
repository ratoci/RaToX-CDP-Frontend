// PSOW SPACE · definition for cdp-lib
// CDP: psow space infile outfile pitch-brkpnt-data subno separation balance hisuppress
// "DiDDD". Ranges (setup_psow_param_ranges_and_defaults): subno 2–5 (2), separation −1 to 1 (0), balance 0.001–1000 (1;
// the usage text says 0–8), hisuppress 0–1. Output: stereo, same length as the source.
// psow.c case PSOW_SPACE: a cut is added at 0 and at the end; grain k of the sound goes to position p(k mod subno):
// 0 → +|separation|, 1 → −|separation|, 2 → centre, 3 → +|separation|/2, 4 → −|separation|/2 (−1 left, +1 right). The
// sign of separation is lost (PSOW-013). Level: spacecalc(p) × (1 − (hisuppress × (k mod subno) ÷ (subno − 1))^0.25);
// balance < 1 scales the right channel by balance, balance > 1 divides the left by balance. Parameters are read at the
// start of each grain.
(function () {
  const P = window.PSOW_COMMON;
  const POS = [s => Math.abs(s), s => -Math.abs(s), () => 0, s => Math.abs(s) / 2, s => -Math.abs(s) / 2];
  const name = p => p === 0 ? 'C' : (p > 0 ? 'R ' : 'L ') + Number(Math.abs(p).toFixed(2));
  // Chunks with the stereo position CDP gives each one in turn.
  function list(cuts, c) {
    const r = c.source.rate, N = c.source.samples.length, g = [0, ...cuts]; if (g.at(-1) !== N) g.push(N);
    const out = [];
    for (let k = 1; k < g.length; k++) { const t = g[k - 1] / r, i = (k - 1) % c.state.subno, p = POS[i](c.curves.valueAt('separation', t)); out.push({a: g[k - 1], b: g[k], label: name(p), slot: i}); }
    return out;
  }
  CDP.process({
    key: 'psowspace', ...PSOW_CMD('psow', 'space'), title: 'PSOW SPACE', processId: 'cdp.psow.space',
    paths: P.paths('SPACE', 'psow space'), manual: 'psowspace', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Sends successive grains to different places in a stereo output: with subno 2 alternate grains go right and left, so each side hears a subharmonic an octave down. Larger subno adds centre and half-way positions. hisuppress makes the later grains of each cycle quieter.',
    groups: {musical: {'Space': ['separation', 'balance'], 'Level': ['hisuppress']}},
    params: [
      {id: 'subno', native: 'subno', type: 'integer', desc: 'Subharmonic number (positions in each cycle)', range: [2, 5], rangeText: '2–5', init: 2},
      {id: 'separation', native: 'separation', type: 'curve', desc: 'Spatial separation of the grains', range: [-1, 1], rangeText: '−1 to 1; 0 = all centred; the sign has no effect', init: 1, view: [-1, 1]},
      {id: 'balance', native: 'balance', type: 'curve', desc: 'Left–right balance', range: [.001, 1000], rangeText: '0.001–1000; 1 = equal, above 1 = left quieter, below 1 = right quieter', init: 1, view: [.25, 4]},
      {id: 'hisuppress', native: 'hisuppress', type: 'curve', desc: 'Suppression of the later grains in each cycle', range: [0, 1], rangeText: '0–1', init: 0, view: [0, 1]}],
    modules: P.modules({
      chunks: (cuts, c) => list(cuts, c),
      help: 'Grain starts found by CDP with the pitch trace above (a grain is added from 0 to the first start). Each grain is labelled with its stereo position: R or L and the distance from the centre. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output: same length as the source, with the number of chunks per position.
      predict: (l, c) => {
        const r = c.source.rate, counts = {}; for (const ch of l) counts[ch.label] = (counts[ch.label] || 0) + 1;
        return {segments: l.map((ch, i) => ({t0: ch.a / r, t1: ch.b / r, chunk: i})), caption: 'Stereo output, ' + Number(c.source.d.toFixed(4)) + ' s, grains in their places: ' + Object.entries(counts).map(([k, v]) => v + ' × ' + k).join(', ') + '.'};
      }}),
    argv: ['@module:pitchTrace', 'subno', 'separation', 'balance', 'hisuppress'],
    notes: [...P.NOTES,
      P.note('PSOW-013', 'Engine. The usage text says separation 1 starts the alternation on the right and −1 on the left. psow.c takes the absolute value in both branches, so the first grain always goes right: renders with +0.8 and −0.8 are identical files.'),
      P.note('PSOW-018', 'Documentation. The usage text gives balance as 0–8; CDP accepts 0.001–1000.'),
      P.note('SPACE', 'hisuppress lowers grain k of each cycle by (hisuppress × k ÷ (subno − 1))^0.25: the first grain keeps its level and the last is scaled by 1 − hisuppress^0.25.')]
  });
})();
