module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{name: 'Shared bandwidth', mode: 1, argv: ['greq', '1', '/in.ana', '/out.ana', '/filtfile.txt']},
    {name: 'Individual bandwidths, band reject', mode: 2, parameters: {reject: true}, argv: ['greq', '2', '/in.ana', '/out.ana', '/filtfile.txt', '-r']}]
};
