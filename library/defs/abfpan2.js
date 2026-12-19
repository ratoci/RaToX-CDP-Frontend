(() => {
  const B = ABF_PLAIN;
  B.page('abfpan2', {
    intro: 'Encode a mono sound into second-order B-format. Choose horizontal channels or the full periphonic set with an optional fixed elevation.',
    params: [
      ...B.positions,
      B.number('gain', 'Input gain', [Number.MIN_VALUE, Number.MAX_VALUE], 1, '×',
        {flag: '-g', rangeText: 'greater than 0', common: 'gain'}),
      B.choice('format', 'Output encoding (AMB or -w standard WAV)', ['B-format AMB', 'Standard WAV carrying B-format channels']),
      B.choice('periphonic', 'B-format channel count (-p, 5 horizontal or 9 periphonic)', ['5 · horizontal', '9 · periphonic'],
        {common: 'channels'}),
      B.number('elevation', 'Elevation', [-180, 180], 0, 'degrees',
        {native: 'DEG', flag: '-p', activeWhen: s => s.periphonic === 1, rangeText: '−180° to +180°, −90° nadir, +90° zenith'})
    ],
    argv: ['startpos', 'endpos'],
    outputPath: (_mode, s) => s.format ? '/out.wav' : '/out.amb',
    transformCommand(cmd, {state: s}) {
      const flags = [];
      if (s.gain !== 1) flags.push('-g' + s.gain);
      if (s.format) flags.push('-w');
      if (s.periphonic) flags.push(s.elevation === 0 ? '-p' : '-p' + s.elevation);
      return {...cmd, argv: [...flags, ...cmd.argv]};
    },
    modules: [{use: 'abfNativeResult', active: s => s.format === 0}],
    notes: [B.orbitNote]
  });
})();
