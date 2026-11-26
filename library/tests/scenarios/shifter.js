// The single-file SHIFTER has preset(), restore(), problem() and command(); the default harness path drives it.
// Mode 2 scenarios give every stream the built-in tap on both pages (clickAll).
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults (11 12 13, 2 ch)'},
    {name: 'short output, 4 streams, 4 ch', params: {dur: 6, cycdur: 1.5, ochans: 4}, extra: {counts: [5, 7, 3, 4]}},
    {name: 'zigzag, subdiv 12, transit 1', params: {dur: 7, cycdur: 1, subdiv: 12, transit: 1, linger: 2, order: 'zig', boost: 2.5}},
    // CDP writes non-finite samples here although the original's tail check does not flag it: both pages fail alike.
    {name: 'zigzag, transit 0, boost 2.5 (CDP writes NaN)', params: {dur: 7, cycdur: 1, subdiv: 12, transit: 0, linger: 2, order: 'zig', boost: 2.5}},
    {name: 'linear 6 ch, -l, boost 0', params: {dur: 5, cycdur: .75, ochans: 6, lin: true, boost: 0}, extra: {counts: [2, 3, 5]}},
    {name: 'random order (-r)', params: {dur: 5, cycdur: 1, order: 'rnd'}},
    {name: 'mode 2, built-in taps', mode: 2, params: {dur: 5, cycdur: 1}, clickAll: 'Built-in tap'},
    {name: 'mode 2 without stream sources (error)', mode: 2},
    {name: 'cycdur above dur (error)', params: {cycdur: 4, dur: 3}},
    {name: 'linger + transit 0 (error)', params: {linger: 0, transit: 0}},
    {name: 'repeated counts (error)', extra: {counts: [4, 4, 6]}},
    {name: 'ochans out of range (error)', params: {ochans: 17}}
  ]
};
