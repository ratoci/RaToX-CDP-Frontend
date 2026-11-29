// DISTMORE DOUBLE · definition for cdp-lib
// CDP: distmore double infile outfile mult
// Ranges from the CDP8 source (dev/standnew/distmore.c: mult "i" 1–4) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distmoredouble', ...DISTORT_CMD('distmore', 'double'), title: 'DISTMORE DOUBLE', processId: 'cdp.distmore.double',
    paths: D.paths('DISTMORE DOUBLE', 'distmore double'), manual: 'distmoredouble',
    intro: 'Each waveset is played 2, 4, 8 or 16 times at that multiple of its frequency, so the sound moves up by mult octaves and keeps its length.',
    params: [
      {id: 'mult', native: 'mult', type: 'integer', desc: 'Octave step up', range: [1, 4], rangeText: '1–4 (×2, ×4, ×8, ×16)', init: 1}
    ],
    argv: ['mult'],
    sourceCheck: D.mono
  });
})();
