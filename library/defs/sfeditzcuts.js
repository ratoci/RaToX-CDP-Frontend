// SFEDIT ZCUTS · definition for cdp-lib
// CDP: sfedit zcuts mode infile outfile cuttimes   (mono only; cuts at zero crossings, no splices)
// Modes: 1 seconds, 2 sample count (MANY_ZCUTS maxmode 2). cuttimes: start–end pairs. Outputs: <outfile>1, <outfile>2 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditzcuts', ...SFEDIT_CMD('sfedit', 'zcuts'), title: 'SFEDIT ZCUTS', processId: 'cdp.sfedit.zcuts',
    paths: S.paths('ZCUTS', 'sfedit zcuts'), manual: 'sfeditzcuts', output: '-f', dataPanel: true,
    intro: 'Cuts several segments from a mono source, each into its own file, cutting at the nearest zero crossings.',
    modes: S.UNIT_MODES.slice(0, 2),
    params: [],
    modules: [{use: 'sourceRegions', file: '/cuts.txt', label: 'Segments to keep (cuttimes)', unit: S.unit, init: '0.1 0.4\n0.8 1.3'},
      {use: 'numberedWavs', label: 'Segment'}],
    outputPath: () => '-f/out', outPattern: '^out\\d+\\.wav$',
    argv: ['@module:sourceRegions'],
    sourceCheck: S.mono
  });
})();
