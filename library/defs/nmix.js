(() => {
  CDP.process({
    key: 'nmix', program: 'nmix', title: 'NMIX', manual: 'nmix', engine: ['nmix'], standaloneEngine: 'nmix',
    paths: {cdp: 'Time domain › M-C TOOLKIT › NMIX', command: 'nmix'},
    intro: 'Mix two WAVs with matching channel counts, sample rates and CDP channel formats. The offset delays the second source.',
    params: [
      {id: 'dither', type: 'switch', flag: '-d', desc: 'TPDF dither', states: ['off', 'on for 16-bit output']},
      {id: 'float', type: 'switch', flag: '-f', desc: 'Force float output', states: ['match source 1', '32-bit float']},
      {id: 'offset', type: 'number', flag: '-o', native: 'OFFSET', desc: 'Second source offset', unit: 's', init: 0,
        rangeText: '0 s to available output length', range: [0, (_d, rate) => 0x7fffffff / rate], omitWhen: s => s.offset === 0}
    ],
    argv: ['dither', 'float', 'offset', '@out'], outputPath: () => '/out.wav',
    modules: [{use: 'labelledSources', roles: ['First source (infile1)', 'Second source (infile2)'], swap: true,
      check: ([first, second]) => {
        if (first.channels !== second.channels) return 'CDP: “files do not have the same number of channels”.';
        return MCToolkitWave.header(first.bytes).format === MCToolkitWave.header(second.bytes).format
          ? '' : 'CDP: “files do not have the same channel format”.';
      }}, {use: 'multichannelMonitor'}],
    transformCommand: cmd => ({...cmd, argv: [...cmd.argv.slice(2, -1), ...cmd.argv.slice(0, 2), cmd.argv.at(-1)]}),
    notes: [{id: 'NMIX-001', text: 'The source checks matching sample rates as well as channel count and layout. CDP accepts -d with -f and ignores dither for float output.'}]
  });
})();
