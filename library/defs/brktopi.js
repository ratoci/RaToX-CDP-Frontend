(() => {
  const {textFile} = SPECTRAL;
  CDP.process({
    key: 'brktopi', title: 'BRKTOPI', processId: 'cdp.brktopi.brktopi', program: 'brktopi', argv0: 'brktopi',
    paths: {cdp: 'Spectral domain › REPITCH › BRKTOPI', command: 'brktopi brktopi'},
    params: [], engine: ['brktopi'], manual: 'brktopi', input: 'none', dataPanel: true,
    intro: 'Convert time and frequency pairs to a binary pitch track. CDP writes 344.53125 windows per second, matching a 44.1 kHz PVOC analysis with 1024 points and a 128-sample hop.',
    textResult: true, resultTitle: 'Pitch data result', outputPath: () => '/out.frq', outPattern: '^out\\.frq$',
    argv: ['@module:pitch', '@out'],
    modules: [
      textFile('pitch', 'Pitch breakpoints (pitch-textfile, seconds from 0, frequency in Hz or −1 for no pitch and −2 for silence)', '0 220\n1 330\n', text => {
        const words = text.replace(/;[^\n]*/g, '').trim().split(/\s+/);
        const values = words.map(Number);
        if (values.length < 4 || values.length % 2 || values.some(x => !Number.isFinite(x))) return 'Supply at least two time and pitch pairs.';
        if (values[0] !== 0 || values.some((v, i) => i >= 2 && i % 2 === 0 && v <= values[i - 2])) return 'Times must start at zero and increase.';
        if (values.some((v, i) => i % 2 && v <= 0 && v !== -1 && v !== -2)) return 'Use positive frequencies or the native −1 and −2 markers.';
        return '';
      }),
      {use: 'pitchView', place: 'result', noInput: true},
      {use: 'pitchResult', key: 'textResult', name: () => 'brktopi'}
    ],
    notes: [{id: 'REPITCH-013', text: 'standalone/brktopi.c can lose the breakpoint data if the first time is nonzero. Supply a breakpoint at 0 s. The command writes native pitch data, matching the .frq format used by the REPITCH pages.'}]
  });
})();
