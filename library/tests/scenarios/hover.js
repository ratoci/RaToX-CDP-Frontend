const lane = (value, points, distribution) => ({curve: !!points, value, points: points || [], distribution});
module.exports = {
  wavs: ['mono-a.wav'],
  old: {
    apply: `const s = processState();
      if (sc.params?.splice !== undefined) s.spliceMs = sc.params.splice;
      if (sc.automation) { s.durationSeconds = sc.automation.duration ?? s.durationSeconds;
        for (const [id, l] of Object.entries(sc.automation.lanes || {})) s.parameters[id] = {...s.parameters[id], mode: l.curve ? 'curve' : 'fixed', fixed: l.value, points: l.points, distribution: l.distribution ?? null}; }
      if (sc.editor) Object.assign(s.editor, sc.editor);
      restoreState(s); return processState();`,
    problem: `return document.getElementById('error').textContent;`,
    reset: `stopJob(); sync();`,
    result: 'output'
  },
  cases: [
    {name: 'defaults', mode: 1},
    {name: 'fixed values, splice 4, 3 s', mode: 1, params: {splice: 4}, automation: {duration: 3, lanes: {frq: lane(12), loc: lane(.7), frqrand: lane(.2), locrand: lane(.1)}}},
    {name: 'location and frequency curves', mode: 1, params: {splice: 1.5},
      automation: {duration: 5, lanes: {loc: lane(.2, [[0, .2], [2.5, 1.6], [5, .4]]), frq: lane(15, [[0, 15], [5, 60]]), locrand: lane(.3, [[0, 0], [5, .5]])}}},
    {name: 'exponential frequency ramp, adaptive', mode: 1,
      automation: {duration: 4, lanes: {frq: lane(5, [[0, 5], [4, 200]], {kind: 'exp', lo: 5, hi: 200, k: 20})}}},
    {name: 'logarithmic location, grid sampling', mode: 1, editor: {sampling: 'grid', grid: .25},
      automation: {duration: 4, lanes: {loc: lane(.1, [[0, .1], [4, 1.8]], {kind: 'log', lo: .1, hi: 1.8, k: 5})}}},
    {name: 'splice above limit (error)', mode: 1, params: {splice: 40}, automation: {lanes: {frq: lane(100)}}},
    {name: 'location outside source (error)', mode: 1, automation: {lanes: {loc: lane(50)}}}
  ]
};
