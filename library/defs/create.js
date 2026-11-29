// ENVEL CREATE uses its special time [e]level notation, including optional dB units.
(() => {
  const {define, window, output, envOut, textOut, envPattern, textPattern} = ENVEL;
  define('create', {
    input: 'none',
    intro: 'Author an envelope as CDP time and level pairs. Prefix a level with e for an exponential segment and use dB after a decibel value.',
    modes: [{label: 'Binary envelope'}, {label: 'Text breakpoints'}],
    css: '.create-envelope-editors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}' +
      '.create-envelope-graph{height:180px;margin-top:4px}@media(max-width:760px){.create-envelope-editors{grid-template-columns:1fr}}',
    params: [window(10000, {modes: [1]})],
    modules: [
      {use: 'textFile', key: 'createfile', file: '/create.txt', loadFromPanel: true,
        label: 'Envelope definition (createfile, times in seconds more than 10 ms apart, gains 0–1 or −96–0 dB)',
        init: '0 0\n0.1 e0.8\n0.5 -12dB\n1 0\n'},
      {use: 'createEnvelope', editor: 'createfile', file: '/create.txt'},
      output('create', mode => mode === 1, [2])
    ],
    argv: ['@out', '@module:createfile', 'window'],
    textResult: () => true,
    outputPath: mode => mode === 1 ? envOut() : textOut(),
    outPattern: mode => mode === 1 ? envPattern : textPattern,
    notes: [ENVEL_FAULTS.evl]
  });
})();
