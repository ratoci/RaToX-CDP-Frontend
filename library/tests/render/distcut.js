// Render scenarios for DISTCUT (tests/render.js). CDP writes out0.wav, out1.wav …
module.exports = {
  program: 'distcut', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'mode 1 elements of 64', mode: 1},
    {name: 'mode 1 elements of 32, exp 2, limit 60', mode: 1, parameters: {limit: 60}, automation: {cyclecnt: {value: 32}, exp: {value: 2}}},
    {name: 'mode 2 elements of 64 every 32', mode: 2, automation: {step: {value: 32}}, fileCount: 50},
    {name: 'mode 2 step 64: CDP writes an empty file (DISTORT-022)', mode: 2, automation: {step: {value: 64}}, renderError: 'zero audio frames'}
  ]
};
