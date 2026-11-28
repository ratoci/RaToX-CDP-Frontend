// DISTORT OMIT · definition for cdp-lib
// CDP: distort omit infile outfile A B
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: A "I", B "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortomit', ...DISTORT_CMD('distort', 'omit'), title: 'DISTORT OMIT', processId: 'cdp.distort.omit',
    paths: D.paths('OMIT', 'distort omit'), manual: 'distortomit', dataPanel: true, timeline: D.timeline,
    intro: 'In every group of B wavecycles, A are replaced by silence. The output keeps the length of the source.',
    params: [
      D.count('a', 'A', 'Wavecycles silenced per group', 1, 32767, 1, {view: [1, 8]}),
      {id: 'b', native: 'B', type: 'integer', desc: 'Wavecycles per group', range: [2, 32768], init: 2}
    ],
    argv: ['a', 'b'],
    curveCheck: ({highest, ctx}) => highest('a') >= ctx.state.b ? 'A must always be less than B.' : '',
    sourceCheck: D.mono
  });
})();
