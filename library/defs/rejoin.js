// REJOIN · definition for cdp-lib
// CDP: rejoin rejoin 1-2 infile infile2 [infile3 ...] outfile [-ggain] [-r]
// Mode 1 remixes segment files only; mode 2 also the remnant file, which must be the last input. gain 0–1 (new/rejoin.c).
// The usage text leaves out the outfile; CDP needs it (REJOIN-001).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'rejoin', ...SFEDIT_CMD('rejoin', 'rejoin'), title: 'REJOIN', processId: 'cdp.rejoin.rejoin',
    paths: S.paths('REJOIN', 'rejoin rejoin'), manual: 'rejoin', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Mixes back together the files that ISOLATE cut from one sound, possibly after they have been processed. Mode 2 includes the remnant file.',
    modes: [{label: 'Segment files only'}, {label: 'Segment files and remnant file'}],
    params: [{id: 'gain', common: 'gain', native: 'gain', flag: '-g', type: 'number', desc: 'Output level', range: [0, 1], rangeText: '0–1; 0 = off (CDP lowers the level by itself if the mix clips)', init: 0, omitWhen: s => s.gain === 0},
      {id: 'reverse', flag: '-r', type: 'switch', desc: 'Reverse the segment files before mixing (-r)'}],
    modules: [{use: 'labelledSources', roles: ['Segment file 1 (infile)', 'Segment file 2 (infile2)'], more: n => 'Segment file ' + n + ' (infile' + n + ')', min: 2, title: 'Files from ISOLATE',
      byMode: {2: {roles: ['Segment file 1 (infile)', 'Remnant file, or more segment files (the remnant last)'], more: n => 'File ' + n + ' (the remnant file last)', min: 2, title: 'Files from ISOLATE (remnant file last)'}},
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every file must have the same channel count.' : ''}],
    argv: ['gain', 'reverse'],
    notes: [S.note('REJOIN-001', 'Documentation. The usage text shows no output file; CDP needs one after the inputs, as the manual says.'),
      S.note('SFEDIT-007', 'Engine. CDP does not recognise the -f prefix with a list of input files; the page leaves it out.')]
  });
})();
