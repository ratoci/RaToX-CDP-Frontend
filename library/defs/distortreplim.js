// DISTORT REPLIM · definition for cdp-lib
// CDP: distort replim infile outfile multiplier [-ccyclecnt] [-sskipcycles] [-fhilim]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: multiplier "I", -c "I", -s "i", -f "d") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortreplim', ...DISTORT_CMD('distort', 'replim'), title: 'DISTORT REPLIM', processId: 'cdp.distort.replim',
    paths: D.paths('REPLIM', 'distort replim'), manual: 'distortreplim', dataPanel: true, timeline: D.timeline,
    intro: 'As DISTORT REPEAT, but only wavecycles below the frequency limit are counted and repeated; higher ones pass unchanged.',
    params: [
      D.count('mult', 'multiplier', 'Repeats of each group', 2, 32767, 2),
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 1, 32767, 1, {flag: '-c', note: 'CDP default 1'}),
      D.skip(),
      {id: 'hilim', native: 'hilim', flag: '-f', type: 'number', desc: 'Frequency below which wavecycles are counted', unit: 'Hz', range: [440, (_d, r) => r / 2], rangeText: '440 Hz to nyquist', init: 1000}
    ],
    argv: ['mult', 'cyclecnt', 'skip', 'hilim'],
    sourceCheck: D.mono
  });
})();
