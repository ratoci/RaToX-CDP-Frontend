(() => {
  const S = SPECTRAL;
  const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;
  // Rows of numbers from text; a word that is not a number becomes NaN.
  function rows(text) {
    return text.split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean)
      .map(line => line.split(/\s+/).map(v => decimal.test(v) ? Number(v) : NaN));
  }
  const parseList = text => rows(text).flat();
  const pitchInput = {use: 'specBarePitch', assetPath: '/pitch.wav'};
  const tuneFlags = [
    S.curve('focus', 'Focus on template harmonics', [0, 1], 1, '', {flag: '-f', group: 'Template response'}),
    S.curve('clarity', 'Suppress other partials', [0, 1], 1, '', {flag: '-c', group: 'Template response'}),
    S.curve('trace', 'Trace loudest channels', [1, S.bins], (d,r,c,a) => Math.min(16,S.bins(d,r,c,a)), 'channels',
      {flag: '-t', integer: true, rangeText: '1 to the number of analysis channels', activeWhen: s => s.traceOn}),
    S.curve('bcut', 'Bass cutoff', [9, S.nyq], 10, 'Hz', {flag: '-b', rangeText: '9 Hz to Nyquist', activeWhen: s => s.cutOn}),
    {id: 'traceOn', native: '-t trace', type: 'switch', desc: 'Limit the number of traced channels'},
    {id: 'cutOn', native: '-b bcut', type: 'switch', desc: 'Use a bass cutoff'}
  ];
  const tuneArgs = ['focus', 'clarity', 'trace', 'bcut'];
  // The transposition list, checked against the range CDP accepts.
  const chord = () => {
    const low = 12 * Math.log2(.00383);
    return S.textFile('transpose_file', 'Transposition list (transpose_file, above ' + low.toFixed(5) + ' to 96 semitones)', '0\n7\n12\n', text => {
      const values = parseList(text);
      return values.length && values.every(v => v > low && v <= 96) ? '' : 'CDP: “transposition out of range”. Enter one or more intervals above the lower limit and at most 96 semitones.';
    });
  };
  const chordBounds = [
    S.bound('bot', 'Low frequency cutoff', 5, '-b'), S.bound('top', 'High frequency cutoff', S.nyq, '-t'),
    S.toggle('fuller', '-x', 'Fuller spectrum')
  ];
  const chordArgs = ['@module:transpose_file', 'bot', 'top', 'fuller'];
  const process = (key, def) => S.process('PITCH', 'pitch'+key, 'pitch', key, def);
  window.SPECTRAL_PITCH = {rows, parseList, pitchInput, tuneFlags, tuneArgs, chord, chordBounds, chordArgs, process};
})();
