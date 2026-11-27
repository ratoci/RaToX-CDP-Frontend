// SYNTH SILENCE · CDP8 dev/synth/wave.c and dev/cdp2k/tklib1.c.
(function () {
  const settings = window.SYNTH_SETTINGS;
  CDP.process({
    key: 'silence', program: 'synth', argv0: 'silence', title: 'SILENCE', processId: 'cdp.synth.silence',
    paths: {cdp: 'Time domain › SYNTH › SILENCE', soundshaper: 'not yet verified', command: 'synth silence'},
    manual: 'silence', engine: ['synth'], input: 'none',
    intro: 'Generate a WAV of digital silence with a specified duration, sample rate and channel count.',
    params: [settings.rateField('sr'), settings.channels,
      {id: 'dur', native: 'dur', type: 'number', desc: 'Output duration', range: [.000002, 7200], unit: 's',
        init: 1, note: 'must round to at least one frame', common: 'duration'},
      settings.format],
    argv: ['sr', 'chans', 'dur'], outputPath: settings.outputPath,
    check(state) {
      if (!settings.rates.includes(state.sr)) return 'Choose a listed CDP sample rate.';
      return window.SYNTH_FAULTS?.check(state, state.dur, true) || '';
    },
    importPreset: settings.legacy('Silence', (p, {fields}) => ({...p, parameters: {
      sr: fields.sr.value, chans: fields.chans.value, dur: fields.dur.value, float: fields['-f'].value}})),
    notes: [
      {id: 'WAVE-001', text: 'SILENCE shares the native sample-count overflow with WAVE. The synth fault layer checks the duration, sample rate and channel count.'},
      {id: 'SILENCE-001', text: 'A duration can pass range validation but round to zero frames. CDP may return success with an empty output. The fault layer requires at least one frame.'}
    ]
  });
})();
