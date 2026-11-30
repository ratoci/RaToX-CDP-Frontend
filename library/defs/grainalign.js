// GRAIN ALIGN · definition for cdp-lib
// CDP: grain align infile1 infile2 outfile offset gate2 [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// offset "d" 0–32767 s (GR_MAX_OFFSET), gate2 "D" 0–1 (default 0.3). The flags find the grains of infile1.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainalign', ...GRAIN_CMD('grain', 'align'), title: 'GRAIN ALIGN', processId: 'cdp.grain.align',
    paths: G.paths('ALIGN', 'grain align'), manual: 'grainalign', dataPanel: true, timeline: G.timeline,
    intro: 'Moves the grains of the second sound to the grain onsets of the first. The Grain map shows the grains of the first sound (the timing source).',
    params: [
      {id: 'offset', native: 'offset', type: 'number', desc: 'Time added to every grain onset', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: 0},
      {id: 'gate2', native: 'gate2', type: 'curve', desc: 'Gate for the grains of the second sound', range: [0, 1], rangeText: '0–1 of full scale', init: .3},
      ...G.flags({gateDesc: 'Gate for the grains of the first sound'})],
    modules: [{use: 'labelledSources', roles: ['Grain timing (infile1)', 'Grains to move (infile2)'], swap: true, title: 'Sources (infile1, infile2)',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Both sounds must have the same channel count (ALIGN-002).' : ''},
      G.map({help: 'Grains of the first sound, found by CDP (grain find) with the settings below. The dashed lines are its gate (-l).'})],
    argv: ['offset', 'gate2', ...G.FLAG_ORDER],
    notes: [...G.NOTES,
      G.note('ALIGN-002', 'Engine. CDP accepts two sounds with different channel counts, but writes the output header of the first sound over the samples of the second: a mono first sound and a stereo second sound give a mono file of twice the length. The page asks for equal channel counts.'),
      G.note('ALIGN-001', 'The timeline is the duration of the first sound; the gate2 curve is read at the times of the second sound.')]
  });
})();
