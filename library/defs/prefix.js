// PREFIX SILENCE · definition for cdp-lib
// CDP: prefix silence infile outfile dur
// Range (standalone/prefix.c): dur 0–23767 s (sic; default 0).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'prefix', ...SFEDIT_CMD('prefix', 'silence'), title: 'PREFIX SILENCE', processId: 'cdp.prefix.silence',
    paths: S.paths('PREFIX SILENCE', 'prefix silence'), manual: 'prefix',
    intro: 'Adds silence to the beginning of a sound.',
    params: [{id: 'dur', native: 'dur', type: 'number', desc: 'Silence to add', unit: 's', range: [0, 23767], rangeText: '0–23767 s', init: 1}],
    argv: ['dur'],
    notes: [S.note('PREFIX-001', 'Source range. CDP accepts up to 23767 s (probably meant as 32767, the limit of the other silence programs).')]
  });
})();
