REPITCH.process('repitchpchtotext', 'pchtotext', {
  params: [], argv: [], sourceFile: REPITCH.source, intro: 'Write the binary pitch track as native breakpoint text.',
  outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
  modules: [{use: 'pitchView'}, {use: 'textResult', name: 'pitch.txt', label: 'Pitch breakpoint text'}]
});
