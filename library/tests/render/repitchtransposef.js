module.exports = {
  program: 'repitch', wav: 'vox01.wav', analysisSource: {}, analysisResult: true,
  list: [
    {name: 'Up 3 semitones, formants by frequency', mode: 3, automation: {semitones: {value: 3}}, argv: ['transposef', '3', '/in.ana', '/out.ana', '-f4', '3']},
    {name: 'Ratio, pitch-wise formants, quick', mode: 1, automation: {ratio: {value: 1.5}}, parameters: {spacing: 1, bands: 6, quick: true}},
    {name: 'Octaves curve with frequency limits', mode: 2, parameters: {uselo: true, lo: 80, usehi: true, hi: 6000, x: true}, automation: {octaves: {curve: true, points: [[0, -1], [1, 1]]}}},
    {name: 'Mode 4 without a file', mode: 4, problem: 'Load a transposition file before rendering.'}
  ]
};
