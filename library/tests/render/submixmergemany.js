const second = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'submix', wav: 'mono-a.wav',
  list: [
    {name: 'Mix three sounds', auxWavs: [second, {selector: '#lsAdd', file: 'mono-a.wav', path: '/in3.wav'}],
      argv: ['mergemany', '/in.wav', '/in2.wav', '/in3.wav', '/out.wav']},
    {name: 'Require matching channel counts', auxWavs: [second, {selector: '#lsAdd', file: 'stereo.wav', path: '/in3.wav'}],
      problem: /same number of channels/}
  ]
};
