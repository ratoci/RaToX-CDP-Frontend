// EXTEND SEQUENCE2 · definition for cdp-lib
// CDP: extend sequence2 infile1 infile2 [infile3 ...] outfile sequence-file attenuation [-ssplice]
//      sequence-file: line 1 = one reference MIDI pitch per input; then rows of
//      input-number  output-time  MIDI-pitch  loudness  duration.
// Uses the score editor (CDP.score): ordered source bank plus output events.
CDP.score({
  key: 'sequence2', program: 'extend', argv0: 'sequence2', title: 'SEQUENCE2', presetName: 'Sequence2',
  processId: 'cdp.extend.sequence2',
  paths: {cdp: 'Time domain › EXTEND › SEQUENCE2', soundshaper: 'Edit/Mix › EDIT › MULTI-SOURCE SEQUENCER', command: 'extend sequence2'},
  manual: 'sequence2', engine: ['extend'],
  score: {
    sourceNote: 'At its reference pitch a source plays at its original speed. Use WAVs with the same sample rate and channel count.',
    help: 'Choose a sound from the palette, then click to place full-length events. Drag its attack to change time and pitch. Drag the square at the selected event’s end to shorten it. Drag back to its natural end to restore full length.',
    splice: {flag: '-s', label: 'Cutoff splice (2–200 ms)', range: [2, 200], init: 2, error: 'Cutoff splice must be between 2 and 200 ms.'},
    attenuation: {label: 'Overall attenuation (0–1)', range: [0, 1], init: 1, error: 'Overall attenuation must be between 0 and 1.'}
  }
});
