(() => {
  const N = SUBMIX_PLAIN;
  N.process('inbetween2', {
    intro: 'Produce intermediate sounds by aligning and interpolating wavesets between zero crossings. The cutoff controls the shortest accepted cycle.',
    params: [N.count, {id: 'cutoff', native: 'cutoff', desc: 'Highest frequency of an accepted cycle', type: 'number',
      unit: 'Hz', range: [10, (_d, rate) => rate / 2], rangeText: '10 Hz to Nyquist', init: (_d, rate) => Math.min(8000, rate / 2)}],
    modules: [SUBMIX_COMMON.sources(([first]) => first.channels === 1 ? '' : 'INBETWEEN2 needs a mono first sound.'), {use: 'numberedWavs'}, {use: 'multichannelMonitor'}],
    argv: ['count', 'cutoff'], outPattern: N.numbered,
    notes: [SUBMIX_COMMON.note('SUBMIX-010', 'submix/ap_mix.c accepts a mono first sound. A multichannel second sound can pass the native parser and its interleaved samples are treated as one waveform.')]
  });
})();
