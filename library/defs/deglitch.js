(() => {
  const {define, field, toggle} = HOUSEKEEP;
  const oneSample = (_d, rate, channels) => 1000 * channels / rate;
  define('deglitch', {
    intro: 'Silence short glitches surrounded by low-level signal. The search measures the average absolute level over the selected window.',
    params: [
      field('glitch', 'glitch', 'Maximum glitch duration', [oneSample, 1000], 10, {unit: 'ms', rangeText: '1000 × input channels / sample rate to 1000 ms'}),
      field('silence', 'sil', 'Minimum silence each side', [.3, 1000], 30, {unit: 'ms'}),
      field('threshold', 'thresh', 'Maximum silence level', [0, 1], .005, {unit: 'linear'}),
      field('splice', 'splice', 'Splice length', [0, 50], 2, {unit: 'ms', common: 'splice', note: 'at most half the minimum silence'}),
      field('window', 'window', 'Detection window', [oneSample, 4], 1, {unit: 'ms', rangeText: '1000 × input channels / sample rate to 4 ms'}),
      toggle('details', '-s', 'List detected glitches in the render log')
    ],
    argv: ['glitch', 'silence', 'threshold', 'splice', 'window', 'details'],
    check: (s, {rate}) => 2 * Math.max(1, Math.round(s.splice * rate / 1000)) > Math.max(1, Math.round(s.silence * rate / 1000))
      ? 'The rounded splice must be at most half the rounded minimum silence.' : '',
    notes: [{id: 'HOUSEKEEP-DEGLITCH-001', text: 'The help suggests a zero-length splice for a zero threshold. The engine rounds a splice of 0 ms to one sample.'}]
  });
})();
