// MODIFY SCALEDPAN · definition for cdp-lib
// CDP: modify scaledpan infile outfile pan [-pprescale]
// pan "D" (cdp2k/parstruct.c), −256 to 256; prescale 1/32767–2, default 0.7 (cdp2k/tklib1.c). Mono in, stereo out.
// CDP stretches the times of a pan file so that its last time falls at the end of the sound.
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'scaledpan', ...MODIFY_CMD('modify', 'scaledpan'), title: 'SCALEDPAN', processId: 'cdp.modify.scaledpan',
    paths: D.paths('SCALEDPAN', 'modify scaledpan'), manual: 'scaledpan', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Pans a mono sound like SPACE mode 1, but CDP first stretches the times of the pan file so that the file ends with the sound. One pan file can then be used on sounds of any length.',
    params: [D.pan({alwaysFile: true}), D.prescale()],   // SCALEDPAN-002: a fixed position is written as a file
    modules: [{use: 'panLane', prescale: 'prescale'}],
    argv: ['pan', 'prescale'],
    sourceCheck: D.mono,
    notes: [
      D.note('SCALEDPAN-001', 'The page writes the pan file over the source duration, so CDP’s stretching leaves the times as drawn. A pan file pasted in the Data files panel (“Use for the render”) is stretched by CDP to the length of the sound.'),
      D.note('SCALEDPAN-002', 'Engine. With a single pan value in place of a file, CDP warns “Scaled pan is no different to ordinary panning” and then stops with a system error (“Can’t write to output soundfile”). The page therefore writes a fixed position as a pan file with two timepoints, which CDP accepts.')
    ]
  });
})();
