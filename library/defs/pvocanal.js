(() => {
  const P = PVOC_FIELDS;
  const modes = ['Standard analysis', 'Envelope values', 'Magnitude values'];
  const pvx = (mode, s) => mode === 1 && s.format === 1;
  P.process('pvoc', 'anal', 'pvocanal', {
    mono: true, textResult: true, resultTitle: 'Analysis result', renderLabel: 'Analyse',
    intro: mode => [
      'Analyse a mono WAV into amplitude and frequency frames. Use the resulting file in CDP spectral processes or PVOC SYNTH.',
      'Write the spectral envelope values that the legacy PVOC mode produces.',
      'Write the spectral magnitude values that the legacy PVOC mode produces.'
    ][mode - 1],
    modes: modes.map(label => ({label})),
    params: [...P.fft('2–8192 for .ana, 2–32768 for .pvx, odd values round up'), {id: 'format', desc: 'Analysis file format', label: 'Analysis file format (outfile, .ana or .pvx in mode 1)',
      type: 'choice', options: ['CDP analysis (.ana)', 'PVOC-EX (.pvx)'], init: 0, modes: [1]}],
    modules: [{use: 'analysisResult', key: 'textResult', label: mode => modes[mode - 1],
      suffix: mode => ['analysis', 'envelope', 'magnitude'][mode - 1]}],
    argv: ['points', 'overlap'],
    outputPath: (mode, s) => pvx(mode, s) ? '/out.pvx' : '/out.ana',
    outPattern: mode => mode === 1 ? '^out\\.(ana|pvx)$' : '^out\\.ana$',
    check: (s, c) => !pvx(c.mode, s) && P.actualPoints(s.points) > 8192
      ? 'CDP .ana accepts at most 8192 FFT points. Use PVOC-EX in mode 1 for a larger transform (PVOC-001).' : '',
    readout: (s, c) => P.actualPoints(s.points) + ' effective FFT points · ' +
      (pvx(c.mode, s) ? 'PVOC-EX allows up to 32768.' : 'CDP .ana allows up to 8192.'),
    notes: [
      {id: 'PVOC-001', text: 'The usage advertises 2–32768 points and powers of two. The engine rounds odd values up to even, accepts other even FFT sizes, and caps CDP .ana at 8192 points. A standard PVOC-EX render reaches 32768.'},
      {id: 'PVOC-003', text: 'Modes 2 and 3 write one float per bin, with a blocksize property. They are legacy value files. The bundled engine writes a header without frames if .pvx is requested for these modes, so their output uses .ana.'}
    ]
  });
})();
