const notes = [[0, 0], [1.2, 3], [2.5, -4]];
const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: [], setup: '#testSet',
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 defaults', mode: 2},
    {name: 'mode 1 transposition line, variation', mode: 1, params: {seed: 4, gain: .7},
      automation: {duration: 5, lanes: {pitch: lane(0, [[0, -7], [2.5, 5], [5, 0]]), spacing: lane(.3), scatter: lane(.4), pitchScatter: lane(2), ampCut: lane(.2)}}},
    {name: 'mode 2 nearest breakpoints', mode: 2, automation: {duration: 4, lanes: {pitch: lane(0, [[0, 0], [1, 7], [2, -5], [3, 11]]), spacing: lane(.25)}}},
    {name: 'mode 1 monophonic roll', mode: 1, automation: {duration: 4, pitchRoll: true, lanes: {pitch: lane(0, notes), spacing: lane(.2)}},
      pitchWindows: [[.45, .95, 220], [1.8, 2.25, 220 * 2 ** (3 / 12)], [3.1, 3.8, 220 * 2 ** (-4 / 12)]]},
    {name: 'mode 2 monophonic roll', mode: 2, automation: {duration: 4, pitchRoll: true, lanes: {pitch: lane(0, [[0, 2], [1, 2], [2, 9]]), spacing: lane(.2)}}},
    {name: 'delay curve', mode: 1, automation: {duration: 4, lanes: {spacing: lane(.5, [[0, .5], [4, .05]])}}},
    {name: 'normalise with seed', mode: 1, params: {normalise: true, seed: 3}, automation: {lanes: {spacing: lane(.3)}}},
    {name: 'normalise without seed (error)', mode: 1, params: {normalise: true, seed: 0}},
    {name: 'duration shorter than source (error)', mode: 1, automation: {duration: 1}},
    {name: 'delay below one frame (error)', mode: 1, automation: {lanes: {spacing: lane(.000002)}}}
  ]
};
module.exports.cases.push(
  {name: 'transposition outside ±12 (error)', mode: 1, automation: {lanes: {pitch: lane(14)}}},
  {name: 'fractional transpositions', mode: 1, automation: {duration: 3, lanes: {pitch: lane(0, [[0, -11.5], [3, 11.75]]), spacing: lane(.15)}}}
);
