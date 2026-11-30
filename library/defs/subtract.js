// SUBTRACT · definition for cdp-lib
// CDP: subtract subtract infile1 infile2 outfile [-cchan]
// infile2 must be mono. chan 0–16 (new/subtract.c): the channel of infile1 to subtract from.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'subtract', ...SFEDIT_CMD('subtract', 'subtract'), title: 'SUBTRACT', processId: 'cdp.subtract.subtract',
    paths: S.paths('SUBTRACT', 'subtract subtract'), manual: 'subtract', output: '-f', dataPanel: true,
    intro: 'Subtracts a mono sound from one channel of another sound.',
    params: [{id: 'chan', native: 'chan', flag: '-c', type: 'integer', desc: 'Channel of infile1 to subtract from', range: [0, 16], rangeText: '0–16; 0 = flag left out', init: 0, omitWhen: s => s.chan === 0}],
    modules: [{use: 'labelledSources', roles: ['Sound to subtract from (infile1)', 'Mono sound to subtract (infile2)'], title: 'Input sounds',
      check: list => list[1] && list[1].channels !== 1 ? 'The sound to subtract (infile2) must be mono.' : ''}],
    argv: ['chan'],
    check: (s, c) => c.source && s.chan > c.source.channels ? 'infile1 has ' + c.source.channels + ' channel' + (c.source.channels > 1 ? 's' : '') + '.' : '',
    notes: [S.note('SUBTRACT-001', 'Documentation. The manual says -c1 is needed with a mono infile1; CDP8 also runs without the flag.')]
  });
})();
