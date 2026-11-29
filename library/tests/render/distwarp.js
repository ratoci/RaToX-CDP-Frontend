// Render scenarios for DISTWARP (tests/render.js). DISTWARP is not in cdp-wasm 0.7.0: the direct run adds this project's engine.
module.exports = {
  program: 'distwarp', wav: 'mono-a.wav', extraEngines: ['distwarp'],
  list: [
    {name: 'mode 1 warp .001', mode: 1},
    {name: 'mode 2 warp .005, every 4 wavesets', mode: 2, automation: {warp: {value: .005}, wcnt: {value: 4}}},
    {name: 'mode 1 warp curve', mode: 1, automation: {warp: {curve: true, points: [[0, .0001], [2, .01]]}}},
    {name: 'mode 1 stereo', mode: 1, wav: 'stereo.wav'}
  ]
};
