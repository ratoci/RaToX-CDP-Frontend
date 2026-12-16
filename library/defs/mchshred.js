(() => {
  const minimumChunk = rate => (256 * 3) / rate;
  CDP.process({
    key: 'mchshred', program: 'mchshred', argv0: 'shred', engine: ['mchshred'], title: 'MCHSHRED',
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHSHRED', soundshaper: 'not yet verified', command: 'mchshred shred'},
    manual: 'mchshred',
    intro: 'Cuts a sound into chunks, reorders them, and distributes them across output channels. Shredding again uses the output of the previous pass. Choose a mono source and an output channel count, or use the channel count of a multichannel source.',
    modes: [{label: 'Mono to multichannel'}, {label: 'Shred a multichannel source'}],
    refreshInitials: true,
    params: [
      {id: 'repeats', native: 'repeats', type: 'integer', desc: 'Shredding passes', range: [1, 10000], init: 1},
      {id: 'chunklen', native: 'chunklen', type: 'number', desc: 'Average chunk length', unit: 's',
        range: [(_duration, rate) => minimumChunk(rate), d => d / 2 - .000002],
        rangeText: '768 sample frames to half the source duration − 0.000002 s', init: (d, rate) => Math.max(d / 8, minimumChunk(rate))},
      {id: 'scatter', native: 'scatter', type: 'number', desc: 'Cut scatter', range: [0, 8],
        rangeText: '0–8, at most the rounded source duration ÷ chunklen', init: 1},
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [2, 16], init: 8, common: 'channels', modes: [1]}
    ],
    argv: ['repeats', 'chunklen', 'scatter', 'outchans'],
    sourceCheck: (_state, ctx) => (ctx.mode === 1) !== (ctx.source.channels === 1) ?
      'CDP: “File /in.wav does not have correct number of channels for this mode”' : '',
    check: (state, ctx) => state.scatter > Math.round(ctx.source.d / state.chunklen) ?
      'CDP: “Scatter value cannot be greater than infileduration/chunklength.”' : '',
    modules: [{use: 'multichannelMonitor'}],
    notes: [
      {id: 'MCHSHRED-001', text: 'The usage gives a scatter maximum of duration ÷ chunklen. standalone/mchshred.c caps scatter at 8 and checks against the rounded chunk count. The page uses both limits.'}
    ]
  });
})();
