// PSOW REPLACE · definition for cdp-lib
// CDP: psow replace infile1 infile2 outfile pbrk1 pbrk2 grpcnt
// "DDi". grpcnt 1–16 (1) (setup_psow_param_ranges_and_defaults). Both files mono, same sample rate.
// psow.c case PSOW_REPLACE: CDP finds the grains of both files (each with its own trace), groups them in chunks of grpcnt
// (as STRETCH), and writes chunk k of infile1 at the position where chunk k of infile2 starts: the grains (vowel) of the
// first sound at the spacing (pitch) of the second. It stops at the end of the shorter grain list.
(function () {
  const P = window.PSOW_COMMON;
  // Grain groups: the waveform of the first sound at the spacing of the second.
  function plan(c) {
    const a = c.module('fofMap')?.cuts, b = c.module('fofMap2')?.cuts, j = c.state.grpcnt; if (!a?.length || !b?.length) return null;
    const lim = Math.min(a.length, b.length), segments = []; let opos = 0, end = 0;
    for (let n = j - 1, k = 0; n < lim; n += j, k++) {
      const seg = n === j - 1 ? b[n] : b[n] - b[n - j], from = n === j - 1 ? 0 : a[n - j];
      segments.push({t0: opos, t1: opos + a[n] - from, chunk: k}); end = opos + a[n] - from; opos += seg;
    }
    return {segments, end, lim};
  }
  const two = (cuts, c, other) => P.chunks(cuts, c.state.grpcnt).map((ch, i, l) => ({...ch, kept: (i + 1) * c.state.grpcnt <= Math.min(cuts.length, other?.length ?? Infinity), label: other ? undefined : ''}));
  CDP.process({
    key: 'psowreplace', ...PSOW_CMD('psow', 'replace'), title: 'PSOW REPLACE', processId: 'cdp.psow.replace',
    paths: P.paths('REPLACE', 'psow replace'), manual: 'psowreplace', dataPanel: true, mono: true,
    intro: 'Combines the grains of the first sound with the pitch of the second: chunk by chunk, each chunk of infile1 is written where the matching chunk of infile2 starts. Both sounds need a pitch trace; both should be pitched.',
    params: [{id: 'grpcnt', native: 'grpcnt', type: 'integer', desc: 'Grains in each chunk', range: [1, 16], rangeText: '1–16', init: 1}],
    modules: [{use: 'labelledSources', roles: ['First sound: grains (infile1)', 'Second sound: pitch (infile2)'], swap: true, title: 'Sounds',
      check: list => CDP.util.parseWave(list[1].bytes).channels !== 1 ? 'infile2 must be mono.' : ''},
      ...P.modules2({segcnt: 'grpcnt', chunks: (cuts, c) => two(cuts, c, c.module('fofMap2')?.cuts),
        help: 'Grains of infile1 in chunks of grpcnt. Each chunk is written at the start of the matching chunk of infile2 (map below). Chunks after the end of the shorter list are dropped (dark). Drag to pan; Ctrl-wheel zooms.',
        // Predicted output of the replacement.
        predict: (list, c) => {
          const p = plan(c), r = c.source.rate; if (!p) return {segments: [], caption: 'The prediction needs the grains of both sounds.'};
          return {segments: p.segments.map(s => ({t0: s.t0 / r, t1: s.t1 / r, chunk: s.chunk})), caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s: ' + p.segments.length + ' chunks of infile1 at the spacing of infile2. CDP then removes very short events and smooths bad grain edges.'};
        }},
      {segcnt: 'grpcnt', chunks: (cuts, c) => two(cuts, c, c.module('fofMap')?.cuts),
        help: 'Grains of infile2 in chunks of grpcnt: their starts set where the chunks of infile1 are written.'})],
    argv: ['@module:pitchTrace', '@module:pitchTrace2', 'grpcnt'],
    notes: [...P.NOTES,
      P.note('REPLACE', 'The output follows the shorter list of grains. The Predicted output matched CDP’s output lengths to the sample (vox01 with vox01-low).')]
  });
})();
