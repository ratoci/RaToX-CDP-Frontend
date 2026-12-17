(() => {
  CDP.process({
    key: 'mton', program: 'mton', argv0: 'mton', engine: ['mton'], title: 'MTON',
    paths: {cdp: 'Time domain › MULTICHANNEL › MTON', soundshaper: 'not yet verified', command: 'mton mton'},
    manual: 'mton',
    intro: 'Copies one mono sound to each channel of a multichannel WAV. Every output channel contains the same signal.',
    params: [
      {id: 'outchans', native: 'outchans', common: 'channels', type: 'integer', desc: 'Output channels', range: [2, 16], rangeText: '2–16', init: 8}
    ],
    argv: ['outchans'],
    sourceCheck: (_state, ctx) => ctx.source.channels !== 1 ? 'CDP: “File /in.wav is not of correct type (must be mono)”' : '',
    modules: [{use: 'multichannelMonitor'}]
  });
})();
