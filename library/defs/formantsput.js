(() => {
  const S = SPECTRAL, F = FORMANTS;
  const result = S.result('Analysis with applied formants');
  S.process('FORMANTS', 'formantsput', 'formants', 'put', {
    ...result,
    intro: 'Apply the evolving envelope of a binary FORMANTS GET file to the loaded analysis.',
    modes: S.modes('Replace the source envelope', 'Impose on the source envelope'),
    params: [S.toggle('quick', '-i', 'Quick formant search'), ...F.limits(40)],
    argv: ['quick', ...F.limitArgs],
    check: state => state.hif <= state.lof ? 'CDP: “Frequency limits incompatible.” Set hif above lof.' : '',
    modules: [...result.modules, {use: 'formantReference', source: F.source, label: 'Envelope (fmntfile, binary FORMANTS GET file, or a mono WAV)',
      missing: 'Load a binary formant file from FORMANTS GET.',
      check: (envelope, analysis) => {
        if (envelope.rate !== analysis.rate) return 'CDP: “Incompatible original-sample-rate in input file /in2.for.”';
        if (envelope.rate / envelope.hop !== analysis.frameRate) return 'CDP: “Incompatible analysis-sample-rate in input file /in2.for.”';
        if (envelope.window !== analysis.window) return 'CDP: “Incompatible analysis-window-length in input file /in2.for.”';
        return '';
      }}],
    notes: [{id: 'FORMANTS-003', text: 'The engine accepts -i in both modes. Quick search is used when CDP extracts the source envelope for replacement in mode 1.'}]
  });
})();
