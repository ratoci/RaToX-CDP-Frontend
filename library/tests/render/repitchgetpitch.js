module.exports = {
  program: 'repitch', wav: 'vox01.wav', analysisSource: {}, binaryModes: [1], textModes: [2], outputFile: '/out.frq',
  list: [
    {name: 'Binary pitch file, defaults', mode: 1, argv: ['getpitch', '1', '/in.ana', '/out.ana', '/out.frq', '-t1', '-g2', '-s80', '-n5', '-l10', '-h2756.25']},
    {name: 'Keep unpitched windows, alternative algorithm', mode: 1, parameters: {z: true, a: true, n: 3}},
    {name: 'Breakpoint text file', mode: 2, parameters: {d: 1}},
    {name: 'Impossible pitch range', mode: 1, parameters: {l: 500, h: 200}, problem: 'The highest pitch must be above the lowest (CDP: “Impossible pitch range”).'}
  ]
};
