// SUBMIX BALANCE · -k is a number or breakpoint file (D); -b and -e are fixed doubles.
(function () {
  const S = window.SUBMIX_COMMON;

  CDP.process({
    key: 'submixbalance', ...SUBMIX_CMD('submix', 'balance'), title: 'SUBMIX BALANCE', processId: 'cdp.submix.balance',
    paths: S.paths('BALANCE', 'submix balance'), manual: 'submixbalance', output: '-f', dataPanel: true,
    timeline: {sourceClock: true}, refreshInitials: true,
    intro: 'Mixes two sounds. The balance multiplies the first sound by its value and the second by one minus that value. In curve mode, use Data files to inspect or paste the breakpoint file for the render.',
    modules: [S.sources(([a, b]) => Math.max(a.channels, b.channels) > 2 && a.channels !== b.channels ?
      'When either sound has more than two channels, both sounds must have the same channel count.' : '')],
    params: [
      {id: 'balance', flag: '-k', native: 'balance', type: 'curve', desc: 'First sound share',
        range: [0, 1], rangeText: '0–1, 0 = second sound only, 1 = first sound only', init: .5, view: [0, 1]},
      S.time('start', '-b', 'Mix start', d => d, '0 s to length of sndfile1, before mix end'),
      S.time('end', '-e', 'Mix end', d => d, '0 s to length of sndfile1, after mix start', d => d)
    ],
    argv: ['balance', 'start', 'end'],
    check: s => s.end <= s.start ? 'Mix end (-e end) must be after mix start (-b start).' : '',
    notes: [
      S.note('SUBMIX-004', 'Engine. With mono first and stereo second, CDP writes stereo samples with a mono header. With stereo first and mono second, the header is stereo. CDP processes through the selected end on the first sound’s clock, even when the second sound is longer. The page preserves CDP’s output.'),
      S.note('SUBMIX-005', 'Engine. A breakpoint file can give the wrong mix when -b is above zero. With timepoints 0, 1 and 2 s and a 1.25 s start, CDP wrote the full first sound’s duration instead of the remaining 0.75 s. The page sends both the start and the breakpoint file unchanged.')
    ]
  });
})();
