// SFECHO ECHO · definition for cdp-lib
// CDP: sfecho echo insndfile outsndfile delay attenuation totaldur [-rrand] [-ccutoff]
// CDP reads delay, attenuation and rand at the end of each copy; its automation clock counts copied audio and skips the gaps.
CDP.process({
  key: 'echo', program: 'sfecho', argv0: 'echo', title: 'SFECHO', processId: 'cdp.sfecho.echo',
  paths: {cdp: 'Time domain › EXTEND › SFECHO ECHO', soundshaper: 'Soundfile › REVERB/DELAY › ECHOES', command: 'sfecho echo'},
  manual: 'sfecho', engine: ['sfecho'], output: '-f',
  intro: 'Place whole copies after the source. CDP reads spacing and timing scatter at the end of each copy. Its automation clock counts copied audio and skips the silent gaps.',
  timeline: {native: 'totaldur', desc: 'Output ceiling', unit: 's', range: [0, 32767], init: d => Math.min(d * 3, d + 3600), label: () => 'Output ceiling (totaldur, 2 × source to source + 3600 s)'},
  params: [
    {id: 'cutoff', native: 'cutoff', flag: '-c', type: 'number', desc: 'Cutoff', unit: 'dB', range: [-96, -6], init: -96},
    {id: 'spacing', native: 'delay', type: 'curve', desc: 'Onset spacing', unit: 's', range: [d => d, 3600], rangeText: 'source duration to 3600 s', init: d => d * 1.25, view: d => [d, Math.min(3600, Math.max(d + .5, 2 * d))]},
    {id: 'atten', native: 'attenuation', type: 'curve', desc: 'Attenuation', unit: '×', range: [0, 1], init: .5},
    {id: 'rand', native: 'rand', flag: '-r', type: 'curve', desc: 'Timing scatter', range: [0, 1], init: 0}
  ],
  argv: ['spacing', 'atten', '@duration', 'rand', 'cutoff'],
  check: (s, c) => c.duration < 2 * c.source.d || c.duration > c.source.d + 3600 ? 'Set the output ceiling between ' + CDP.util.fmt(2 * c.source.d) + ' and ' + CDP.util.fmt(c.source.d + 3600) + ' s.' : ''
});
