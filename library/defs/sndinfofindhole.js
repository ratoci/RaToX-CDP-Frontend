// SNDINFO FINDHOLE · definition for cdp-lib
// CDP: sndinfo findhole infile [-tthreshold]
// Range (cdp2k/tklib1.c, INFO_FINDHOLE): threshold 0–1 (0). CDP prints the result.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfofindhole', ...SNDINFO_CMD('sndinfo', 'findhole'), title: 'SNDINFO FINDHOLE', processId: 'cdp.sndinfo.findhole',
    paths: N.paths('FINDHOLE', 'sndinfo findhole'), manual: 'sndinfofindhole', textResult: true, renderLabel: 'Find the largest hole',
    intro: 'Finds the longest stretch of the sound whose level stays below the threshold, and reports its length and start time.',
    params: [{id: 'thresh', native: 'threshold', flag: '-t', type: 'number', desc: 'Level below which the sound counts as a hole', range: [0, 1], rangeText: '0–1; 0 = digital silence only', init: .01, note: 'CDP default 0', omitWhen: s => s.thresh === 0}],
    modules: N.printed('findhole.txt', t => { const m = /holesize is ([\d.]+) at time ([\d.]+)/i.exec(t); return m ? m[1] + ' s at ' + m[2] + ' s' : ''; }),
    argv: ['@out', 'thresh'], outputPath: () => '',
    notes: [N.note('FINDHOLE-001', 'Documentation. The manual shows -t as required; CDP treats it as optional (default 0). With 0 only exact digital silence counts; CDP then often reports a hole of 0 s at time 0.')]
  });
})();
