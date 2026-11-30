// GRAIN REVERSE · definition for cdp-lib
// CDP: grain reverse infile outfile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainreverse', ...GRAIN_CMD('grain', 'reverse'), title: 'GRAIN REVERSE', processId: 'cdp.grain.reverse',
    paths: G.paths('REVERSE', 'grain reverse'), manual: 'grainreverse', dataPanel: true, timeline: G.timeline,
    intro: 'Plays the grains in reverse order; each grain itself still plays forwards. The grain map shows each grain’s place in the output.',
    params: G.flags(),
    modules: [G.map({mark: (i, n) => '→' + (n - i)})],
    argv: G.FLAG_ORDER,
    notes: [...G.NOTES]
  });
})();
