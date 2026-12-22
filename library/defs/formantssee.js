(() => {
  const S = SPECTRAL;
  S.process('FORMANTS', 'formantssee', 'formants', 'see', {
    ...FORMANTS.display('formants-see'), sourceFile: CDP.wavInput(FORMANTS.source, 'formants'),
    intro: 'Load a binary formant file made by FORMANTS GET and view the pseudo-WAV. The displayed values show envelope shape.',
    params: [S.toggle('verbose', '-v', 'Show formant band centres')], argv: ['verbose']
  });
})();
