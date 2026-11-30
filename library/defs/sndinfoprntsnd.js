// SNDINFO PRNTSND · definition for cdp-lib
// CDP: sndinfo prntsnd infile outtextfile starttime endtime
// Ranges (cdp2k/tklib1.c, INFO_PRNTSND): start, end 0–source duration (0, duration). CDP writes one line per sample.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfoprntsnd', ...SNDINFO_CMD('sndinfo', 'prntsnd'), title: 'SNDINFO PRNTSND', processId: 'cdp.sndinfo.prntsnd',
    paths: N.paths('PRNTSND', 'sndinfo prntsnd'), manual: 'sndinfoprntsnd', textResult: true, renderLabel: 'Print the samples',
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: 'Writes the sample values between two times to a text file. Keep the range short: every sample is one line.',
    params: [{id: 'start', native: 'starttime', type: 'number', desc: 'Start', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: .1},
      {id: 'end', native: 'endtime', type: 'number', desc: 'End', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: .101}],
    markers: [N.timeMarker('start', 'Start'), N.timeMarker('end', 'End')],
    modules: [{use: 'textResult', label: 'Sample values written by CDP (outtextfile)', name: 'samples.txt'}],
    argv: ['start', 'end'],
    check: (s, c) => s.end <= s.start ? 'The end must be after the start.' : c.source && (s.end - s.start) * c.source.rate * c.source.channels > 200000 ? 'The range would print more than 200000 values; choose a shorter range.' : '',
    notes: [N.note('PRNTSND-001', 'The page refuses ranges of more than 200000 values, to keep the text result usable; CDP has no limit.')]
  });
})();
