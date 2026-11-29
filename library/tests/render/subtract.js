// Render scenarios for SUBTRACT (tests/render.js).
const b = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'subtract', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mono from mono', auxWav: b, argv: ['subtract', '/in.wav', '/in2.wav', '-f/out.wav']},
    {name: 'channel 2 of stereo', wav: 'stereo.wav', auxWav: b, parameters: {chan: 2}, argv: ['subtract', '/in.wav', '/in2.wav', '-f/out.wav', '-c2']},
    {name: 'stereo second sound', auxWav: {selector: '#lsLoad1', file: 'stereo.wav', path: '/in2.wav'}, problem: 'The sound to subtract (infile2) must be mono.'}
  ]
};
