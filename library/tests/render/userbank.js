// Render scenarios for FILTER USERBANK (tests/render.js).
const bank = rows => ({filterBank: rows.map(r => typeof r === 'string' ? {comment: r} : {pitch: r[0], level: r[1], unit: r[2] || 'gain'})});
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 Hz, default settings', mode: 1, preset: bank([[220, 1], [440, .5], [660, .3]]),
      argv: ['userbank', '1', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '-t1'], tables: {'/bank.txt': '220 1\n440 0.5\n660 0.3\n'}},
    {name: 'mode 2 MIDI, dB levels, comment line, double filtering', mode: 2, parameters: {double: true, tail: .5, gain: 2},
      preset: bank([' chord', [57, 0, 'dB'], [64, -6, 'dB'], [69.5, -12, 'dB']]),
      argv: ['userbank', '2', '/in.wav', '-f/out.wav', '/bank.txt', '20', '2', '-t0.5', '-d'], tables: {'/bank.txt': '; chord\n57 0dB\n64 -6dB\n69.5 -12dB\n'}},
    {name: 'Q breakpoints', mode: 1, preset: bank([[300, 1], [900, 1]]),
      automation: {q: {curve: true, points: [[0, 5], [.5, 200]]}}},
    {name: 'stereo source, tail 0', wav: 'stereo.wav', mode: 1, parameters: {tail: 0}, preset: bank([[500, 1]])},
    {name: 'pitch above nyquist rejected', mode: 1, preset: bank([[30000, 1]]), problem: 'Filter band 1: pitch 0.1 Hz to 22050 Hz.'},
    {name: 'level below 0.001 rejected', mode: 1, preset: bank([[440, .0005]]), problem: 'Filter band 1: level 0.001 to 10000 (−60 to +80 dB).'},
    {name: 'MIDI above 127 rejected', mode: 2, preset: bank([[128, 1]]), problem: 'Filter band 1: pitch −76.23 to 127 MIDI.'},
    {name: 'response, single filtering', noise: 12, mode: 1, parameters: {tail: 0, gain: 1}, preset: bank([[300, 1], [1000, .5], [3000, .25]]),
      response: [100, 200, 300, 500, 1000, 1500, 3000, 6000, 12000]},
    {name: 'response, double filtering, Q 5', noise: 12, mode: 1, parameters: {tail: 0, gain: 1, double: true}, preset: bank([[400, 1], [2500, 2]]),
      automation: {q: {curve: false, value: 5}}, response: [100, 400, 800, 1600, 2500, 5000, 10000]}
  ]
};
