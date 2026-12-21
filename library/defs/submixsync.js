// SUBMIX SYNC · standard mixfile output.
// mixshuf1.c mix_sync / mix_sync_a_mixfile: midpoint, end, or start synchronisation.
(function () {
  const S = window.SUBMIX_COMMON;
  CDP.process({
    key: 'submixsync', ...SUBMIX_CMD('submix', 'sync'), title: 'SUBMIX SYNC', processId: 'cdp.submix.sync',
    paths: S.paths('SYNC', 'submix sync'), manual: 'submixsync', input: 'none',
    intro: 'Aligns the midpoints, ends or starts of sounds. With an existing mixfile, CDP replaces its entry times and sorts the lines by time.',
    modes: [{label: 'Synchronise midpoints'}, {label: 'Synchronise ends'}, {label: 'Synchronise starts'}],
    params: [{id: 'inputKind', native: 'INTEXTFILE', desc: 'Input', type: 'choice', rangeText: 'sound list or standard mixfile', options: ['Sound list', 'Mixfile'], init: 0}],
    modules: [{use: 'maquette', role: state => state.inputKind === 1 ? 'edit' : 'list', listFile: '/list.txt', output: true, inspectButtons: false}, {use: 'textResult', name: 'sync.mix'}],
    textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$', renderLabel: 'Write synchronised mixfile',
    argv: ['@module:maquette', '@out'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    notes: [
      S.note('SUBMIX-015', 'Usage omission (ap_mix.c usage2; mixshuf1.c mix_sync and mix_sync_a_mixfile). Mode 3 exists despite the native usage listing only modes 1–2: it sets every entry to zero. Verified on sound lists and mixfiles.'),
      S.note('Entry times', 'CDP measures full sound durations. Mode 1 aligns midpoints with the longest sound’s midpoint; mode 2 aligns ends with the longest sound’s end. The previous entry times are not offsets. Existing mixfiles are sorted by the new start times; comments and muted lines are dropped. Sound lists retain the listed order.')
    ]
  });
})();
