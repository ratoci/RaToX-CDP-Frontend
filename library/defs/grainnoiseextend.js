// GRAIN NOISE_EXTEND · definition for cdp-lib
// CDP: grain noise_extend inf outf duration minfrq mindur maxdur [-ggate] [-x]
// Types "dddd", option -g "d" (not in the usage text), switch -x (cdp2k/parstruct.c SSSS_EXTEND).
// Ranges (cdp2k/tklib1.c): duration 0.01–32767 s (10), minfrq 1000 Hz–nyquist (6000), mindur 0–50 ms (50),
// maxdur 0–source duration (1 s or the duration), -g 0–1 (0).
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainnoiseextend', ...GRAIN_CMD('grain', 'noise_extend'), title: 'GRAIN NOISE_EXTEND', processId: 'cdp.grain.noise_extend',
    paths: G.paths('NOISE_EXTEND', 'grain noise_extend'), manual: 'grainnoiseextend',
    intro: 'Finds the first noise component of the sound (for example a sibilant) and extends it to the given duration. Only the first noise CDP finds is extended.',
    params: [
      {id: 'dur', native: 'duration', type: 'number', desc: 'Duration of the extended noise', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 3},
      {id: 'minfrq', native: 'minfrq', type: 'number', desc: 'Lowest frequency accepted as noise', unit: 'Hz', range: [1000, (_d, r) => r / 2], rangeText: '1000 Hz to half the sample rate', init: 6000},
      {id: 'mindur', native: 'mindur', type: 'number', desc: 'Shortest noise accepted', unit: 'ms', range: [0, 50], rangeText: '0–50 ms', init: 5},
      {id: 'maxdur', native: 'maxdur', type: 'number', desc: 'Longest noise accepted', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => Math.min(1, d)},
      {id: 'sgate', native: 'gate', flag: '-g', type: 'number', desc: 'Wavesets peaking below this level are not tested as noise', range: [0, 1], rangeText: '0–1; 0 = flag left out', init: 0, omitWhen: s => !s.sgate},
      {id: 'only', flag: '-x', type: 'switch', desc: 'Keep only the extended noise'}],
    argv: ['dur', 'minfrq', 'mindur', 'maxdur', 'sgate', 'only'],
    notes: [
      G.note('NOISE_EXTEND-001', 'Engine. On some sounds CDP does not finish (a test sound of short filtered-noise bursts ran for over a minute without output). Use Cancel; changing minfrq, mindur or maxdur may help.'),
      G.note('NOISE_EXTEND-002', 'Documentation. CDP also takes -g gate (0–1, default 0), which neither the usage text nor the manual lists. The manual gives mindur in ms and maxdur in seconds, as CDP reads them.')]
  });
})();
