module.exports = {
  program: 'specnu', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Remove harmonics with a changing attenuation', mode: 1,
      automation: {atten: {curve: true, points: [[0, .4], [1, 1]]}}},
    {name: 'Keep only the selected harmonics', mode: 2, parameters: {midimin: 56, midimax: 60}},
    {name: 'Reject zero fixed attenuation', mode: 1, automation: {atten: {value: 0}}, problem: /Attenuation is zero/},
    {name: 'Reject search top below the first harmonic', mode: 1, parameters: {rangetop: 100}, problem: /no pitches to search for/}
  ]
};
