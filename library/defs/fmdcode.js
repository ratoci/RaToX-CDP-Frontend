(() => {
  const B = ABF_PLAIN;
  const anticlockwise = 'anticlockwise from front';
  const layouts = [
    '1 · Mono (1 channel, W)',
    '2 · Stereo (2 channels, W + Y / W − Y)',
    '3 · Square (4 channels, front left, rear left, rear right, front right)',
    '4 · Quad (4 channels, front left, front right, rear left, rear right)',
    '5 · Pentagon (5 channels, ' + anticlockwise + ')',
    '6 · 5.0 (5 channels, front left, front right, centre, rear left, rear right)',
    '7 · 5.1 (6 channels, front left, front right, centre, silent LFE, rear left, rear right)',
    '8 · Hexagon (6 channels, ' + anticlockwise + ')',
    '9 · Octagon 1 (8 channels, front pair, ' + anticlockwise + ')',
    '10 · Octagon 2 (8 channels, front centre, ' + anticlockwise + ')',
    '11 · Cube (8 channels, square order with low and high interleaved)',
    '12 · Cube WAVEX (8 channels, low quad followed by high quad)'
  ];
  B.page('fmdcode', {
    intro: 'Decode an Ambisonic WAV or AMB to a selected loudspeaker layout. The monitor can solo each output channel.',
    params: [
      B.choice('layout', 'Loudspeaker layout (layout, 1–12 in native channel order)', layouts, {init: 1}),
      B.choice('format', 'Output header (generic WAVEX, -x speaker positions, -w input format)', [
        'Generic WAVEX', 'WAVEX speaker positions for supported layouts', 'Preserve the input container format'
      ])
    ],
    modules: [{use: 'abfSoundSource'}],
    sourceCheck(_s, {source}) {
      if (source && ![3, 4, 5, 6, 7, 8, 9, 11, 16].includes(source.channels))
        return 'FMDCODE requires 3–9, 11 or 16 input channels.';
      return '';
    },
    argv: [],
    transformCommand(cmd, {state: s}) {
      const flags = s.format ? [s.format === 1 ? '-x' : '-w'] : [];
      return {...cmd, argv: [...flags, ...cmd.argv, String(s.layout + 1)]};
    },
    notes: [{id: 'MCTOOLKIT-ABF-002', text: 'externals/mctools/fmdcode.c describes -w as plain WAVE. In cdp-wasm 0.7.0 the output instead inherits the source format field, so an AMB input may still give WAVEX output. Layouts 1, 2, 4, 6, 7 and 12 carry the WAVEX positions with -x.'}]
  });
})();
