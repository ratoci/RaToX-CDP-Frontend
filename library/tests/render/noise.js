module.exports = {
  program: 'synth', generator: true,
  list: [
    {name: 'white noise, fixed amplitude and PCM16', duration: .1,
      automation: {amp: {value: .6}}, argv: ['noise', '/out.wav', '44100', '1', '0.1', '-a0.6']},
    {name: 'two channels, float with amplitude automation', duration: .2, parameters: {sr: 48000, chans: 2, float: true},
      automation: {amp: {curve: true, points: [[0, 0], [.1, .5], [.2, 0]]}},
      argv: ['noise', '-f/out.wav', '48000', '2', '0.2', '-a/amp.txt'],
      tables: {'/amp.txt': '0 0\n0.1 0.5\n0.2 0\n'}},
    {name: 'native sample-count overflow blocked', duration: 7200, parameters: {sr: 96000, chans: 16},
      problem: 'CDP fault WAVE-001: this duration, sample rate and channel count exceed the native sample-count limit.'}
  ]
};
