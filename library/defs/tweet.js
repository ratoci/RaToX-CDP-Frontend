// TWEET · definition for cdp-lib
// CDP: tweet tweet 1 infile outfile exclude pitchdata minlevel pkcnt chirp [-w]
//      tweet tweet 2 infile outfile exclude pitchdata minlevel frq chirp [-w]
//      tweet tweet 3 infile outfile exclude pitchdata minlevel [-w]
// science/tweet.c: "DdID" (mode 3 "Dd00") and flag -w. Ranges (setup_tweet_param_ranges_and_defaults): minlevel −60 to 0 dB
// (0), pkcnt 1–200 (mode 1), frq 1–4000 (mode 2; the usage text says 1–200, PSOW-023), chirp 0–30 (0).
// exclude: "0", or a text file of start–end pairs in seconds (';' starts a comment line), times increasing, at most one time
// beyond the end of the file (get_exclude_data). The FOFs are found by tweet.c's own copy of the FOFEX grain finder.
(function () {
  const P = window.PSOW_COMMON;
  CDP.process({
    key: 'tweet', ...PSOW_CMD('tweet', 'tweet'), title: 'TWEET', processId: 'cdp.tweet.tweet',
    paths: P.paths('TWEET', 'tweet tweet'), manual: 'tweet', dataPanel: true, mono: true, timeline: P.timeline,
    intro: 'Replaces each grain (FOF) of a vocal sound with a short synthetic impulse of the same length and level: a train of peaks (a “tweet”) in modes 1 and 2, noise in mode 3. Excluded areas are left silent. minlevel drops grains that are much quieter than the loudest one.',
    modes: [{label: 'Tweets, peak count'}, {label: 'Tweets, fixed frequency'}, {label: 'Noise'}],
    groups: {musical: {'Impulse': ['pkcnt', 'frq', 'chirp']}},
    params: [
      {id: 'minlevel', native: 'minlevel', type: 'number', desc: 'Drop grains quieter than the loudest by more than', unit: 'dB', range: [-60, 0], rangeText: '−60 to 0 dB; 0 keeps all grains', init: 0},
      {id: 'pkcnt', native: 'pkcnt', type: 'curve', integer: true, desc: 'Peaks in each impulse (their frequency follows the grain length)', range: [1, 200], rangeText: '1–200', init: 4, view: [1, 32], modes: [1]},
      {id: 'frq', native: 'frq', type: 'curve', integer: true, desc: 'Frequency of the peaks in each impulse (fixed)', unit: 'Hz', range: [1, 4000], rangeText: '1–4000 Hz (the usage text says 1–200)', init: 200, view: [1, 1000], modes: [2]},
      {id: 'chirp', native: 'chirp', type: 'curve', desc: 'Glide (chirp) of the impulse', range: [0, 30], rangeText: '0–30; the output may clip', init: 0, view: [0, 30], modes: [1, 2]},
      {id: 'win', flag: '-w', type: 'switch', desc: 'Window the grains (cosine-smoothed edges)'}],
    modules: [{use: 'pitchTrace'},
      {use: 'sourceRegions', file: '/exclude.txt', min: 0, zero: true, label: 'Excluded areas (exclude)', title: 'Excluded areas',
        hint: 'optional; drag across the waveform to mark an area whose grains are not replaced (left silent). With no areas the page writes 0.'}],
    argv: ['@module:sourceRegions', '@module:pitchTrace', 'minlevel', 'pkcnt', 'frq', 'chirp', 'win'],
    notes: [...P.NOTES.slice(0, 2),
      P.note('TWEET', 'TWEET finds the grains with its own copy of the FOFEX grain finder, which differs from PSOW’s, so the page shows no FOF map. The output ends at the last grain start CDP finds, a little before the end of the source. The usage text suggests “repitch getpitch 2” for the pitch data; the page uses the PSOW chain (pvoc anal 1 · repitch getpitch 1 · ptobrk withzeros), which writes the same kind of file.'),
      P.note('PSOW-023', 'Documentation. The usage text gives frq (mode 2) as 1–200; tweet.c accepts 1–4000 Hz in mode 2 and limits pkcnt (mode 1) to 1–200.'),
      P.note('PSOW-024', 'Engine. An excluded area that reaches the last grain is dropped, not left silent: tweet.c stops when the area ends past the last grain, so the output ends where the area starts (1.0–1.3 s on the 1.3 s test voice gave 0.98 s). An area inside the sound is left silent as described.')]
  });
})();
