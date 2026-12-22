// Render scenarios for FILTER ITERATED (tests/render.js).
const bank = rows => ({filterBank: rows.map(r => typeof r === 'string' ? {comment: r} : {pitch: r[0], level: r[1], unit: r[2] || 'gain'})});
const BB = {CDP_MEMORY_BBSIZE: '20480'};
module.exports = {
  program: 'filter', wav: 'mono-b.wav',
  list: [
    {name: 'short source, CDP default buffer', mode: 1, preset: bank([[220, 1], [440, .5], [660, .3]]), env: null,
      argv: ['iterated', '1', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '0.3', '4'], tables: {'/bank.txt': '220 1\n440 0.5\n660 0.3\n'}},
    {name: 'ITERATED-001: 88,200-sample source runs with CDP_MEMORY_BBSIZE', wav: 'mono-a.wav', mode: 1, preset: bank([[300, 1], [900, .5]]),
      env: BB, plainFails: /Failed to read all of source file/},
    {name: 'ITERATED-001: stereo source', wav: 'stereo.wav', mode: 1, parameters: {dur: 5}, preset: bank([[500, 1]]), env: BB, plainFails: /Failed to read all of source file/},
    {name: 'mode 2 MIDI, dB levels, flags -s -d -e -n, gain 2', mode: 2, parameters: {prescale: .5, double: true, expdecay: true, nonorm: true, gain: 2, delay: .25, dur: 3},
      preset: bank([' chord', [57, 0, 'dB'], [64, -6, 'dB']]),
      argv: ['iterated', '2', '/in.wav', '-f/out.wav', '/bank.txt', '20', '2', '0.25', '3', '-s0.5', '-d', '-e', '-n'], tables: {'/bank.txt': '; chord\n57 0dB\n64 -6dB\n'}},
    {name: 'negative prescale, -i alone', mode: 1, parameters: {prescale: -1, nointerp: true}, preset: bank([[440, 1]])},
    {name: 'random delay, pitch and level (different each render)', mode: 1, parameters: {rand: .5, pshift: 2, ashift: .5}, preset: bank([[440, 1]]), random: true, randomLength: true,
      argv: ['iterated', '1', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '0.3', '4', '-r0.5', '-p2', '-a0.5']},
    {name: 'random level only: same length as the direct run', mode: 1, parameters: {ashift: .8}, preset: bank([[440, 1]]), random: true},
    {name: 'ITERATED-002: delay under half a sample blocked', mode: 1, parameters: {delay: .00001}, preset: bank([[440, 1]]), problem: /^CDP fault: a delay of/},
    {name: 'ITERATED-001: source too long even for the largest buffer', noise: 40, mode: 1, parameters: {dur: 41}, preset: bank([[440, 1]]), problem: /^CDP fault: the source is too long/},
    {name: 'output shorter than the source rejected', mode: 1, parameters: {dur: 1}, preset: bank([[440, 1]]), problem: /dur|Output duration/},
    {name: 'pitch above nyquist rejected', mode: 1, preset: bank([[30000, 1]]), problem: 'Filter band 1: pitch 0.1 Hz to 22050 Hz.'}
  ]
};
