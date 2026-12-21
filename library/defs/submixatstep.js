// SUBMIX ATSTEP · standard mixfile output.
// tklib1.c MIX_AT_STEP: default 0, range 0–10000 seconds.
(function () {
  const S = window.SUBMIX_COMMON;
  CDP.process({
    key: 'submixatstep', ...SUBMIX_CMD('submix', 'atstep'), title: 'SUBMIX ATSTEP', processId: 'cdp.submix.atstep',
    paths: S.paths('ATSTEP', 'submix atstep'), manual: 'submixatstep', input: 'none',
    intro: 'Writes a mixfile with a fixed time interval between successive sound entries.',
    modules: [{use: 'maquette', role: 'list', minSounds: 2, output: true, inspectButtons: false}, {use: 'textResult', name: 'atstep.mix'}],
    params: [{id: 'step', native: 'STEP', desc: 'Entry step', type: 'number', unit: 's', range: [0, 10000], rangeText: '0–10000 s; 0 = simultaneous starts', init: 0, value: s => CDP.util.cdpNumber(s.step)}],
    textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$', renderLabel: 'Write mixfile',
    argv: ['@module:maquette', '@out', 'step'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    notes: [S.note('Entry times', 'CDP writes the first entry at zero, then advances the entry time by STEP for every following sound, regardless of its duration. A zero step starts all sounds together. At least two sounds are required.')]
  });
})();
