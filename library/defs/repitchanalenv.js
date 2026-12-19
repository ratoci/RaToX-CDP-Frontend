REPITCH.process('repitchanalenv', 'analenv', {
  params: [], argv: [], sourceFile: CDP.analysisSource,
  intro: 'Extract the loudness of every analysis window into a CDP binary envelope (.evl). Use the same analysis source to extract matching pitch or formant data.',
  outputPath: () => '/out.evl', outPattern: '^out\\.evl$',
  modules: [{use: 'envelOutput', key: 'textResult', binary: () => true, name: 'analenv'}]
});
