const assert = require('node:assert/strict');
const {midiHz} = require('../pitch-windows');
const first = [60, 64, 67].map(midiHz), last = [40, 45, 50].map(midiHz);

module.exports = {
  program: 'synth', generator: true,
  afterRender: async (page, scenario) => {
    if (scenario.mode === 3) {
      assert.equal(await page.evaluate(() => CDP.page.result.d), 3);
    }
  },
  list: [
    {name: 'MIDI chord', parameters: {dur: .15}, argv: ['chord', '1', '/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'frequency chord, stereo', mode: 2, parameters: {sr: 48000, chans: 2, dur: .15},
      tables: {'/hertz.txt': '220 275 330\n'}},
    {name: 'floating-point MIDI chord', parameters: {dur: .15, float: true},
      argv: ['chord', '1', '-f/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'mode 3 plays both MIDI chords in their respective halves', mode: 3, parameters: {dur: 3},
      preset: {chords: '60 64 67\n-100\n40 45 50\n'},
      tables: {'/chords.txt': '60 64 67\n-100\n40 45 50\n'},
      pitchWindows: [[.2, .6, first], [1.29, 1.49, first], [1.51, 1.71, last], [2.4, 2.8, last]]},
    {name: 'CHORD-002 blocks a three-chord file before rendering', mode: 3,
      preset: {chords: '60 64 67\n-100\n52 57 65\n-120\n40 45 50\n'},
      problem: 'CDP fault CHORD-002: mode 3 accepts at most two chords here. With a longer sequence, CDP plays only the first and last chord.'}
  ]
};
