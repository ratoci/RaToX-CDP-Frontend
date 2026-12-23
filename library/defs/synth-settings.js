// Field definitions shared by source-free synthesis pages.
window.SYNTH_SETTINGS = {
  rates: [16000, 22050, 24000, 32000, 44100, 48000, 88200, 96000],
  // The sample-rate choice.
  rateField(native, rates = this.rates) {
    return {id: 'sr', native, type: 'choice', desc: 'Sample rate', optionValues: rates,
      options: rates.map(rate => rate.toLocaleString('en') + ' Hz'), rangeText: rates.join(', ') + ' Hz', init: 44100};
  },
  channels: {id: 'chans', native: 'chans', type: 'integer', desc: 'Output channels', range: [1, 16], init: 1, common: 'channels'},
  format: {id: 'float', flag: '-f', type: 'switch', desc: 'Output format', states: ['16-bit PCM', '32-bit float']},
  outputPath: (_mode, state) => state.float ? '-f/out.wav' : '/out.wav',
  // Converts a preset of an earlier page with the given function.
  legacy(process, convert) {
    return (preset, _ctx, current) => {
      if (preset?.process !== process || preset.version !== 1) return preset;
      const old = preset.states?.[preset.mode];
      if (!old?.fields) throw Error('Choose a ' + process + ' preset.');
      return convert({...current(), name: preset.name}, old);
    };
  }
};
