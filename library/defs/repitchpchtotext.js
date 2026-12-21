REPITCH.process('repitchpchtotext', 'pchtotext', {
  params: [], argv: [], sourceFile: REPITCH.source, intro: 'Write the binary pitch track as native breakpoint text.',
  notes: [{id: 'Converted pitch data', text: 'repitch.c convert_pitch_from_binary_to_text calls interpolate_pitch before making the breakpoint table. Silent and unpitched gaps are filled from valid pitches; a track without any valid pitch is refused. The output is tab-separated time in seconds and pitch in Hz, not a window-for-window dump of the original markers.'}],
  outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
  modules: [{use: 'pitchView'}, {use: 'textResult', name: 'pitch.txt', label: 'Pitch breakpoint text'}]
});
