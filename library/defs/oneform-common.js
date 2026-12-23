(() => {
  const format = FORMANTS.source;
  // A formant file with exactly one frame, as ONEFORM GET writes it.
  const source = {...format, parse(bytes) {
    const data = format.parse(bytes);
    if (data.frames !== 1) throw Error('Load a single-frame formant file from ONEFORM GET.');
    return data;
  }};
  // The single-frame reference file, checked against the main input.
  const reference = (pitch = false) => ({
    use: 'formantReference', kind: 'oneform', source, label: 'Envelope (1f-infile, binary ONEFORM GET file, or a mono WAV)',
    mainPath: pitch ? () => '/in.frq' : CDP.analysisSource.path,
    missing: 'Load a single-frame formant file from ONEFORM GET.',
    check(envelope, main) {
      const differences = [
        [main.bins, envelope.bins, 'original channels count'],
        [main.ext === 'pvx' ? undefined : main.originalSampleType, envelope.originalSampleType, 'original types'],
        [main.rate, envelope.rate, 'original sample rates'],
        [Math.fround(main.frameRate), envelope.frameRate, 'analysis rates'],
        [main.window, envelope.window, 'analysis window lengths'],
        [main.hop, envelope.hop, 'decimation factor']
      ];
      const first = differences.find(([a, b]) => a !== undefined && b !== undefined && a !== b);
      return first ? 'CDP: “incompatible ' + first[2] + ' in the 2 files.”' : '';
    }
  });
  const pitchSource = CDP.wavInput({
    label: 'Load binary pitch file', prompt: 'Load pitch data from REPITCH GETPITCH mode 1', accept: '.frq,.wav',
    // Accepts binary pitch data; refuses a transposition file.
    parse(bytes) {
      const data = CDP_PITCH_DATA.parse(bytes);
      if (data.transposition) throw Error('Load binary pitch data from REPITCH GETPITCH mode 1.');
      return data;
    },
    summary: data => data.frames + ' pitch frames · ' + CDP.util.seconds(data.d) + ' · ' + data.rate + ' Hz source',
    path: () => '/in.frq'
  }, 'pitch');
  window.ONEFORM = {reference, pitchSource};
})();
