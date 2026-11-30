// CONSTRICT · definition for cdp-lib
// CDP: constrict constrict infile outfile constriction
// Range (standalone/constrict.c): constriction 0–200 % (50), "D": may vary over time.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'constrict', ...SFEDIT_CMD('constrict', 'constrict'), title: 'CONSTRICT', processId: 'cdp.constrict.constrict',
    paths: S.paths('CONSTRICT', 'constrict constrict'), manual: 'constrict', dataPanel: true, timeline: {sourceClock: true},
    intro: 'Shortens the zero-level (silent) parts of a sound by a percentage, without changing the sounding parts. Above 100 % the sounding parts overlap.',
    params: [{id: 'constriction', native: 'constriction', type: 'curve', desc: 'Silence removed', unit: '%', range: [0, 200], rangeText: '0–200 %; 100 removes the silences, above 100 the sounds overlap', init: 50}],
    argv: ['constriction'],
    notes: [S.note('CONSTRICT-001', 'Only samples of exactly zero count as silence. A sound with low noise between its events is not shortened.')]
  });
})();
