// GRAIN OMIT · definition for cdp-lib
// CDP: grain omit infile outfile keep out-of [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// keep "I" (1–63, may vary in time, must not exceed out-of), out-of "i" (2–64): cdp2k/tklib1.c GRAIN_OMIT, GR_MAX_OUT_OF 64.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainomit', ...GRAIN_CMD('grain', 'omit'), title: 'GRAIN OMIT', processId: 'cdp.grain.omit',
    paths: G.paths('OMIT', 'grain omit'), manual: 'grainomit', dataPanel: true, timeline: G.timeline,
    intro: 'Keeps the first “keep” grains of every set of “out-of” grains and replaces the others with silence. The grain map marks which grains are kept.',
    params: [
      {id: 'keep', native: 'keep', type: 'curve', integer: true, desc: 'Grains to keep in each set', range: [1, 63], rangeText: '1–63, below out-of', init: 1, view: [1, 8]},
      {id: 'outof', native: 'out-of', type: 'integer', desc: 'Size of each set of grains', range: [2, 64], rangeText: '2–64', init: 2},
      ...G.flags()],
    // Marks each grain on the grain map as kept or omitted: the first 'keep' grains of every 'outof'.
    modules: [G.map({mark: (i, n, c) => {
      const onset = c.module('grainMap').onsets[i], keep = Math.round(c.curves.valueAt('keep', onset));
      return i % c.state.outof < keep ? 'kept' : 'omitted';
    }})],
    argv: ['keep', 'outof', ...G.FLAG_ORDER],
    check: (s, c) => c.curves && c.curves.highest('keep') >= s.outof ? 'Keep must stay below out-of (' + s.outof + ').' : '',
    notes: [...G.NOTES]
  });
})();
