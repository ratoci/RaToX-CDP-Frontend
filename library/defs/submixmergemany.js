SUBMIX_PLAIN.process('mergemany', {
  intro: 'Mix the loaded sounds from their starts. CDP measures the combined peak before writing the normalised mix.',
  modules: [SUBMIX_PLAIN.many(), {use: 'multichannelMonitor'}],
  notes: [
    SUBMIX_COMMON.note('Inputs and output', 'At least two sounds with matching channel counts and sample rates are required. CDP sums coincident samples, continues until the longest sound ends and writes one sound with the input channel count. In mixmerge.c mixmany, a first pass measures the maximum absolute sum, then a second pass scales by 1 divided by that maximum; even a quiet mix is amplified to unity peak.'),
    SUBMIX_COMMON.note('SUBMIX-025', 'Engine fault (mixmerge.c mixmany). For an exactly silent sum the maximum is zero, so the scale factor divides by zero. Two silent mono WAVs produced NaN samples in float output with exit code 0. Avoid entirely silent inputs or exact cancellation; this page retains native behaviour.')
  ]
});
