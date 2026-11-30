// GRAIN ASSESS · definition for cdp-lib
// CDP: grain assess infile. Prints "Maximum grains found = N at gate value G and windowlen 50ms".
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainassess', ...GRAIN_CMD('grain', 'assess'), title: 'GRAIN ASSESS', processId: 'cdp.grain.assess',
    paths: G.paths('ASSESS', 'grain assess'), manual: 'grainassess', textResult: true, renderLabel: 'Assess the gate',
    intro: 'Tries gate values and reports the gate that finds the most grains, for use as the -l gate of the other GRAIN processes.',
    params: [],
    modules: [{use: 'printedResult', name: 'assess.txt'},
      {use: 'textResult', label: 'Text printed by CDP', name: 'assess.txt', summary: t => { const m = /found = (\d+) at gate value ([\d.]+)/.exec(t); return m ? 'Rendered · ' + m[1] + ' grains at gate ' + Number(m[2]) : 'Rendered'; }}],
    argv: ['@out'], outputPath: () => '',
    notes: [G.note('ASSESS-001', 'CDP reports a window length of 50 ms. The other GRAIN processes read their -t window as seconds (GRAIN-001), so to use it there give -t 0.05.')]
  });
})();
