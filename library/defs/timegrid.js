// ENVEL TIMEGRID writes native out_0.wav, out_1.wav, … in grid order.
(() => {
  const {define, integer, curve, sourceClock} = ENVEL;
  define('timegrid', {
    intro: 'Distribute successive windows of the source among staggered WAVs. Each window remains at its original time and each grid contains silence between its windows.',
    timeline: sourceClock,
    params: [
      integer('count', 'gridcnt', 'Number of grids', [2, 32], 4),
      curve('width', 'gridwidth', 'Window length', [.002, 10], .1, {unit: 's', group: 'Timing'}),
      curve('splice', 'splicelen', 'Splice length', [2, 1000], 3, {unit: 'ms', group: 'Timing'})
    ],
    modules: [{use: 'numberedWavs', label: 'Grid file'}],
    argv: ['count', 'width', 'splice'],
    outPattern: '^out_\\d+\\.wav$',
    curveCheck: ({highest, lowest}) => highest('splice') >= lowest('width') * 1000 ? 'The longest splice must be shorter than the shortest grid window.' : ''
  });
})();
