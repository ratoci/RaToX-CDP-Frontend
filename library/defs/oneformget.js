(() => {
  const S = SPECTRAL;
  S.process('ONEFORM', 'oneformget', 'oneform', 'get', {
    sourceFile: CDP.wavInput(FORMANTS.source, 'formants'),
    intro: 'Extract one envelope from a native FORMANTS GET file for ONEFORM PUT or COMBINE.',
    params: [S.number('time', 'Time of envelope', [0, d => d], d => d / 2, 's', {rangeText: '0 s to formant file duration'})],
    argv: ['time'],
    textResult: true, resultTitle: 'Single formant file', outputPath: () => '/out.for', outPattern: '^out\\.for$',
    modules: [{use: 'formantFileResult', key: 'textResult', suffix: 'oneform-get', help: 'Load this envelope in ONEFORM PUT or COMBINE.'}],
    notes: [{id: 'ONEFORM-001', text: 'CDP accepts time up to its file-duration limit. At the end it can report “FAILED TO FIND THE SPECIFIED FORMANT” because no frame starts there. Pick a time inside the file.'}]
  });
})();
