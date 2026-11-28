// Render scenarios for GENERATORS FRACTAL (FRACTAL WAVE, tests/render.js).
module.exports = {
  program: 'fractal', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 default shape', mode: 1},
    {name: 'mode 1 interval warp, shrink, outfile time', mode: 1, parameters: {shrink: true, otime: true}, automation: {warp: {value: 2}, maxfrac: {value: 3}}},
    {name: 'mode 2 wave cycle, 2 s', mode: 2, wav: 'cycle-100.wav', duration: 2},
    {name: 'mode 2 needs a mono file', mode: 2, wav: 'stereo.wav', duration: 2, problem: 'Mode 2 needs a mono wave cycle.'}
  ]
};
