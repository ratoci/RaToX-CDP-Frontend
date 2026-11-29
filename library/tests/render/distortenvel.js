// Render scenarios for DISTORT ENVEL (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 rising, linear', mode: 1},
    {name: 'mode 2 falling, trough and exponent', mode: 2, parameters: {useTrof: true, useExp: true}, automation: {trof: {value: .3}, expon: {value: 2}}},
    {name: 'mode 3 troughed, cyclecnt curve', mode: 3, automation: {trof: {value: .2}, cyclecnt: {curve: true, points: [[0, 2], [1.5, 40]]}}},
    {name: 'mode 4 drawn envelope (default)', mode: 4, tables: {'/envfile.txt': '0 0\n0.25 1\n1 0\n'}},
    {name: 'mode 4 drawn envelope, spline', mode: 4, preset: {envDraw: {points: [[0, 0], [.1, 1], [.5, .3], [1, 0]], spline: true}}},
    {name: 'mode 4 text file', mode: 4, parameters: {envSrc: 1}, tables: {'/envfile.txt': '0 0\n1 1\n2 0\n'}},
    {name: 'mode 1 exponent curve', mode: 1, parameters: {useExp: true}, automation: {expon: {curve: true, points: [[0, .2], [1.5, 5]]}}}
  ]
};
