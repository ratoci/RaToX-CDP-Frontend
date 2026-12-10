module.exports = {
  program: 'repitch', wav: 'vox01.wav', analysisSource: {}, analysisResult: true,
  list: [
    {name: 'Up 3 semitones', mode: 3, automation: {semitones: {value: 3}}, argv: ['transpose', '3', '/in.ana', '/out.ana', '3']},
    {name: 'Ratio with fuller spectrum', mode: 1, automation: {ratio: {value: 0.75}}, parameters: {x: true}},
    {name: 'Octaves curve with frequency limits', mode: 2, parameters: {uselo: true, lo: 80, usehi: true, hi: 6000}, automation: {octaves: {curve: true, points: [[0, -1], [1, 1]]}}},
    {name: 'Mode 4 without a file', mode: 4, problem: 'Load a transposition file before rendering.'}
  ]
};
