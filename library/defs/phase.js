// PHASE · definition for cdp-lib
// CDP: phase phase 1 infile outfile
//      phase phase 2 infile outfile [-ttransfer]
// CDP8 dev/standalone/phase.c: -t "d", 0–1, default 1. Mode 2 needs a stereo file.
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'phase', ...MODIFY_CMD('phase', 'phase'), title: 'PHASE', processId: 'cdp.phase.phase',
    paths: D.paths('PHASE', 'phase phase'), manual: 'phase', output: '-f',
    intro: 'Mode 1 inverts the phase of a sound. Mode 2 widens a stereo image: each channel has part of the other channel, inverted, added to it, which cancels what the two channels share.',
    modes: [{label: 'Invert the phase'}, {label: 'Enhance stereo separation'}],
    params: [{id: 'transfer', native: 'transfer', flag: '-t', type: 'number', desc: 'Signal used in the phase cancellation', range: [0, 1], rangeText: '0–1, 1 = all', init: 1, modes: [2]}],
    argv: ['transfer'],
    notes: [D.note('PHASE-001', 'Mode 1 gives the same result as MODIFY LOUDNESS mode 6 (invert phase).')],
    sourceCheck: (s, c) => c.mode === 2 ? D.stereo(s, c) : ''
  });
})();
