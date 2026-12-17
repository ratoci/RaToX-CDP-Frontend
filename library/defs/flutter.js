(() => {
  const file = '/chanseq.txt';

  function channelSets(text) {
    // fgets reads at most 199 bytes per set. The CDP number reader stops at the first non-number on each set.
    const bytes = new TextEncoder().encode(text), decoder = new TextDecoder();
    const sets = [];
    for (let start = 0, end = 0; end < bytes.length;) {
      const byte = bytes[end++];
      if (byte !== 10 && end - start < 199 && end < bytes.length) continue;
      const row = decoder.decode(bytes.subarray(start, end)).split('\0', 1)[0].trim();
      const channels = [];
      for (const token of row.split(/[ \t\r\n\v\f]+/)) {
        if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) break;
        const value = Number(token);
        channels.push(value < 0 ? -Math.round(-value) : Math.round(value));
      }
      sets.push(channels);
      start = end;
    }
    return sets;
  }

  CDP.process({
    key: 'flutter', program: 'flutter', argv0: 'flutter', engine: ['flutter'], title: 'FLUTTER',
    paths: {cdp: 'Time domain › MULTICHANNEL › FLUTTER', soundshaper: 'not yet verified', command: 'flutter flutter'},
    manual: 'flutter',
    intro: 'Applies tremolo to one set of input channels at a time. Enter one set per row. The next set takes over after each tremolo cycle.',
    dataPanel: true,
    timeline: {sourceClock: true},
    params: [
      {id: 'freq', native: 'freq', type: 'curve', desc: 'Flutter rate', unit: 'Hz', range: [0, 120], rangeText: '0–120 Hz', init: 12, view: [0, 24]},
      {id: 'depth', native: 'depth', type: 'curve', desc: 'Flutter depth', range: [0, 16], rangeText: '0–16', init: 1, view: [0, 4]},
      {id: 'gain', native: 'gain', common: 'gain', type: 'number', desc: 'Output gain', range: [0, 10], rangeText: '0.000002–10', init: 1},
      {id: 'randomise', flag: '-r', type: 'switch', desc: 'Randomise the order after each pass (-r, on or off, at least two sets)'}
    ],
    argv: ['@module:chanseq', 'freq', 'depth', 'gain', 'randomise'],
    modules: [
      {use: 'textFile', key: 'chanseq', file, label: 'Channel sets (chanseq, one set per row, channels 1 to input channel count)',
        init: '1\n2\n', loadFromPanel: true},
      {use: 'multichannelMonitor'}
    ],
    sourceCheck: (_state, ctx) => ctx.source.channels < 2 ? 'Load a sound with at least two channels for FLUTTER.' : '',
    check(state, ctx) {
      const sets = channelSets(ctx.command().tables[file]);
      if (sets.every(set => set.length === 0)) return 'CDP: “No data in file ' + file + '”';
      for (const [i, channels] of sets.entries()) {
        const bad = channels.find(ch => ch < 1 || ch > ctx.source.channels);
        if (bad !== undefined) return 'CDP: “Invalid channel number (' + bad + ') (range 1 - ' + ctx.source.channels + ') in line ' + (i + 1) + '”';
      }
      if (state.gain < .000002) return 'CDP: “Gain is effectively zero: output file would be silent.”';
      if (state.randomise && sets.length === 1) return 'FLUTTER-002: Add a second channel set before turning on -r.';
      return '';
    },
    notes: [
      {id: 'FLUTTER-001', text: 'The usage text gives a gain of 0–1. The source accepts up to 10 and rejects values below 0.000002. cdp-wasm 0.7.0 renders with gain 2 (standalone/flutter.c).'},
      {id: 'FLUTTER-002', text: 'With -r and one channel set, cyclicperm() can loop indefinitely because it tries to choose a different set. The page requires at least two sets when -r is on (standalone/flutter.c).'},
      {id: 'FLUTTER-003', text: 'At zero depth CDP skips the time counter increment within its current audio block. Automation can therefore hold at a zero-depth start or timepoint until the next block. The page sends zero depth as entered (standalone/flutter.c).'}
    ]
  });
})();
