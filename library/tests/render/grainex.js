// Render scenarios for GRAINEX EXTEND (tests/render.js).
module.exports = {
  program: 'grainex', wav: 'mono-a.wav',
  list: [
    {name: 'extend whole', argv: ['extend', '/in.wav', '/out.wav', '5', '0.2', '1', '0', '2']},
    {name: 'part', parameters: {stt: .3, end: 1.5, plus: .5}},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
