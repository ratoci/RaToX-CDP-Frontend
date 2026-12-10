(() => {
  const S = SPECTRAL;
  S.process('FORMANTS', 'formantsget', 'formants', 'get', {
    intro: 'Extract the evolving spectral envelope and save the binary formant file for FORMANTS PUT or SEE.',
    textResult: true, resultTitle: 'Formant data', outputPath: () => '/out.for', outPattern: '^out\\.for$',
    params: S.formants, argv: ['@out', ...S.formantArgs],
    modules: [{use: 'formantFileResult', key: 'textResult', suffix: 'formants-get'}],
    notes: [FORMANTS.quickNote]
  });
})();
