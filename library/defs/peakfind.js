// PEAKFIND · definition for cdp-lib
// CDP: peakfind peakfind infile outfile windowsize [-tthreshold]
// Ranges (standalone/peakfind.c): windowsize 1–500 ms (100); threshold 0–1 (0). CDP writes a text list of peak times.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'peakfind', ...SNDINFO_CMD('peakfind', 'peakfind'), title: 'PEAKFIND', processId: 'cdp.peakfind.peakfind',
    paths: N.paths('PEAKFIND', 'peakfind peakfind'), manual: 'peakfind', textResult: true, renderLabel: 'Find the peaks',
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: 'Finds the times of the loudness peaks in a sound and writes them as a text list (for example for RETIME mode 1).',
    params: [{id: 'window', native: 'windowsize', type: 'number', desc: 'Window for finding successive peaks', unit: 'ms', range: [1, 500], rangeText: '1–500 ms', init: 100},
      {id: 'thresh', native: 'threshold', flag: '-t', type: 'number', desc: 'Level below which peaks are ignored', range: [0, 1], rangeText: '0–1; 0 = relative to the local maximum', init: 0, omitWhen: s => s.thresh === 0}],
    modules: [{use: 'textResult', label: 'Peak times written by CDP (outfile)', name: 'peaks.txt'}],
    argv: ['window', 'thresh'],
    notes: [N.note('PEAKFIND-001', 'Without a threshold CDP compares each window with the local maximum over several windows, and refuses a sound too short for that (“File too short to scan peaks without a threshold value”). Set a threshold for short sounds.')]
  });
})();
