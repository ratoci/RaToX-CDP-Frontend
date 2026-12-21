// SUBMIX DUMMY · standard mixfile output.
// ap_mix.c usage2; tklib1.c get_maxmode: 3 modes.
(function () {
  const S = window.SUBMIX_COMMON;
  CDP.process({
    key: 'submixdummy', ...SUBMIX_CMD('submix', 'dummy'), title: 'SUBMIX DUMMY', processId: 'cdp.submix.dummy',
    paths: S.paths('DUMMY', 'submix dummy'), manual: 'submixdummy', input: 'none',
    intro: 'Writes a basic mixfile from an ordered list of sounds, ready to edit in SUBMIX MIX.',
    modes: [{label: 'All starts at zero'}, {label: 'End to start'}, {label: 'First mono sound left, remaining mono sounds right'}],
    params: [],
    modules: [{use: 'maquette', role: 'list', minSounds: 2, output: true, inspectButtons: false}, {use: 'textResult', name: 'dummy.mix'}],
    textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$', renderLabel: 'Write mixfile',
    argv: ['@module:maquette', '@out'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    check(state, ctx) {
      if (ctx.mode === 3 && ctx.module('maquette').sounds().some(s => s.chans !== 1))
        return 'DUMMY mode 3 accepts mono sounds only.';
      return '';
    },
    notes: [
      S.note('Modes', 'All three native modes are available (the manual lists two). Mode 3 requires mono input. CDP requires at least two sounds. Mono entries in modes 1 and 2 have level 1 and centre pan; stereo entries have level 1 on each channel and L/R pans.'),
      S.note('Names', 'CDP writes the names as given on the command line. The staged names are bare file names; the output ZIP uses the same names.')
    ]
  });
})();
