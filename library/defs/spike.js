// SPIKE loads one peak time or a native file containing trough/peak/trough triplets.
(() => {
  const {define, number, curve, choice, sourceClock} = ENVEL;
  define('spike', {
    program: 'spike',
    intro: 'Create a sharply peaked envelope. Set one peak time or give a file of trough, peak and trough triplets.',
    timeline: sourceClock,
    params: [
      choice('peakForm', 'Peak input (peaks, time or triplet file)', ['One peak time', 'Triplet file'], 0, {args: ['', '']}),
      number('peak', 'peak', 'Peak time', [0, d => d], d => d / 2, {unit: 's', rangeText: '0 s to source duration', activeWhen: s => s.peakForm === 0}),
      curve('up', 'upslope', 'Rise exponent', [1, 100], 20, {group: 'Slope'}),
      curve('down', 'downslope', 'Fall exponent', [1, 100], 20, {group: 'Slope'}),
      number('maxup', 'maxup', 'Maximum rise time', [0, 1], 0, {flag: '-u', unit: 's', note: '0 = unlimited'}),
      number('maxdown', 'maxdown', 'Maximum fall time', [0, 1], 0, {flag: '-d', unit: 's', note: '0 = unlimited'}),
      {id: 'normalise', flag: '-n', type: 'switch', desc: 'Match all peaks to the loudest'}
    ],
    modules: [{use: 'textFile', key: 'triplets', file: '/peaks.txt', label: 'Peaks (peaks, trough–peak–trough triplets in source seconds)',
      init: '0 0.25 0.5\n0.5 0.75 1\n', activeWhen: s => s.peakForm === 1}],
    argv: ['@out', 'peak', '@module:triplets', 'up', 'down', 'maxup', 'maxdown', 'normalise'],
    check: (s, c) => s.peakForm === 1 ? ENVEL_FAULTS.spikeTimes(c.command().tables['/peaks.txt'], c.d) : '',
    notes: [ENVEL_FAULTS.spike]
  });
})();
