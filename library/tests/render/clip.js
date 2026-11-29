// Render scenarios for CLIP (tests/render.js).
module.exports = {
  program: 'clip', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 level .3', mode: 1},
    {name: 'mode 1 level .05', mode: 1, parameters: {level: .05}},
    {name: 'mode 2 fraction .5', mode: 2},
    {name: 'mode 1 stereo, level .2', mode: 1, wav: 'stereo.wav', parameters: {level: .2}},
    {name: 'mode 2 stereo refused', mode: 2, wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
