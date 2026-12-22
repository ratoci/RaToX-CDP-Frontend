// GRAIN FIND · definition for cdp-lib
// CDP: grain find infile out-textfile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]. Writes one grain-onset time (seconds) per line.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainfind', ...GRAIN_CMD('grain', 'find'), title: 'GRAIN FIND', processId: 'cdp.grain.find',
    paths: G.paths('FIND', 'grain find'), manual: 'grainfind', textResult: true, renderLabel: 'Write the grain onsets', dataPanel: true, timeline: G.timeline,
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: 'Writes the onset time of every grain CDP finds to a text file (seconds, one per line). The file can be edited and used as the timefile of GRAIN REPOSITION.',
    params: G.flags(),
    modules: [G.map(), {use: 'textResult', label: 'Grain onsets written by CDP (out-textfile)', name: 'grain-onsets.txt',
      openIn: [{label: 'Open in GRAIN REPOSITION', page: 'GrainReposition.html', file: '/times.txt', type: 'times', settings: G.FLAG_ORDER}]}],
    argv: G.FLAG_ORDER,
    notes: [...G.NOTES]
  });
})();
