// ENVNU EXPDECAY · envnu expdecay infile outfile starttime endtime
CDP.process({
  key: 'expdecay', program: 'envnu', argv0: 'expdecay', title: 'EXPDECAY', processId: 'cdp.envnu.expdecay',
  paths: {cdp: 'Time domain › ENVNU › EXPDECAY', soundshaper: 'not yet verified', command: 'envnu expdecay'},
  manual: 'expdecay', engine: ['envnu'], output: '-f', dataPanel: true,
  intro: 'Start an exponential fade at a point on the source waveform. CDP ends the output at the end marker or at the source end, whichever comes first.',
  params: [
    {id: 'start', native: 'starttime', type: 'number', desc: 'Decay start', unit: 's', range: [0, d => d], rangeText: '0 to source duration, before end', init: 0},
    {id: 'end', native: 'endtime', type: 'number', desc: 'Decay end', unit: 's', range: [0, Infinity], rangeText: '0 s or more, 0 or at/beyond source duration = source end', init: 0}
  ],
  markers: [
    {id: 'start', label: 'Start', get: s => s.start, set: (s, t) => { s.start = t; }, scale: (s, k) => { s.start *= k; }},
    {id: 'end', label: 'End', get: (s, c) => Math.min(s.end || c.d, c.d), set: (s, t, c) => { s.end = Math.max(1 / c.rate, t); }, scale: (s, k) => { s.end *= k; }}
  ],
  argv: ['start', 'end'],
  check: (s, c) => s.start >= Math.min(s.end || c.d, c.d) ? 'Decay end (endtime) must be after the start.' : '',
  readout: (s, c) => 'Output ends at ' + CDP.util.seconds(Math.min(s.end || c.d, c.d)) + ' · level approaches −100 dB at the end of the fade',
  notes: [{id: 'EXPDECAY-001', text: 'CDP treats an endtime of 0 as end of file, just as for an endtime past the file. EXPDECAY multiplies down towards 0.00001 (−100 dB), then ends the sound.'}]
});
