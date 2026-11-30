// SNDINFO MAXSAMP2 · definition for cdp-lib
// CDP: sndinfo maxsamp2 infile start end. Ranges (cdp2k/tklib1.c, INFO_MAXSAMP2): start, end 0–source duration (0, duration).
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfomaxsamp2', ...SNDINFO_CMD('sndinfo', 'maxsamp2'), title: 'SNDINFO MAXSAMP2', processId: 'cdp.sndinfo.maxsamp2',
    paths: N.paths('MAXSAMP2', 'sndinfo maxsamp2'), manual: 'sndinfomaxsamp2', textResult: true, renderLabel: 'Find the peak in the range',
    intro: 'Finds the largest sample between two times. Click or drag on the waveform to set the range.',
    params: [{id: 'start', native: 'start', type: 'number', desc: 'Start of the range', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 0},
      {id: 'end', native: 'end', type: 'number', desc: 'End of the range', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => d}],
    markers: [N.timeMarker('start', 'Start'), N.timeMarker('end', 'End')],
    modules: N.printed('maxsamp2.txt', t => { const v = N.grab(/maximum abs value:\.*\s*([\d.]+)/i, t), at = N.grab(/time:\s*\.*\s*([\d.]+)/i, t); return v ? 'peak ' + v + (at ? ' at ' + at + ' s' : '') : ''; }),
    argv: ['@out', 'start', 'end'], outputPath: () => '',
    check: s => s.end > s.start ? '' : 'The end must be after the start.'
  });
})();
