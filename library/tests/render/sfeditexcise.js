// Render scenarios for SFEDIT EXCISE (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'seconds', argv: ['excise', '1', '/in.wav', '-f/out.wav', '0.5', '1', '-w15']},
    {name: 'mode 3 (not in the usage text)', mode: 3, parameters: {startG: 10000, endG: 40000, splice: 50}},
    {name: 'sample count, stereo', wav: 'stereo.wav', mode: 2, parameters: {startN: 20000, endN: 70000}}
  ]
};
