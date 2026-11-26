// EXTEND BAKTOBAK · definition for cdp-lib
// CDP: extend baktobak infile outfile join_time splice-length
CDP.process({
  key: 'baktobak', program: 'extend', argv0: 'baktobak', title: 'BAKTOBAK', processId: 'cdp.extend.baktobak',
  paths: {cdp: 'Time domain › EXTEND › BAKTOBAK', soundshaper: 'Soundfile › EXTEND/SEGMENT › BACK-TO-BACK', command: 'extend baktobak'},
  manual: 'baktobak', engine: ['extend'], output: '-f',
  intro: 'Choose where the reversed tail meets the forward tail. Move the join on the waveform to hear how much of the attack survives.',
  params: [
    {id: 'join', native: 'join_time', type: 'number', desc: 'Join in source', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d / 2},
    {id: 'splice', native: 'splice-length', type: 'number', desc: 'Splice', unit: 'ms', range: [.01, d => Math.min(5, d) * 1000], rangeText: '0.01 ms to the lesser of 5000 ms or the source', init: d => Math.min(15, d * 250), common: 'splice'}
  ],
  argv: ['join', 'splice'],
  markers: [{id: 'join', get: s => s.join, set: (s, t) => { s.join = t; }, scale: (s, k) => { s.join *= k; }}],
  check: (s, c) => s.join <= s.splice / 2000 ? 'Place the join later than half the splice length.' : Math.round(s.join * c.source.rate) >= Math.round(c.source.d * c.source.rate) ? 'Place the join before the final sample.' : '',
  readout: (s, c) => 'Source tail from join to end · ' + CDP.util.seconds(c.source.d - s.join)
});
