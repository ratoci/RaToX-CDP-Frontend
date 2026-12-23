(() => {
  const P = PVOC_FIELDS;
  const modes = ['First formant ascending', 'First formant descending', 'Second formant ascending', 'Second formant descending',
    'Third formant ascending', 'Third formant descending', 'Brightness ascending', 'Brightness descending',
    'Sum of formants ascending', 'Sum of formants descending'];
  // Checks the feature data: five lists of equal length (times, three formants, brightness).
  function checkFeatures(text, ctx) {
    const words = text.split(/\r?\n/).flatMap(s => s.split(';')[0].trim().split(/\s+/).filter(Boolean));
    if (words.some(s => !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))) return 'Feature data must be non-negative decimal values.';
    if (!words.length || words.length % 5) return 'Supply five lists of equal length: times, three formants and brightness.';
    const n = words.length / 5, values = words.map(Number), times = values.slice(0, n);
    if (values.some(v => !Number.isFinite(v))) return 'Feature values must be finite.';
    if (times[0] >= ctx.d || times.some((v, i) => i && v <= times[i - 1])) return 'Use increasing mark times that begin within the source.';
    if (values.slice(4 * n).some(v => v > 1)) return 'Brightness values must lie between 0 and 1.';
    return '';
  }
  P.process('fturanal', 'synth', 'fturanalsynth', {
    mono: true, dataPanel: true,
    intro: mode => 'Reorder regions of a mono WAV by formant frequency or brightness, using the five lists from FTURANAL ANAL.' +
      ([5, 6, 9, 10].includes(mode) ? ' The bundled reader misreads the third formant.' : ''),
    modes: modes.map(label => ({label})),
    params: [P.number('splicelen', '-s', 'Splice length', [2, 15], 5, 'ms', {common: 'splice', omitWhen: s => s.splicelen === 5})],
    modules: [{use: 'textFile', key: 'features', file: '/features.txt',
      label: 'Feature file (infeaturefile, times, three formant lists and brightness 0–1)',
      init: '', rows: 7, loadFromPanel: true, check: checkFeatures}],
    argv: ['@module:features', 'splicelen'],
    notes: [{id: 'FTURANAL-002', text: 'The input reader writes the third-formant values to one location, advancing the first-formant pointer instead. Third-formant and summed-formant ordering can be incorrect. The editor sends the original feature values.'},
      {id: 'FTURANAL-003', text: 'The usage omits mode 8. The source sorts brightness in descending order in that mode.'}]
  });
})();
