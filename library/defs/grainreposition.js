// GRAIN REPOSITION · definition for cdp-lib
// CDP: grain reposition infile outfile timefile offset [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// timefile: new onset times in seconds, increasing; offset "d" 0–32767 s (GR_MAX_OFFSET), added to every time.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainreposition', ...GRAIN_CMD('grain', 'reposition'), title: 'GRAIN REPOSITION', processId: 'cdp.grain.reposition',
    paths: G.paths('REPOSITION', 'grain reposition'), manual: 'grainreposition', dataPanel: true, timeline: G.timeline,
    intro: 'Moves each grain to a new onset time from a list. “Take detected onsets” copies the onsets CDP finds, which you can then drag in the lane under the source. A gap below 0.032 s is set to 0.032 s.',
    params: [
      {id: 'offset', native: 'offset', type: 'number', desc: 'Time added to every onset in the timefile', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: 0},
      ...G.flags()],
    modules: [G.map({edit: 'times', file: '/times.txt', label: 'timefile: new onset times in seconds, increasing', init: '0\n0.25\n0.5\n1\n1.25\n1.5'})],
    argv: ['@module:grainMap', 'offset', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
})();
