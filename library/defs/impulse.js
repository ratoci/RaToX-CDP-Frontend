(function () {
  const {curve, integer, duration, pitch, option, process} = SYNTH_FIELDS;
  process('Impulse', 'impulse', 'impulse', {
    intro: 'Generate a train of shaped impulses. MIDI pitch sets the repetition rate and the impulse length.',
    timeline: duration([0, 7200]),
    params: [
      pitch('pitch', 'Impulse pitch', [1, 1000], 48, 'MIDI'),
      curve('chirp', 'Chirp', [0, 30], 0, '', {group: 'Shape'}),
      curve('slope', 'Envelope slope', [1, 20], 5, '', {group: 'Shape'}),
      curve('pkcnt', 'Peak count', [1, 200], 4, 'peaks', {integer: true, group: 'Shape'}),
      curve('level', 'Output level', [0, 1], .7, 'linear'),
      curve('gap', 'Relative gap', [-.99, 10], 0, 'impulse lengths', option('-g')),
      {...SYNTH_SETTINGS.rateField('srate'), flag: '-s'},
      integer('chans', 'Output channels', [1, 16], 1, '', option('-c', {common: 'channels'}))
    ],
    argv: ['@duration', 'pitch', 'chirp', 'slope', 'pkcnt', 'level', 'gap', 'sr', 'chans'],
    rollLookupRate: ({state}) => state.sr,
    check(state, {duration}) {
      if (!(duration > 0)) return 'Enter a positive output duration.';
      if (Math.round(duration * state.sr) * state.chans > 0x7fffffff) return 'CDP fault: the output exceeds the native sample count.';
      return '';
    },
    // Blocks pitches above a quarter of the sample rate, where an impulse gets too few samples.
    curveCheck({highest, ctx}) {
      if (440 * 2 ** ((highest('pitch') - 69) / 12) > ctx.state.sr / 4) return 'CDP fault: use a pitch below one quarter of the sample rate so each impulse has enough samples.';
      return '';
    },
    notes: [{id: 'IMPULSE-001', text: 'The parser accepts MIDI numbers up to 1000. Impulse generation requires enough frames for the waveform calculation. The editor also checks the output sample-count capacity.'}]
  });
})();
