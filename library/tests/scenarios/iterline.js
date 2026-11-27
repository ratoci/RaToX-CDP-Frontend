const notes = [[0, 0], [2, 5], [4, -4]];
const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 defaults', mode: 2},
    {name: 'mode 1 transposition line, variation', mode: 1, params: {seed: 4, gain: .7},
      automation: {duration: 5, lanes: {pitch: lane(0, [[0, -7], [2.5, 5], [5, 0]]), spacing: lane(.3), scatter: lane(.4), pitchScatter: lane(2), ampCut: lane(.2)}}},
    {name: 'mode 2 nearest breakpoints', mode: 2, automation: {duration: 4, lanes: {pitch: lane(0, [[0, 0], [1, 7], [2, -5], [3, 12]]), spacing: lane(.25)}}},
    {name: 'mode 1 monophonic roll', mode: 1, automation: {duration: 4, pitchRoll: true, lanes: {pitch: lane(0, [[0, 0], [1.2, 3], [2.5, -4]]), spacing: lane(.2)}}},
    {name: 'mode 1 roll with three audible transpositions', mode: 1, params: {seed: 3},
      automation: {duration: 6, pitchRoll: true, lanes: {pitch: lane(0, notes), spacing: lane(.2)}},
      // Earlier iterations of the two-second source overlap each new pitch.
      pitchWindows: [[.9, 1.6, 220], [3.52, 3.92, 220 * 2 ** (5 / 12)], [4.7, 5.6, 220 * 2 ** (-4 / 12)]]},
    {name: 'mode 2 monophonic roll', mode: 2, automation: {duration: 4, pitchRoll: true, lanes: {pitch: lane(0, [[0, 2], [1, 2], [2, 9]]), spacing: lane(.2)}}},
    {name: 'delay curve', mode: 1, automation: {duration: 4, lanes: {spacing: lane(.5, [[0, .5], [4, .05]])}}},
    {name: 'normalise with seed', mode: 1, params: {normalise: true, seed: 3}, automation: {lanes: {spacing: lane(.3)}}},
    {name: 'normalise without seed (error)', mode: 1, params: {normalise: true, seed: 0}},
    {name: 'duration shorter than source (error)', mode: 1, automation: {duration: 1}},
    {name: 'delay below one frame (error)', mode: 1, automation: {lanes: {spacing: lane(.000002)}}}
  ]
};
