// Render scenarios for SPLINTER (tests/render.js).
module.exports = {
  program: 'splinter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 frequency 3000, source kept (-i)', mode: 2, parameters: {frq: 3000, mix: 1, ecnt: 4}},
    {name: 'mode 3 duration 20 ms, curves, no source (-I)', mode: 3, parameters: {dur: 20, scv: 2, pcv: .5, mix: 2, p1: 5, p2: 20}},
    {name: 'mode 4 defaults', mode: 4}
  ]
};
