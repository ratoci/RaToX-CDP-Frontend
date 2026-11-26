// EXTEND DRUNK · definition for cdp-lib
// CDP: extend drunk 1 infile outfile outdur locus ambitus step clock [-ssplicelen] [-cclokrand] [-ooverlap] [-rseed]
//      extend drunk 2 infile outfile outdur locus ambitus step clock mindrnk maxdrnk [-ssplicelen] [-cclokrand] [-ooverlap] [-rseed] [-llosober] [-hhisober]
// locus is a source position: a click on the source waveform sets it at the timeline cursor.
CDP.process({
  key: 'drunk', program: 'extend', argv0: 'drunk', title: 'DRUNK', processId: 'cdp.extend.drunk',
  paths: {cdp: 'Time domain › EXTEND › DRUNK', soundshaper: 'Soundfile › RE-ORDER › DRUNK', command: 'extend drunk'},
  manual: 'drunk', engine: ['extend'],
  intro: 'At the output cursor, click the source waveform to set locus. Shading shows the ambitus on either side. Each segment reads forwards.',
  modes: [{label: 'Drunken walk'}, {label: 'Walk with sober passages'}],
  timeline: {native: 'outdur', desc: 'Minimum output', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: d => Math.min(d, 32767), sourceLocation: 'loc'},
  params: [
    {id: 'splice', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice', unit: 'ms', range: [1, d => Math.min(5000, 500 * d)], rangeText: '1 ms to the lesser of 5000 ms or half the source', init: 15, common: 'splice'},
    {id: 'seed', native: 'seed', flag: '-r', type: 'integer', desc: 'Random seed', range: [0, 32767], init: 0, common: 'seed'},
    {id: 'loc', native: 'locus', type: 'curve', desc: 'Centre', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: 0},
    {id: 'ambitus', native: 'ambitus', type: 'curve', desc: 'Half-width', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => Math.min(1, d)},
    {id: 'step', native: 'step', type: 'curve', desc: 'Maximum step', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => Math.min(.02, d)},
    {id: 'clock', native: 'clock', type: 'curve', desc: 'Segment clock', unit: 's', range: [.03, d => d], rangeText: '0.03 s–source duration', init: d => Math.min(.06, d),
      laneCheck: (v, c) => v.some(x => Math.round(x * c.rate) <= 2 * Math.round(c.state.splice * c.rate / 1000)) ? 'Clock must exceed twice the splice length.' : ''},
    {id: 'clokrand', native: 'clokrand', flag: '-c', type: 'curve', desc: 'Clock randomisation', range: [0, 1], rangeText: '0–1', init: 0},
    {id: 'overlap', native: 'overlap', flag: '-o', type: 'curve', desc: 'Overlap', range: [0, .99], rangeText: '0–0.99', init: 0},
    {id: 'mindrnk', native: 'mindrnk', type: 'curve', desc: 'Minimum walk ticks', unit: 'ticks', range: [1, 32767], rangeText: '1–32767', init: 10, integer: true, clearRounds: true, view: [1, 32], modes: [2]},
    {id: 'maxdrnk', native: 'maxdrnk', type: 'curve', desc: 'Maximum walk ticks', unit: 'ticks', range: [1, 32767], rangeText: '1–32767', init: 30, integer: true, clearRounds: true, view: [1, 32], modes: [2]},
    {id: 'losober', native: 'losober', flag: '-l', type: 'curve', desc: 'Minimum sober duration', unit: 's', range: [.000002, d => d + .000002], rangeText: 'positive seconds, up to source duration', init: d => Math.min(.25, d), modes: [2]},
    {id: 'hisober', native: 'hisober', flag: '-h', type: 'curve', desc: 'Maximum sober duration', unit: 's', range: [.000002, d => d + .000002], rangeText: 'positive seconds, up to source duration', init: d => Math.min(1.5, d), modes: [2]}
  ],
  modules: [{use: 'sourceWindow', loc: 'loc', radius: 'ambitus'}],
  argv: m => ['@duration', 'loc', 'ambitus', 'step', 'clock', ...(m === 2 ? ['mindrnk', 'maxdrnk'] : []), 'splice', 'clokrand', 'overlap', 'seed', ...(m === 2 ? ['losober', 'hisober'] : [])]
});
