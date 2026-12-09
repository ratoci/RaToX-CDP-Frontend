module.exports = {
  program: 'strange', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Mode 1, use Shepard tones with a frequency envelope', mode: 1,
      automation: {glisrate: {value: 12}}, argv: ['glis', '1', '/in.ana', '/out.ana', '-f4', '12']},
    {name: 'Mode 2, glide on an inharmonic grid with pitch bands', mode: 2,
      analysisSource: {format: 'pvx', flags: ['-c128']}, parameters: {spacing: 1, bands: 4, quick: true, hzstep: 400, topfrq: 3300},
      automation: {glisrate: {value: -10}}, argv: ['glis', '2', '/in.pvx', '/out.pvx', '-p4', '-i', '-10', '400', '-t3300']},
    {name: 'Mode 3, vary the rate of an upward self-glissando', mode: 3,
      automation: {glisrate: {curve: true, points: [[0, 8], [.7, 4], [1.4, 2]]}},
      argv: ['glis', '3', '/in.ana', '/out.ana', '-f4', '/glisrate.txt']},
    {name: 'Mode 3, downward self-glissando reproduces STRANGE-005', mode: 3,
      automation: {glisrate: {curve: true, points: [[0, 8], [.7, -4], [1.4, 2]]}},
      renderError: 'memory access out of bounds',
      argv: ['glis', '3', '/in.ana', '/out.ana', '-f4', '/glisrate.txt']},
    {name: 'Accept topfrq below two channel widths (STRANGE-001)', mode: 1,
      parameters: {topfrq: 200}, argv: ['glis', '1', '/in.ana', '/out.ana', '-f4', '1', '-t200']}
  ]
};
