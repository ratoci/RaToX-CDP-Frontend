// MODIFY SPACE · definition for cdp-lib
// CDP: modify space 1 infile outfile pan [-pprescale]     (mono in, stereo out)
//      modify space 2 infile outfile                       (stereo: mirror)
//      modify space 3 inpanfile outpanfile                 (pan text file: mirror)
//      modify space 4 infile outfile narrowing             (stereo: narrow)
// Argument types: cdp2k/parstruct.c (pan "D", narrowing "d", -p "d"); ranges: cdp2k/tklib1.c (pan −256 to 256,
// prescale 1/32767–2, default 0.7; narrowing −1 to 1). Pan law: pancalc() in modify/pan.c (panLane module).
(function () {
  const D = window.MODIFY_COMMON;
  // Mode 3 reads the pan lane as its input file (in the input position); the sound only sets the timeline and is not sent.
  CDP.modules.spaceInput = ctx => ({inputFiles: () => ctx.mode === 3 || !ctx.source ? {} : {'/in.wav': ctx.source.bytes}});
  CDP.process({
    key: 'space', ...MODIFY_CMD('modify', 'space'), title: 'SPACE', processId: 'cdp.modify.space',
    paths: D.paths('SPACE', 'modify space'), manual: 'space', dataPanel: true, timeline: D.timeline,
    intro: 'Places a mono sound in the stereo field (PAN), mirrors a stereo sound or a pan file left to right, or narrows the stereo image. Pan positions beyond ±1 put the sound beyond a speaker, heard as more distant.',
    modes: [{label: 'Pan a mono sound (PAN)'}, {label: 'Mirror a stereo sound (MIRROR)'}, {label: 'Mirror a pan file (MIRRORPAN)'}, {label: 'Narrow the stereo image (NARROW)'}],
    params: [
      D.pan({modes: [1, 3]}),
      D.prescale({modes: [1]}),
      {id: 'narrow', native: 'narrowing', type: 'number', desc: 'Width of the stereo image', range: [-1, 1], rangeText: '−1 to 1: 1 = unchanged, 0 = mono, negative = mirrored', init: 1, modes: [4]}
    ],
    modules: [{use: 'spaceInput'}, {use: 'panLane', prescale: 'prescale'},
      {use: 'textResult', modes: [3], label: 'Mirrored pan file written by CDP', name: 'mirrorpan.txt', from: 'SPACE MIRRORPAN', openIn: D.panOpen}],
    textResult: m => m === 3,
    outputPath: m => m === 3 ? '/out.txt' : '-f/out.wav', outPattern: m => m === 3 ? '^out\\.txt$' : undefined,
    argv: m => m === 3 ? ['pan', '@out'] : ['pan', 'prescale', 'narrow'],
    sourceCheck: (s, c) => c.mode === 1 ? D.mono(s, c) : c.mode === 2 || c.mode === 4 ? D.stereo(s, c) : '',
    check(s, c) {
      if (c.mode === 3 && !c.curves.lane('pan').curve) return 'MIRRORPAN reads a pan file: draw the pan positions as a curve.';
      return '';
    },
    notes: [
      D.note('SPACE-001', 'Mode 3 (MIRRORPAN) works on the pan file only: the page sends the pan lane as the input file and shows the mirrored file CDP writes. The loaded sound only sets the length of the timeline and is not sent to CDP.'),
      D.note('SPACE-002', 'Mode 1 needs a mono sound, modes 2 and 4 a stereo sound.')
    ]
  });
})();
