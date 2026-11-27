module.exports = {
  program: 'synth', generator: true,
  list: [
    {name: 'MIDI chord', parameters: {dur: .15}, argv: ['chord', '1', '/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'frequency chord, stereo', mode: 2, parameters: {sr: 48000, chans: 2, dur: .15},
      tables: {'/hertz.txt': '220 275 330\n'}},
    {name: 'floating-point MIDI chord', parameters: {dur: .15, float: true},
      argv: ['chord', '1', '-f/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'MIDI chord sequence', mode: 3, parameters: {dur: .2}, tables: {'/chords.txt': '60 64 67 -100 62 65 69\n'}}
  ]
};
