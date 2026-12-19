module.exports = {
  program: 'speculate', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'Resynthesise permutations of four channels', parameters: {minfrq: 0, maxfrq: 1100, remove: true}},
    {name: 'Reject a reversed range', parameters: {minfrq: 800, maxfrq: 400}, problem: /must be less than the max frq/},
    {name: 'Reject a range narrower than three channels', parameters: {minfrq: 100, maxfrq: 200}, problem: /at least three analysis channels/}
  ]
};
