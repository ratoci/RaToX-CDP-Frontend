// Render scenarios for SCRAMBLE SCRAMBLE (tests/render.js). The seed makes every mode repeatable.
module.exports = {
  program: 'scramble', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 random, 3 s', mode: 1, duration: 3},
    {name: 'mode 2 permuted, groups of 4, transposition', mode: 2, duration: 2, parameters: {cnt: 4, seed: 7}, automation: {trns: {value: 3}}},
    {name: 'mode 3 increasing size', mode: 3},
    {name: 'mode 6 decreasing size in segments', mode: 6, preset: {list: '0.5 1.0 1.5'}},
    {name: 'mode 10 decreasing level, attenuation', mode: 10, automation: {atten: {value: .5}}},
    {name: 'mode 13 increasing then decreasing level in segments', mode: 13, preset: {list: '0.7 1.4'}}
  ]
};
