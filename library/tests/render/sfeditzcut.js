// Render scenarios for SFEDIT ZCUT (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'seconds', argv: ['zcut', '1', '/in.wav', '-f/out.wav', '0.2', '1']},
    {name: 'sample count', mode: 2, parameters: {startN: 5000, endN: 40000}},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
