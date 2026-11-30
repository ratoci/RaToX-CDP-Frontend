// SILEND · definition for cdp-lib
// CDP: silend silend 1 infile outfile sildur | silend silend 2 infile outfile outdur
// Ranges (new/silend.c): sildur FLTERR–32767 s (1); outdur source duration + FLTERR to source duration + 32767 s (duration + 1).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'silend', ...SFEDIT_CMD('silend', 'silend'), title: 'SILEND', processId: 'cdp.silend.silend',
    paths: S.paths('SILEND', 'silend silend'), manual: 'silend',
    intro: 'Adds silence to the end of a sound: a given length of silence (mode 1) or as much as makes the output a given length (mode 2).',
    modes: [{label: 'Length of the silence (sildur)'}, {label: 'Length of the output (outdur)'}],
    params: [{id: 'sildur', native: 'sildur', type: 'number', desc: 'Silence to add', unit: 's', range: [.000002, 32767], rangeText: '0.000002–32767 s', init: 1, modes: [1]},
      {id: 'outdur', native: 'outdur', type: 'number', desc: 'Length of the output', unit: 's', range: [d => d + .000002, d => d + 32767], rangeText: 'more than the source duration, up to source + 32767 s', init: d => Math.round((d + 1) * 1000) / 1000, modes: [2]}],
    argv: m => [m === 1 ? 'sildur' : 'outdur']
  });
})();
