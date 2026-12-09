(() => {
  const {process, requireValidPitch, getpitch} = PITCHINFO;
  process('zeros', {
    intro: 'Check the pitch track for frames that CDP marked as unpitched. ' + getpitch,
    textResult: true, renderLabel: 'Check unpitched frames', outputPath: () => '',
    sourceCheck: requireValidPitch, params: [], argv: ['@out'],
    modules: [{use: 'printedResult', name: 'pitchinfo-zeros.txt'}, {use: 'textResult', name: 'pitchinfo-zeros.txt'}],
    notes: [{id: 'PITCHINFO-006', text: 'The check requires at least one detected pitch. CDP reports “No valid pitches found in input data” for a completely unpitched file.'}]
  });
})();
