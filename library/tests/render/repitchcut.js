module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true,
  list: [
    {name: 'Keep from a fixed start', mode: 1, automation: {starttime: {value: .2}}, argv: ['cut', '1', '/in.frq', '/out.frq', '0.2']},
    {name: 'Keep to a fixed end', mode: 2, automation: {endtime: {value: .6}}},
    {name: 'Keep between fixed times', mode: 3, automation: {starttime: {value: .2}, endtime: {value: .6}}},
    {name: 'Pass the native start breakpoint table', mode: 1, automation: {starttime: {curve: true, points: [[0, .2], [1, .4]]}}},
    {name: 'Reject reversed times', mode: 3, automation: {starttime: {value: .6}, endtime: {value: .2}}, problem: /Start and end cut-times incompatible/}
  ]
};
