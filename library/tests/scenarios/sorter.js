// The single-file SORTER has preset(), restore(), problem() and command(); the default harness path drives it.
// Its preset holds two curve snapshots (automation.source, automation.output); sc.edit changes them.
const lane = (which, id, v) => `Object.assign(p.automation.${which}.parameters.${id}, ${JSON.stringify(v)});`;
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults'},
    {name: 'mode 2, esiz 0.05, splice 2', mode: 2, params: {smooth: 2}, edit: lane('source', 'esiz', {value: .05})},
    {name: 'mode 3, esiz curve', mode: 3, edit: lane('source', 'esiz', {curve: true, points: [[0, .03], [1, .2]]})},
    {name: 'mode 4, output spacing curve', mode: 4, params: {opchMode: 1}, edit: lane('output', 'pitch', {curve: true, points: [[0, 20], [1.5, 40]]})},
    {name: 'mode 5, seed 7, fixed opch 30', mode: 5, params: {seed: 7, opchMode: 1}, edit: lane('output', 'pitch', {value: 30})},
    {name: 'frequency input, Hz curve, -p 60, -m', mode: 1, params: {freq: true, pchMode: 1, pch: 60, meta: .6},
      edit: lane('source', 'esiz', {value: 50, curve: true, points: [[0, 40], [1, 120]]})},
    {name: 'esiz 0, wavesets', mode: 3, edit: lane('source', 'esiz', {value: 0})},
    {name: '-p without -f (error)', params: {pchMode: 2}},
    {name: '-o 128 without -p (error)', params: {opchMode: 2}},
    {name: 'esiz below 1 ms (error)', edit: lane('source', 'esiz', {value: .0005})},
    {name: 'fixed opch 0 (error)', params: {opchMode: 1}, edit: lane('output', 'pitch', {value: 0})}
  ]
};
