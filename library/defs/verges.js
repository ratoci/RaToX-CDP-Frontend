// VERGES · definition for cdp-lib
// CDP: verges verges inf outf times [-ttransp] [-eexp] [-ddur] [-n] [-b|-s]
// CDP8 dev/science/verges.c: -t -e -d "D"; transposition −24 to 24 semitones (default 5), exponent 1–8 (1),
// duration 20–1000 ms (100); switches -n, -b, -s. times: a text file of verge times in the source, rising.
// Without -n CDP moves each time to the loudest sample near it. Each verge needs room before the next one.
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'verges', ...MODIFY_CMD('verges', 'verges'), title: 'VERGES', processId: 'cdp.verges.verges',
    paths: D.paths('VERGES', 'verges verges'), manual: 'verges', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Plays the source and, at the marked times, makes a short glide up or down in pitch (a verge). Mark the times on the waveform; by default CDP moves each mark to the nearest peak.',
    params: [
      {id: 'transp', native: 'transp', flag: '-t', type: 'curve', desc: 'Transposition at the start of a verge', unit: 'semitones', range: [-24, 24], rangeText: '−24 to 24 semitones', init: 5, view: [-24, 24], pitch: 'st', glissando: true, rollTransitions: true},
      {id: 'slope', native: 'exp', flag: '-e', type: 'curve', desc: 'Slope of the glide', range: [1, 8], rangeText: '1–8, higher = faster glide', init: 1},
      {id: 'glide', native: 'dur', flag: '-d', type: 'curve', desc: 'Duration of a glide', unit: 'ms', range: [20, 1000], rangeText: '20–1000 ms', init: 100, view: [0, 400]},
      {id: 'exact', flag: '-n', type: 'switch', desc: 'Use the times as given (-n; default: nearest peak)'},
      {id: 'emphasis', type: 'choice', label: 'Level of the verges (-b boost / -s verges only)', options: ['Unchanged', 'Boost the verges (-b)', 'Only the verges, boosted (-s)'], args: [null, '-b', '-s'], init: 0}
    ],
    modules: [{use: 'sourceCuts', modes: [1], file: '/times.txt', gap: .001, early: true, label: 'Verge times (times: seconds in the source, rising)'}],
    argv: ['@module:sourceCuts', 'transp', 'slope', 'glide', 'exact', 'emphasis'],
    notes: [
      D.note('VERGES-001', 'CDP checks that each verge has room before the next mark (“Gap between verge times … insufficient”); the room needed grows with the transposition and the glide duration.')
    ]
  });
})();
