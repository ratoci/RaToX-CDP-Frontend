// Render scenarios for SFEDIT INSIL (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'push apart', argv: ['insil', '1', '/in.wav', '-f/out.wav', '0.5', '0.3', '-w15']},
    {name: 'overwrite', parameters: {over: true, time: 1.8, dur: .5, keep: true}, argv: ['insil', '1', '/in.wav', '-f/out.wav', '1.8', '0.5', '-w15', '-o', '-s']},
    {name: 'grouped samples', mode: 3, parameters: {timeG: 20000, durG: 10000}}
  ]
};
