// Render scenarios for DISTMORE SEGSZIG (tests/render.js).
module.exports = {
  program: 'distmore', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 3 zigzags', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}},
    {name: 'mode 1 shrink to 40 ms, log, prop .5', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}, parameters: {shrink: 40, log: true}, automation: {propCurve: {value: .5}}},
    {name: 'mode 2 4 zigzags, prop .6', mode: 2, parameters: {repets: 4, prop: .6}},
    {name: 'mode 3 duration 6, log', mode: 3, parameters: {log: true}},
    {name: 'shrink 20 ms refused', mode: 2, parameters: {shrink: 20}, problem: 'Smallest zigzag must be 0 (off) or at least 31 ms.'}
  ]
};
