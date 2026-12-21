// SUBMIX TEST · standard mixfile inspection.
// CDP: submix test mixfile (dev/submix/ap_mix.c usage2, mix_syntax_check).
(function () {
  const S = window.SUBMIX_COMMON;
  CDP.process({
    key: 'submixtest', ...SUBMIX_CMD('submix', 'test'), title: 'SUBMIX TEST', processId: 'cdp.submix.test',
    paths: S.paths('TEST', 'submix test'), manual: 'submixtest', input: 'none',
    intro: 'Checks a standard mixfile and the headers of the sounds it names. Load or edit the mixfile, load its sounds, then run CDP’s syntax test.',
    params: [],
    modules: [{use: 'maquette', format: 'standard', program: 'submix', inspectButtons: false},
      {use: 'printedResult', name: 'mixfile-test.txt'},
      {use: 'textResult', label: 'Syntax test printed by CDP', name: 'mixfile-test.txt'}],
    textResult: true, renderLabel: 'Test mixfile', outputPath: () => '',
    argv: ['@module:maquette', '@out'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths();
      return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    notes: [
      S.note('Mixfile rules', 'The test requires the sounds named by the mixfile, not just its text. The page checks missing files, channel counts, names, sample rates and syntax before calling CDP. Sound lines may be out of time order; a semicolon marks an ignored line.'),
      S.note('Native result', 'CDP prints its syntax message rather than writing a report file. The page displays the printed text.')
    ]
  });
})();
