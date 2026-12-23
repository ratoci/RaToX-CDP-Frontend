// PSOW INTERLEAVE · definition for cdp-lib
// CDP: psow interleave infile1 infile2 outfile pbrk1 pbrk2 grplen bias bal weight
// "DDiDDD". Ranges (setup_psow_param_ranges_and_defaults): grplen 1–16 (1), bias −1 to 1 (0), bal 0.0001–10000 (1),
// weight 0.0625–16 (1).
// psow.c case PSOW_INTERLEAVE: insert_edge_cuts adds a cut at 0 to both lists and an end cut; it writes the end cut of
// infile1 as 0 instead of the file length and counts the end cut of infile2 twice (PSOW-020). Then, step by step over
// chunks of grplen (index n in both lists, to the end of the shorter list), a chunk is taken from one file: the first from
// infile1, then by weight (weight > 1: round(weight) chunks of infile1 for each of infile2; < 1 the reverse; 1 alternates).
// The next chunk starts after the chunk's own length, moved by bias towards the other file's chunk length (bias > 0 keeps
// infile1's length and moves infile2's; bias < 0 the reverse). bal < 1 scales infile1 by bal, bal > 1 divides infile2.
// bias, bal and weight are read at the start of chunk n in infile1.
(function () {
  const P = window.PSOW_COMMON;
  const cr = v => Math.sign(v) * Math.round(Math.abs(v));   // C round(): halves away from zero
  function plan(c) {
    const c1 = c.module('fofMap')?.cuts, c2 = c.module('fofMap2')?.cuts; if (!c1?.length || !c2?.length) return null;
    const N1 = c.source.samples.length, N2 = P.second(c).samples.length, r = c.source.rate, j = c.state.grplen;
    const A = [0, ...c1]; if (c1.at(-1) !== N1) A.push(0);
    const B = [0, ...c2]; if (c2.at(-1) !== N2) B.push(N2, N2);
    const lim = Math.min(A.length, B.length), segments = [], from = [0, 0];
    let opos = 0, end = 0, cnt0 = 0, cnt1 = 0, x = 1, broken = false;
    for (let n = j - 1, k = 0; n < lim; n += j, k++) {
      const first = n === j - 1, t = first ? 0 : A[n - j] / r, at = id => c.curves.valueAt(id, t);
      const s0 = first ? A[n] : A[n] - A[n - j], s1 = first ? B[n] : B[n] - B[n - j], diff = s1 - s0, bias = at('bias'), w = at('weight');
      if (!first) {
        if (w > 1) { if (Math.round(w) > cnt0) { x = 1; cnt0++; cnt1 = 0; } else { x = 2; cnt1++; cnt0 = 0; } }
        else if (w < 1) { if (Math.round(1 / w) > cnt1) { x = 2; cnt1++; cnt0 = 0; } else { x = 1; cnt0++; cnt1 = 0; } }
        else if (x === 1) { x = 2; cnt0 = 0; cnt1 = 1; } else { x = 1; cnt0 = 1; cnt1 = 0; }
      }
      const L = x === 1 ? A : B, len = Math.max(0, L[n] - (first ? 0 : L[n - j])); if (L[n] < (first ? 0 : L[n - j])) broken = true;
      const adv = x === 1 ? (bias > 0 ? s0 : s0 - cr(diff * bias)) : (bias < 0 ? s1 : s1 - cr(diff * bias));
      segments.push({t0: opos / r, t1: (opos + len) / r, file: x, n}); from[x - 1]++;
      end = opos + len; opos += adv;
    }
    return {segments, end, from, broken};
  }
  // The chunks as CDP reads them for one file: its list starts with an added cut at 0, so chunk n runs from cut n − j to cut n
  // of that list (n = j − 1, 2j − 1 …), one grain earlier than STRETCH's chunks.
  const mark = file => (cuts, c) => {
    const p = plan(c), j = c.state.grplen, used = new Set((p?.segments || []).filter(s => s.file === file).map(s => s.n));
    const L = [0, ...cuts], out = [];
    for (let n = j - 1; n < L.length; n += j) { const a = n === j - 1 ? 0 : L[n - j]; if (L[n] > a) out.push({a, b: L[n], kept: used.has(n), label: used.has(n) ? 'used' : ''}); }
    return out;
  };
  CDP.process({
    key: 'psowinterleave', ...PSOW_CMD('psow', 'interleave'), title: 'PSOW INTERLEAVE', processId: 'cdp.psow.interleave',
    paths: P.paths('INTERLEAVE', 'psow interleave'), manual: 'psowinterleave', dataPanel: true, mono: true, timeline: P.timeline,
    intro: 'Builds a sound from chunks of grains taken in turn from two sounds. weight sets how many chunks come from each, bias whether the spacing (pitch) follows the first or the second sound, bal their levels.',
    groups: {musical: {'Mix': ['bias', 'bal', 'weight']}},
    params: [
      {id: 'grplen', native: 'grplen', type: 'integer', desc: 'Grains in each chunk', range: [1, 16], rangeText: '1–16', init: 1},
      {id: 'bias', native: 'bias', type: 'curve', desc: 'Pitch bias: 1 = spacing of infile1, −1 = spacing of infile2', range: [-1, 1], rangeText: '−1 to 1; 0 = each chunk keeps its own length', init: 0, view: [-1, 1]},
      {id: 'bal', native: 'bal', type: 'curve', desc: 'Level balance: above 1 infile1 louder, below 1 infile2 louder', range: [.0001, 10000], rangeText: '0.0001–10000; 1 = equal', init: 1, view: [.25, 4]},
      {id: 'weight', native: 'weight', type: 'curve', desc: 'Chunks of infile1 for each chunk of infile2 (below 1: the reverse)', range: [.0625, 16], rangeText: '0.0625–16; 1 = alternate', init: 1, view: [.25, 4]}],
    modules: [{use: 'labelledSources', roles: ['First sound (infile1)', 'Second sound (infile2)'], swap: true, title: 'Sounds',
      check: list => CDP.util.parseWave(list[1].bytes).channels !== 1 ? 'infile2 must be mono.' : ''},
      ...P.modules2({segcnt: 'grplen', chunks: mark(1),
        help: 'Grains of infile1 in chunks of grplen; the chunks CDP takes from this sound are marked “used”. Drag to pan; Ctrl-wheel zooms.',
        // Predicted output: groups of grains taken in turn from both sounds.
        predict: (list, c) => {
          const p = plan(c), r = c.source.rate; if (!p) return {segments: [], caption: 'The prediction needs the grains of both sounds.'};
          return {segments: p.segments.map((s, i) => ({t0: s.t0, t1: s.t1, chunk: s.file === 1 ? i : -1})), caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s: ' + p.from[0] + ' chunks from infile1, ' + p.from[1] + ' from infile2 (light and dark).' + (p.broken ? ' The last chunk of infile1 ends at the wrong end cut and is left empty.' : '') + ' CDP then removes very short events and smooths bad grain edges.'};
        }},
      {segcnt: 'grplen', chunks: mark(2), help: 'Grains of infile2 in chunks of grplen; the chunks CDP takes from this sound are marked “used”.'})],
    argv: ['@module:pitchTrace', '@module:pitchTrace2', 'grplen', 'bias', 'bal', 'weight'],
    notes: [...P.NOTES,
      P.note('PSOW-020', 'Engine. insert_edge_cuts writes the end cut of infile1 as 0 instead of the file length, and counts the end cut of infile2 twice. When infile1 has the shorter grain list its last chunk runs backwards and is written empty. The Predicted output follows this and matched CDP’s output lengths to the sample (vox01 with vox01-low).'),
      P.note('INTERLEAVE', 'bias > 0 keeps the length of infile1’s chunks and moves infile2’s towards them; bias < 0 the reverse. The size of bias matters only for the chunks of the other file. bias, bal and weight are read at the source time of each chunk in infile1.')]
  });
})();
