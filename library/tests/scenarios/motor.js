const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
const short = {stopTime: lane(3)};
const bank = ['mono-a.wav', 'mono-b.wav'];
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, 3 s', mode: 1, automation: {lanes: short}},
    {name: 'mode 1 rates and variation', mode: 1, params: {seed: 7, sym: .3},
      automation: {duration: 3, lanes: {...short, freq: lane(30, [[0, 10], [3, 60]]), pulse: lane(2), frand: lane(.3), prand: lane(.2), jitter: lane(1.5), tremor: lane(.4), shift: lane(.2), edge: lane(2), bite: lane(1.5), vary: lane(.5)}}},
    {name: 'mode 1 fixed advance drops -v', mode: 1, params: {fixed: true, seed: 3}, automation: {lanes: {...short, vary: lane(.5)}}},
    {name: 'mode 2 sliced source', mode: 2, extra: {list: '0.4 0.9 1.5'}, automation: {lanes: short}},
    {name: 'mode 2 sliced, cycle', mode: 2, params: {cycle: true}, extra: {list: '0.5 1'}, automation: {lanes: short}},
    {name: 'mode 2 no cuts (error)', mode: 2, extra: {list: ''}},
    {name: 'mode 2 cuts too close (error)', mode: 2, extra: {list: '0.5 0.503'}},
    {name: 'mode 3 source bank', mode: 3, loadMode: 3, wavs: bank, automation: {lanes: short}},
    {name: 'mode 6 bank, cycle', mode: 6, loadMode: 6, wavs: bank, params: {cycle: true, seed: 5}, automation: {lanes: short}},
    {name: 'mode 5 forward sliced', mode: 5, extra: {list: '0.3 1.2'}, automation: {lanes: {...short, pratio: lane(.6), fratio: lane(.3)}}},
    {name: 'mode 7 forward or backward', mode: 7, params: {seed: 9}, automation: {lanes: short}},
    {name: 'mode 8 sliced, output duration curve', mode: 8, extra: {list: '0.7'}, automation: {duration: 4, lanes: {stopTime: lane(2, [[0, 2], [4, 4]])}}},
    {name: 'inner fraction zero (error)', mode: 1, automation: {lanes: {...short, fratio: lane(0)}}},
    {name: 'outer pulse too short (error)', mode: 1, automation: {lanes: {...short, freq: lane(2), pulse: lane(10), pratio: lane(.05)}}},
    {name: 'mode 9 bank', mode: 9, loadMode: 9, wavs: bank, automation: {lanes: short}}
  ]
};
