(() => {
  const minimumGain = 1 / 32767;
  CDP.process({
    key: 'mchanrev', program: 'mchanrev', argv0: 'mchanrev', engine: ['mchanrev'], title: 'MCHANREV',
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHANREV', soundshaper: 'not yet verified', command: 'mchanrev mchanrev'},
    manual: 'mchanrev',
    intro: 'Spreads echoes from a mono source around the output channels. Fractional centre positions place the image between speakers. Positions below 1 lie between the last channel and channel 1.',
    params: [
      {id: 'gain', native: 'gain', common: 'gain', type: 'number', desc: 'Input gain', range: [minimumGain, 1], rangeText: '1/32767 to 1', init: .645654},
      {id: 'roll_off', native: 'roll_off', type: 'number', desc: 'Echo roll-off', range: [minimumGain, 1], rangeText: '1/32767 to 1', init: 1},
      {id: 'size', native: 'size', type: 'number', desc: 'Room size factor', range: [(_duration, rate) => .2 / rate, 100], rangeText: '0.2 / sample rate to 100', init: 1},
      {id: 'count', native: 'count', type: 'integer', desc: 'Echo count', range: [2, 1000], rangeText: '2–1000', init: 23},
      {id: 'outchans', native: 'outchans', common: 'channels', type: 'integer', desc: 'Output channels', range: [2, 16], rangeText: '2–16', init: 2},
      {id: 'centre', native: 'centre', type: 'number', desc: 'Centre position', range: [0, 16], rangeText: '0 to outchans, fractional', init: 1},
      {id: 'spread', native: 'spread', type: 'number', desc: 'Echo spread in channels', range: [2, 16], rangeText: '2 to outchans, fractional', init: 2}
    ],
    argv: ['gain', 'roll_off', 'size', 'count', 'outchans', 'centre', 'spread'],
    sourceCheck: (_state, ctx) => ctx.source.channels !== 1 ? 'CDP: “File /in.wav is not of correct type (must be mono)”' : '',
    check(state) {
      if (state.centre > state.outchans) return 'CDP: “Reverberation Centre is not amongst output channels.”';
      if (state.spread > state.outchans) return 'CDP: “Reverberation Spread is greater than number of output channels.”';
      return '';
    },
    modules: [{use: 'multichannelMonitor'}],
    notes: [
      {id: 'MCHANREV-001', text: 'The usage descriptions put size before roll_off. The engine reads gain, roll_off, size, count, outchans, centre, spread, with defaults 0.645654, 1, 1, 23, 2, 1, 2 (standalone/mchanrev.c).'},
      {id: 'MCHANREV-002', text: 'The manual describes stereo inputs. The command-line parser in standalone/mchanrev.c rejects them, and cdp-wasm 0.7.0 returns the same mono-only error. The page accepts mono.'}
    ]
  });
})();
