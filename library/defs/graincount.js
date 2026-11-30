// GRAIN COUNT · definition for cdp-lib
// CDP: grain count infile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]. CDP prints "N grains found at this gate level."
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'graincount', ...GRAIN_CMD('grain', 'count'), title: 'GRAIN COUNT', processId: 'cdp.grain.count',
    paths: G.paths('COUNT', 'grain count'), manual: 'graincount', textResult: true, renderLabel: 'Count the grains', dataPanel: true, timeline: G.timeline,
    intro: 'Counts the grains CDP finds in a grainy sound (one with short gaps between its events) at the given gate and gap settings. The Grain map shows the same grains on the waveform.',
    params: G.flags(),
    modules: [G.map(), {use: 'printedResult', name: 'count.txt'},
      {use: 'textResult', label: 'Text printed by CDP', name: 'count.txt', summary: t => { const m = /(\d+) grains found/.exec(t); return m ? 'Rendered · ' + m[1] + ' grains' : 'Rendered'; }}],
    argv: ['@out', ...G.FLAG_ORDER], outputPath: () => '',
    notes: [...G.NOTES]
  });
})();
