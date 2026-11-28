// DISTMARK · definition for cdp-lib
// CDP: distmark distmark 1 infile outfile marklist unitlen [-ststretch] [-rrand]         [-f] [-t]
//      distmark distmark 2 infile outfile marklist unitlen [-ststretch] [-rrand] [-ggain] [-f] [-a]
// Ranges from the CDP8 source (dev/standnew/distmark.c: unitlen "D" 0.5–1000 ms; options mode 1 "sr" "DD", mode 2 "srg" "DDD";
// flags mode 1 "ft", mode 2 "fa") and checked with cdp-wasm 0.7.0. -g and -a are in the engine but not in the usage text (DISTORT-016).
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distmark', ...DISTORT_CMD('distmark', 'distmark'), title: 'DISTMARK', processId: 'cdp.distmark.distmark',
    paths: D.paths('DISTMARK', 'distmark distmark'), manual: 'distmark', dataPanel: true, timeline: D.timeline,
    intro: 'At each marked time CDP finds a group of wavesets about unitlen long, and the output interpolates from one group to the next, waveset by waveset. Mode 2 interpolates only inside alternate marked blocks and keeps the source between them.',
    modes: [{label: 'Interpolate between all marks'}, {label: 'Interpolate within alternate marked blocks'}],
    params: [
      {id: 'unitlen', native: 'unitlen', type: 'curve', desc: 'Approximate length of each waveset group', unit: 'ms', range: [.5, 1000], rangeText: '0.5–1000 ms, below half the smallest step between marks', init: 5, view: [0, 50]},
      {id: 'tstretch', native: 'tstretch', flag: '-s', type: 'curve', desc: 'Time stretch of the distances between marks', range: [1, 256], init: 1, view: [1, 8]},
      {id: 'rand', native: 'rand', flag: '-r', type: 'curve', desc: 'Randomise the lengths of interpolated wavesets', range: [0, 1], rangeText: '0–1, shortens them', init: 0},
      {id: 'gain', native: 'gain', flag: '-g', type: 'curve', desc: 'Level of the interpolated blocks', range: [0, 1], rangeText: '0–1', note: 'not in the usage text (DISTORT-016)', init: 1, modes: [2]},
      {id: 'flip', flag: '-f', type: 'switch', desc: 'Invert the phase of alternate wavesets'},
      {id: 'tail', flag: '-t', type: 'switch', desc: 'Add the rest of the source after the last mark', modes: [1]},
      {id: 'alt', flag: '-a', type: 'switch', desc: 'Interpolate in the other alternate blocks (odd instead of even)', states: ['blocks 1, 3, 5 …', 'blocks 2, 4, 6 …'], modes: [2]}
    ],
    modules: [{use: 'sourceCuts', modes: [1, 2], file: '/marks.txt', gap: .001, label: 'Marks (marklist: times in the source where waveset groups are found)'}],
    argv: m => ['@module:sourceCuts', 'unitlen', 'tstretch', 'rand', ...(m === 2 ? ['gain'] : []), 'flip', 'tail', 'alt'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-016', text: 'Undocumented options. In mode 2 the engine also takes -g gain (0–1, the level of the interpolated blocks, may vary over time) and the flag -a (interpolate in blocks 2, 4, 6 … instead of 1, 3, 5 …). Neither is in the usage text or the manual; both come from distmark.c and work in cdp-wasm 0.7.0. Mode 2 does not accept -t.'}
    ]
  });
})();
