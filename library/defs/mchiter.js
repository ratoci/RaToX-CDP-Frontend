(() => {
  CDP.process({
    key: 'mchiter', program: 'mchiter', argv0: 'iter', engine: ['mchiter'], title: 'MCHITER',
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHITER', soundshaper: 'not yet verified', command: 'mchiter iter'},
    manual: 'mchiter', output: '-f', dataPanel: true,
    intro: 'Scatters repetitions of a mono sound across the output channels. Work to a target duration or set the number of repetitions. Delay, scatter, pitch, amplitude cut and fade can each vary over time.',
    modes: [{label: 'Target duration'}, {label: 'Repetition count'}],
    timeline: {
      native: 'outduration', commonDuration: true, desc: 'Target output', unit: 's', range: [0, 32767], init: d => Math.min(32767, 2 * d),
      label: mode => mode === 2 ? 'Automation span' : 'Target output (outduration, source duration to 32767 s)',
      groups: {musical: {'Timing': ['delay', 'rand'], 'Pitch variation': ['pshift'], 'Level variation': ['ampcut', 'fade']}}
    },
    params: [
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [2, 16], init: 8, common: 'channels'},
      {id: 'repetitions', native: 'repetitions', type: 'integer', desc: 'Repetitions', range: [1, 32767], init: 2, modes: [2]},
      {id: 'delay', native: 'delay', flag: '-d', type: 'curve', desc: 'Delay between repetitions', unit: 's', range: [.000002, 100],
        rangeText: '0.000002–100 s', init: d => Math.min(100, d), view: d => [.000002, Math.min(100, Math.max(1, 2 * d))],
        laneCheck: (values, c) => values.some(v => Math.round(v * c.rate) < 1) ? 'Delay must advance by at least one sample frame.' : ''},
      {id: 'rand', native: 'rand', flag: '-r', type: 'curve', desc: 'Timing scatter', range: [0, 1], init: 0},
      {id: 'pshift', native: 'pshift', flag: '-p', type: 'curve', desc: 'Pitch scatter', unit: 'semitones', range: [0, 12], init: 0},
      {id: 'ampcut', native: 'ampcut', flag: '-a', type: 'curve', desc: 'Amplitude cut', range: [0, 1], init: 0},
      {id: 'fade', native: 'fade', flag: '-f', type: 'curve', desc: 'Fade between repetitions', range: [0, 1], init: 0, flatAsValue: true},
      {id: 'gain', native: 'gain', flag: '-g', type: 'number', desc: 'Gain', range: [0, 1], rangeText: '0–1, 0 = automatic', init: 1, common: 'gain'},
      {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], rangeText: '0–32767, 0 = fresh draw', init: 0, common: 'seed'}
    ],
    argv: mode => ['outchans', mode === 1 ? '@duration' : 'repetitions', 'delay', 'rand', 'pshift', 'ampcut', 'fade', 'gain', 'seed'],
    sourceCheck: (_state, ctx) => ctx.source.channels !== 1 ? 'CDP: “File /in.wav is not of correct type (must be mono)”' : '',
    check: (_state, ctx) => ctx.mode === 1 && ctx.duration < ctx.source.d ? 'Target duration must be at least the source duration.' : '',
    modules: [{use: 'multichannelMonitor'}],
    errorHint: (_state, _ctx, message) => message.includes('No significant signal level found') ? ' · MCHITER-002: If Fade uses a curve, try a fixed value.' : '',
    notes: [
      {id: 'MCHITER-001', text: 'The usage text describes gain 0 as the default. standalone/mchiter.c defaults to 1. Gain 0 still asks CDP to estimate a gain.'},
      {id: 'MCHITER-002', text: 'With a varying fade table cdp-wasm 0.7.0 can report “No significant signal level found” (standalone/mchiter.c). The page keeps the fade curve and passes it to CDP. A fixed fade can render.'}
    ]
  });
})();
