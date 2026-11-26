// RTX Ceracu 2: as RTX Ceracu, with the attack timing controls (onset randomisation, final rate, curve warp).
const base = require('./rtxceracu.js'), n = base.n;
module.exports = {
  wavs: ['mono-a.wav'], old: base.old,
  controlIds: {...base.controlIds, jitter: 'f-jitter', rateRatio: 'f-rateRatio', warp: 'f-warp'}, controlValues: base.controlValues,
  cases: [
    {name: 'defaults (no rate change)'},
    {name: 'final rate 2, warp 0.5, randomisation 0.5', set: {rateRatio: 2, warp: .5, jitter: .5, cycles: 3}},
    {name: 'final rate 0.5, warp 3, randomisation 1, random speakers', set: {rateRatio: .5, warp: 3, jitter: 1, layout: 'random', channels: 5, cycles: 2, seed: 4242}},
    {name: 'line, four streams, rate 3', set: {layout: 'linear', channels: 4, rateRatio: 3, cycles: 2}, rows: [n(2, {lo: -7, hi: 7}), n(3, {filter: 'LP', low: 300, high: 4000}), n(5), n(8, {lo: 2, hi: 4})]},
    {name: 'randomisation 2 (error)', set: {jitter: 2}, direct: true},
    {name: 'final rate 20 (error)', set: {rateRatio: 20}, direct: true},
    {name: 'one stream (error)', rows: [n(3)], direct: true}
  ]
};
