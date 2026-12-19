(() => {
  const B = ABF_PLAIN;
  B.page('abfpan', {
    intro: 'Place or orbit a mono sound. Output four decoded speakers or horizontal first-order B-format.',
    params: [
      ...B.positions,
      B.choice('format', 'Output encoding (standard quad, -x WAVEX quad, -b B-format)', ['Standard quad WAV', 'Quad WAVEX with speaker positions', 'B-format AMB']),
      B.choice('outchannels', 'B-format channel count (-oN, 3 or 4)', ['3 · W X Y', '4 · W X Y Z (Z silent)'],
        {init: 1, common: 'channels', activeWhen: s => s.format === 2})
    ],
    argv: ['startpos', 'endpos'],
    outputPath: (_mode, s) => s.format === 2 ? '/out.amb' : '/out.wav',
    transformCommand(cmd, {state: s}) {
      const flags = s.format === 2 ? ['-b', '-o' + (s.outchannels + 3)] : s.format === 1 ? ['-x'] : [];
      return {...cmd, argv: [...flags, ...cmd.argv]};
    },
    modules: [{use: 'abfNativeResult', active: s => s.format === 2}],
    notes: [B.orbitNote, {id: 'MCTOOLKIT-ABF-001', text: 'externals/mctools/abfpan.cpp uses -o only with -b. Naming the output .amb writes the native Ambisonic header.'}]
  });
})();
