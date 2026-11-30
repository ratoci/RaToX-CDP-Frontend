// SFEDIT CUTEND · definition for cdp-lib
// CDP: sfedit cutend mode infile outfile length [-wsplice]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. length 0 to the source length in the mode's unit
// (cdp2k/tklib1.c, EDIT_CUTEND); splice 0–5000 ms, default 15.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditcutend', ...SFEDIT_CMD('sfedit', 'cutend'), title: 'SFEDIT CUTEND', processId: 'cdp.sfedit.cutend',
    paths: S.paths('CUTEND', 'sfedit cutend'), manual: 'sfeditcutend', output: '-f', dataPanel: true,
    intro: 'Keeps the last part of the source, of the given length.',
    modes: S.UNIT_MODES,
    params: [...S.time('length', 'length', 'Length to keep, ending at the end of the source', .5), S.splice()],
    // The marker shows where the kept part begins (source end minus length).
    markers: [{id: 'length', label: 'Kept from here', get: (s, c) => c.source.d - S.secondsOf(s, c, 'length'),
      set: (s, t, c) => S.marker('length').set(s, c.source.d - t, c), scale: (s, k) => S.marker('length').scale(s, k)}],
    argv: m => [S.tid('length', m), 'splice'],
    check(s, c) {
      const len = S.secondsOf(s, c, 'length');
      if (!(len > 0)) return 'The length must be above 0.';
      if (s.splice / 1000 * 2 > len + 1e-9) return 'The splice window must be at most half the length kept (' + +(len * 500).toFixed(1) + ' ms).';
      return '';
    }
  });
})();
