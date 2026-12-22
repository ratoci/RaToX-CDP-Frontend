REPITCH.process('repitchanalenv', 'analenv', {
  params: [], argv: [], sourceFile: CDP.analysisSource.wav,
  intro: 'Extract the loudness of every analysis window into a CDP binary envelope (.evl). Use the same analysis source to extract matching pitch or formant data.',
  notes: [{id: 'Envelope clock', text: 'repitch.c get_anal_envelope and tklib3.c get_totalamp: each output value is the sum of the amplitude components of one analysis frame, not an RMS measurement of the original audio. CDP stores the frame interval in the envelope header as milliseconds.'}],
  outputPath: () => '/out.evl', outPattern: '^out\\.evl$',
  modules: [{use: 'envelOutput', key: 'textResult', binary: () => true, name: 'analenv'}]
});
