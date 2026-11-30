// ONSET · definition for cdp-lib
// CDP: onset onset infile outtextfile onsetlevel
// Range (standnew/onset.c): onsetlevel FLTERR–0.9 (FLTERR). Input with two or more channels (up to 16).
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'onset', ...SNDINFO_CMD('onset', 'onset'), title: 'ONSET', processId: 'cdp.onset.onset',
    paths: N.paths('ONSET', 'onset onset'), manual: 'onset', textResult: true, renderLabel: 'List the onset order',
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: 'Lists the channels of a multichannel sound in the order in which each first reaches the onset level. Only channel numbers are written, no times.',
    params: [{id: 'level', native: 'onsetlevel', type: 'number', desc: 'Level at which an onset is recognised', range: [.000002, .9], rangeText: '0.000002–0.9', init: .01, note: 'CDP default 0.000002'}],
    modules: [{use: 'textResult', label: 'Channel order written by CDP (outtextfile)', name: 'onset.txt'}],
    argv: ['level'],
    sourceCheck: N.multi,
    notes: [N.note('ONSET-001', 'Documentation. The usage text and the manual’s usage line leave out onsetlevel; CDP needs it after the output file (the manual lists it under Parameters).')]
  });
})();
