// GRAIN DUPLICATE · definition for cdp-lib
// CDP: grain duplicate infile outfile N [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// N "I" (1–32767, may vary in time; BIG_VALUE): cdp2k/tklib1.c GRAIN_DUPLICATE.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainduplicate', ...GRAIN_CMD('grain', 'duplicate'), title: 'GRAIN DUPLICATE', processId: 'cdp.grain.duplicate',
    paths: G.paths('DUPLICATE', 'grain duplicate'), manual: 'grainduplicate', dataPanel: true, timeline: G.timeline,
    intro: 'Plays every grain N times before moving on to the next one. The grain map shows how many times each grain is played.',
    params: [
      {id: 'dupls', native: 'N', type: 'curve', integer: true, desc: 'Repetitions of each grain', range: [1, 32767], rangeText: '1–32767', init: 2, view: [1, 8]},
      ...G.flags()],
    modules: [G.map({mark: (i, n, c) => '×' + Math.round(c.curves.valueAt('dupls', c.module('grainMap').onsets[i]))})],
    argv: ['dupls', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
})();
