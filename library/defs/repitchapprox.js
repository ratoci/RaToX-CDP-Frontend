(() => {
  const R = REPITCH;
  const hasTable = (ctx, id) => '/' + id + '.txt' in ctx.command().tables;
  // One optional scan range with the minimum number of analysis windows CDP needs.
  const timeRange = (id, flag, desc, minWindows, value) => ({
    id, native: id, flag, type: 'curve', desc, unit: 'ms',
    range: [(...args) => minWindows * R.frameMs(...args), d => d * 1000],
    rangeText: (minWindows === 1 ? 'one analysis window' : 'eight analysis windows') + ' to file length, in ms',
    init: (d, rate, channels, s) => Math.min(d * 1000, Math.max(value, minWindows * R.frameMs(d, rate, channels, s))),
    view: [0, 250], activeWhen: state => state['use_' + id]
  });
  const enable = (id, text) => ({id: 'use_' + id, native: id, type: 'switch', desc: text, init: false});
  R.contour('approx', {
    intro: 'Make a new pitch contour by varying pitches and moving the original turning points. Leave a setting off to use CDP’s default.',
    params: [
      enable('prange', 'Set pitch deviation'),
      enable('trange', 'Set turning-point deviation'),
      enable('srange', 'Set the contour scan interval'),
      {id: 'prange', native: 'prange', flag: '-p', type: 'curve', desc: 'Pitch deviation', unit: 'semitones',
        range: [0, 96], init: 0.38, view: [0, 12], activeWhen: s => s.use_prange},
      timeRange('trange', '-t', 'Turning-point deviation', 1, 50),
      timeRange('srange', '-s', 'Contour scan interval', 8, 100)
    ],
    groups: {musical: {'Pitch deviation': ['prange'], 'Contour timing': ['trange', 'srange']}},
    argv: ['prange', 'trange', 'srange'],
    readout: (s, ctx) => {
      const bad = ['trange', 'srange'].filter(id => hasTable(ctx, id));
      return bad.length ? 'CDP misreads ' + bad.join(' and ') + ' curves in milliseconds. Use a fixed value for correct timing.' : '';
    },
    errorHint: (s, ctx, error) => hasTable(ctx, 'srange') && /scanning-contour/.test(error) ?
      ' (use a fixed contour scan interval.)' : '',
    notes: [{id: 'REPITCH-004', text: 'Engine. For trange and srange curves, CDP scales the table times instead of converting the values from ms to seconds. trange can move turning points far past the input length. srange can fail with “scanning-contour time_scale too long for this data”. Fixed values work. The curve controls still send native breakpoints.'}]
  }, {previous: true});
})();
