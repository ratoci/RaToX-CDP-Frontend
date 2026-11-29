// SFEDIT MASKS · definition for cdp-lib
// CDP: sfedit masks mode infile outfile excisefile [-wsplice]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. excisefile: start–end pairs in increasing time order
// (INSERTSIL_MANY, EXCISE_TIMES). splice 0–5000 ms, default 15.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditmasks', ...SFEDIT_CMD('sfedit', 'masks'), title: 'SFEDIT MASKS', processId: 'cdp.sfedit.masks',
    paths: S.paths('MASKS', 'sfedit masks'), manual: 'sfeditmasks', output: '-f', dataPanel: true,
    intro: 'Replaces several parts of the source with silence. The output has the length of the source.',
    modes: S.UNIT_MODES,
    params: [S.splice()],
    modules: [{use: 'sourceRegions', file: '/masks.txt', label: 'Parts to silence (excisefile)', unit: S.unit, init: '0.3 0.5\n1 1.2'}],
    argv: ['@module:sourceRegions', 'splice']
  });
})();
