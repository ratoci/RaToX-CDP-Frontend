(() => {
  const {curve, modes} = SPECTRAL;
  const frame = (...args) => REPITCH.frameMs(...args) / 1000;
  REPITCH_PLAIN.pitch('cut', {
    modes: modes('Keep from start time to end', 'Keep from zero to end time', 'Keep between the times'),
    intro: 'Keep a segment of a binary pitch track. CDP rounds cut times to the nearest analysis window.',
    timeline: {sourceClock: true, sectionTitle: 'Pitch-file timeline'}, dataPanel: true,
    groups: {musical: {'Cut boundaries': ['starttime', 'endtime']}},
    params: [
      curve('starttime', 'Start of retained pitch', [0, (d, ...rest) => Math.max(0, d - frame(d, ...rest))], d => d / 4, 's',
        {modes: [1, 3], rangeText: '0 s to file length minus one window'}),
      curve('endtime', 'End of retained pitch', [frame, d => d], d => d * .75, 's',
        {modes: [2, 3], rangeText: 'one window to file length in seconds'})
    ],
    argv: ['starttime', 'endtime'],
    check(s, {mode, curves}) {
      if (mode === 3 && curves.valueAt('starttime', 0) >= curves.valueAt('endtime', 0)) return 'Start and end cut-times incompatible.';
      return '';
    },
    notes: [{id: 'REPITCH-009', text: 'cdp2k/parstruct.c accepts breakpoint files for the cut times, but repitch/repitch.c applies a single cut without reading the curve over time. Use fixed values to place the cut precisely.'}]
  });
})();
