module.exports = {
  program: 'submix', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/out',
  list: [{name: 'Two waveset interpolations', auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'},
    parameters: {count: 2, cutoff: 8000}, argv: ['inbetween2', '/in.wav', '/in2.wav', '/out.wav', '2', '8000']},
    {name: 'Reject stereo as the first source', wav: 'stereo.wav',
      auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, problem: /mono first sound/}]
};
