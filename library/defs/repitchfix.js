(() => {
  const {number, integer, toggle, nyq} = SPECTRAL;
  // An optional flag: a switch and the value it enables.
  const enabled = (id, flag, desc, range, init, unit, rangeText) => [
    toggle('use_' + id, flag, 'Set ' + desc.toLowerCase(), {states: ['use CDP default', 'set value'], init: false}),
    (id === 'N' ? integer : number)(id, desc, range, init, unit, {flag, rangeText, activeWhen: s => s['use_' + id]})
  ];
  REPITCH_PLAIN.pitch('fix', {
    intro: 'Remove pitches by time or frequency, smooth glitches, force endpoint pitches or interpolate missing pitch.',
    params: [
      ...enabled('t1', '-r', 'Removal start', [0, d => d], 0, 's', '0 s to file length'),
      ...enabled('t2', '-x', 'Removal end', [0, d => d], d => d / 2, 's', '0 s to file length'),
      ...enabled('bf', '-l', 'Lower frequency limit', [5, nyq], 80, 'Hz', '5 Hz to Nyquist'),
      ...enabled('tf', '-h', 'Upper frequency limit', [5, nyq], nyq, 'Hz', '5 Hz to Nyquist'),
      ...enabled('N', '-s', 'Smoothing passes', [1, 100], 1, 'passes'),
      ...enabled('f1', '-b', 'Forced start frequency', [10, nyq], 220, 'Hz', '10 Hz to Nyquist'),
      ...enabled('f2', '-e', 'Forced end frequency', [10, nyq], 220, 'Hz', '10 Hz to Nyquist'),
      toggle('wide', '-w', 'Smooth two-window glitches', {states: ['one window', 'two windows, with -s']}),
      toggle('interp', '-i', 'Interpolate all non-pitch windows', {states: ['keep markers', 'interpolate pitch'], init: true})
    ],
    argv: ['t1', 't2', 'bf', 'tf', 'N', 'f1', 'f2', 'wide', 'interp'],
    notes: [{id: 'REPITCH-012', text: 'In cdp-wasm 0.7.0 the two-window switch with -s1 reports that -s is missing. -s2 with -w works. The page passes the selected smoothing count unchanged.'}],
    check(s, {source}) {
      if (s.wide && !s.use_N) return '-w flag cannot be used without -s flag.';
      if (source && (s.use_t1 || s.use_t2)) {
        const from = s.use_t1 ? Math.round(s.t1 * source.frameRate) : 0;
        const to = s.use_t2 ? Math.round(s.t2 * source.frameRate) : source.frames;
        if (from >= to) return 'Remove-pitch times incompatible.';
      }
      return '';
    }
  });
})();
