// SUBMIX SYNCATTACK · standard mixfile output.
// parstruct.c MIXSYNCATT: -w integer, -p switch; mixxcon.h MIN_WINFAC=1, MAX_WINFAC=32;
// ap_mix.c get_filesearch_data and check_syncatt_window_factor.
(function () {
  const S = window.SUBMIX_COMMON;
  CDP.process({
    key: 'submixsyncattack', ...SUBMIX_CMD('submix', 'syncattack'), title: 'SUBMIX SYNCATTACK', processId: 'cdp.submix.syncattack',
    paths: S.paths('SYNCATTACK', 'submix syncattack'), manual: 'submixsyncattack', input: 'none',
    intro: 'Aligns sound attacks as CDP detects them. In a sound list, leave both search bounds blank to scan the entire sound, or enter two times in seconds. End times past the sound are treated as its end.',
    params: [
      {id: 'inputKind', native: 'INTEXTFILE', desc: 'Input', type: 'choice', rangeText: 'sound list with optional search bounds or standard mixfile', options: ['Sound list', 'Mixfile'], init: 0},
      {id: 'divisor', native: 'DIV', flag: '-w', desc: 'Scan window divisor', type: 'choice', options: ['1', '2', '4', '8', '16', '32'], optionValues: [1, 2, 4, 8, 16, 32], rangeText: '1, 2, 4, 8, 16, 32; default 1', init: 1, omitWhen: s => s.divisor === 1},
      {id: 'power', flag: '-p', type: 'switch', desc: 'Search peak-power segment before maximum sample', rangeText: 'off = maximum sample only; on = peak-power search'}
    ],
    modules: [{use: 'maquette', role: state => state.inputKind === 1 ? 'edit' : 'list', listFile: '/list.txt', searchTimes: true, output: true, inspectButtons: false}, {use: 'textResult', name: 'syncattack.mix'}],
    textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$', renderLabel: 'Write attack-synchronised mixfile',
    argv: ['@module:maquette', '@out', 'divisor', 'power'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    check(state) {
      if (![1, 2, 4, 8, 16, 32].includes(state.divisor)) return 'Scan window divisor (-w) must be 1, 2, 4, 8, 16 or 32.';
      return '';
    },
    notes: [
      S.note('SUBMIX-016', 'Usage omission (ap_mix.c usage2 and check_syncatt_window_factor; mixxcon.h MIN_WINFAC). The usage lists divisors 2–32, but divisor 1 is accepted and is the native default. Verified with -w1.'),
      S.note('Search bounds', 'For a sound list, CDP accepts either a name alone or a name followed by two seconds values, both nonnegative. Their difference must exceed 256 × (2 at rates above 28000 Hz, otherwise 1) / 32 / sample rate; the start must precede the sound end by more than that interval. An end beyond the sound is clamped by CDP. Existing mixfiles cannot specify these extra times.'),
      S.note('Levels', 'CDP estimates gain to avoid clipping; this estimate can be conservative. It may change the levels of the output mixfile. Comments and muted lines are dropped from an input mixfile.')
    ]
  });
})();
