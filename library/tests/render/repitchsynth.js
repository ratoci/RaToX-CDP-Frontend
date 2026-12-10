module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, analysisResult: true,
  // REPITCH-010: CDP leaves the frequencies of zero-amplitude channels uninitialised, so only format, header and length are compared.
  random: true,
  list: [
    {name: 'Default harmonics', argv: ['synth', '/in.frq', '/out.ana', '/harmonics.txt'], tables: {'/harmonics.txt': '1\n0.5\n0.33\n0.25\n0.2\n'}},
    {name: 'Odd harmonics, gap filled with 0', preset: {harmonics: '1 1\n3 0.3\n5 0.1\n'}},
    {name: 'Detuned partial refused', preset: {harmonics: '1 1\n2.5 0.3\n'}, problem: /^Harmonic 2\.5 is not a whole number/}
  ]
};
