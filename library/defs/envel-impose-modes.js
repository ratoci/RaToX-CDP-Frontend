// The four source-envelope formats shared by ENVEL IMPOSE and REPLACE.
const ENVEL_IMPOSE_MODES = (() => {
  const {window, table, sourceClock, input} = ENVEL;
  // One definition for IMPOSE and REPLACE. They share modes, inputs and parameters.
  function definition(replace) {
    const envelopeFile = mode => mode === 3 || mode === 4;
    const windowModes = replace ? [1, 3, 4] : [1];
    return {
      intro: replace
        ? 'Replace the source amplitude contour with one derived from a WAV, a native envelope, or editable gain or dB breakpoints.'
        : 'Apply an envelope to the source. Load a WAV or native envelope, or draw gain or decibel breakpoints.',
      modes: ['Envelope from a WAV', 'Binary envelope (.evl)', 'Gain breakpoints', 'Decibel breakpoints'].map(label => ({label})),
      modules: [input('envelope', [2], [1])],
      timeline: sourceClock,
      params: [
        window(undefined, {modes: windowModes, init: d => Math.min(50, d * 1000)}),
        table('shape', 'envelope file', false, {modes: [3]}),
        table('decibels', 'envelope file', true, {modes: [4]})
      ],
      argv: mode => [...(envelopeFile(mode) ? [mode === 3 ? 'shape' : 'decibels'] : []), '@out', 'window'],
      ...(replace ? {notes: [ENVEL_FAULTS.replace]} : {})
    };
  }
  return definition;
})();
