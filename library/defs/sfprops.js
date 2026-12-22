(() => {
  CDP.process({
    key: 'sfprops', program: 'sfprops', title: 'SFPROPS', manual: 'sfprops', engine: ['sfprops'], standaloneEngine: 'sfprops',
    paths: {cdp: 'Time domain › M-C TOOLKIT › SFPROPS', command: 'sfprops'},
    intro: 'Report source WAV properties, including the WAVE_EX speaker layout when present.',
    renderLabel: 'Read WAV properties', textResult: true,
    params: [{id: 'report', type: 'choice', desc: 'Report', native: '-c / -d / -r', init: 0,
      rangeText: 'omitted = full report, -c = channels, -d = duration in s, -r = sample rate in Hz',
      options: ['Full report', 'Channel count', 'Duration', 'Sample rate'], args: ['', '-c', '-d', '-r']}],
    argv: ['report', '@out'], outputPath: () => '',
    transformCommand: cmd => ({...cmd, argv: [...cmd.argv.slice(1), cmd.argv[0]]}),
    modules: [{use: 'printedResult', name: 'sfprops.txt'}, {use: 'textResult', name: 'sfprops.txt', label: 'CDP soundfile report'}],
    notes: [{id: 'SFPROPS-001', text: 'The manual syntax shows the full report. The executable also provides the single-value flags -c, -d and -r.'}]
  });
})();
