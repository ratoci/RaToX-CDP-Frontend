module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults (3, 4)'},
    {name: 'counts 2 3 5, 4 channels, echo shift -1', params: {channels: 4, echo: .3, shift: -1, fast: .2, target: 4}, extra: {counts: [2, 3, 5]}},
    {name: 'counts 5 4 3, linear, override', params: {channels: 6, linear: true, override: true, fast: 0, target: 0}, extra: {counts: [5, 4, 3]}},
    {name: 'fast 0, target 0 (one cycle)', params: {fast: 0, target: 0}, extra: {counts: [2, 7]}}
  ]
};
