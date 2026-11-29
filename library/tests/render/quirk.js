// Render scenarios for QUIRK (tests/render.js).
module.exports = {
  program: 'quirk', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 power .5', mode: 1},
    {name: 'mode 2 power 3', mode: 2, parameters: {powfac: 3}},
    {name: 'stereo refused', mode: 1, wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
