// SFEDIT EXCISES · definition for cdp-lib
// CDP: sfedit excises mode infile outfile excisefile [-wsplice]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. excisefile: start–end pairs in increasing time order
// (EXCISE_TIMES). splice 0–5000 ms, default 15.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditexcises', ...SFEDIT_CMD('sfedit', 'excises'), title: 'SFEDIT EXCISES', processId: 'cdp.sfedit.excises',
    paths: S.paths('EXCISES', 'sfedit excises'), manual: 'sfeditexcises', output: '-f', dataPanel: true,
    intro: 'Removes several parts of the source and joins what remains with splices.',
    modes: S.UNIT_MODES,
    params: [S.splice()],
    modules: [{use: 'sourceRegions', file: '/excise.txt', label: 'Parts to remove (excisefile)', unit: S.unit, init: '0.3 0.5\n1 1.2'}],
    argv: ['@module:sourceRegions', 'splice']
  });
})();
