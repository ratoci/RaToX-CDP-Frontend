(() => {
  const {process, requireValidPitch, getpitch} = PITCHINFO;
  process('info', {
    intro: 'Read the highest and lowest detected pitch, their times, the mean and the interval range. ' + getpitch,
    textResult: true, renderLabel: 'Show pitch statistics', outputPath: () => '',
    sourceCheck: requireValidPitch, params: [], argv: ['@out'],
    modules: [{use: 'printedResult', name: 'pitchinfo-info.txt'}, {use: 'textResult', name: 'pitchinfo-info.txt'}],
    notes: [{id: 'PITCHINFO-003', text: 'CDP skips unpitched windows in the sum but divides by the full frame count. A file with unpitched windows can therefore report a mean below its lowest detected pitch.'}]
  });
})();
