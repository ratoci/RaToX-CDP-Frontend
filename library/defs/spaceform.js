// MODIFY SPACEFORM · definition for cdp-lib
// CDP: modify spaceform outpanfile cyclelen width dur quantisation phase
// "DDddd" (cdp2k/parstruct.c SIN_TAB); ranges (cdp2k/tklib1.c): cyclelen 0.01–100 s (default 1), width 0–1 (1),
// dur 0–32767 s (10), quantisation 0.005–1 s (0.01), phase 0–360° (0). Writes a pan file (time–position pairs) for
// SPACE mode 1, SCALEDPAN or DSHIFT. No sound is needed; the timeline is the file duration (dur).
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'spaceform', ...MODIFY_CMD('modify', 'spaceform'), title: 'SPACEFORM', processId: 'cdp.modify.spaceform',
    paths: D.paths('SPACEFORM', 'modify spaceform'), manual: 'spaceform', input: 'none', dataPanel: true, textResult: true,
    renderLabel: 'Write the pan file',
    timeline: {init: 10, range: [.01, 32767], label: () => 'Pan file duration (dur, s)'},
    intro: 'Writes a pan file that swings the sound from side to side along a sine curve. Cycle length and width may change over time. Open the result in SPACE, SCALEDPAN or DSHIFT.',
    params: [
      {id: 'cyclelen', native: 'cyclelen', type: 'curve', desc: 'Length of one pan cycle', unit: 's', range: [.01, 100], rangeText: '0.01–100 s', init: 1, view: [0, 4]},
      {id: 'width', native: 'width', type: 'curve', desc: 'Width of the swing', range: [0, 1], rangeText: '0–1, 1 = speaker to speaker', init: 1},
      {id: 'quant', native: 'quantisation', type: 'number', desc: 'Time step between positions', unit: 's', range: [.005, 1], rangeText: '0.005–1 s, under half the shortest cycle', init: .01},
      {id: 'phase', native: 'phase', type: 'number', desc: 'Start position on the cycle', unit: '°', range: [0, 360], rangeText: '0–360°: 0 = centre moving right, 90 = right, 270 = left', init: 0}
    ],
    modules: [{use: 'textResult', label: 'Pan file written by CDP (time, position)', name: 'spaceform.txt', from: 'SPACEFORM', openIn: D.panOpen}],
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    argv: ['@out', 'cyclelen', 'width', '@duration', 'quant', 'phase'],
    check(s, c) {
      const shortest = Math.min(...c.curves.rows('cyclelen').map(n => n.v));
      if (s.quant >= shortest / 2) return 'The time step (quantisation, ' + s.quant + ' s) must be shorter than half the shortest cycle (' + shortest + ' s).';
      return '';
    },
    notes: [
      D.note('SPACEFORM-001', 'Documentation. The usage text says phase 0 is full left and 360 full right. In CDP8 the position is a sine: phase 0 starts at the centre moving right, 90 starts at the right speaker, 180 at the centre moving left, 270 at the left speaker.')
    ]
  });
})();
