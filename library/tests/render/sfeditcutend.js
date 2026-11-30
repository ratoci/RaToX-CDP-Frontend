// Render scenarios for SFEDIT CUTEND (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'seconds', argv: ['cutend', '1', '/in.wav', '-f/out.wav', '0.5', '-w15']},
    {name: 'grouped samples, stereo', wav: 'stereo.wav', mode: 3, parameters: {lengthG: 22050, splice: 30}},
    {name: 'sample count', mode: 2, parameters: {lengthN: 10000}}
  ]
};
