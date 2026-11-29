// Render scenarios for SNDINFO UNITS (tests/render.js). No input sound; the printed result is compared.
module.exports = {
  program: 'sndinfo', generator: true, textStdout: true,
  list: [
    {name: 'MIDI 60 to frequency', mode: 1, argv: ['units', '1', '60']},
    {name: 'frequency to MIDI', mode: 2, parameters: {frq: 261.6}},
    {name: 'note to frequency', mode: 3, preset: {note: 'A0'}, argv: ['units', '3', 'A0']},
    {name: 'note to MIDI', mode: 4, preset: {note: 'Ebu1'}},
    {name: 'interval to ratio', mode: 9, preset: {intvl: '-m3'}, argv: ['units', '9', '-m3']},
    {name: 'ratio to semitones', mode: 7},
    {name: 'semitones to interval', mode: 15, parameters: {semit: 4}},
    {name: 'time ratio to interval', mode: 23},
    {name: 'gain to dB', mode: 24},
    {name: 'dB to gain', mode: 25},
    {name: 'delay to frequency', mode: 26},
    {name: 'note to delay', mode: 30},
    {name: 'tempo to delay', mode: 31},
    {name: 'bad note', mode: 3, preset: {note: 'H2'}, problem: /note name/}
  ]
};
