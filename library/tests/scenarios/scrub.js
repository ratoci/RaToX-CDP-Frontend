// The single-file SCRUB keeps `params` in a global and has command() (argv only) and problem().
module.exports = {
  wavs: ['mono-a.wav'],
  old: {
    apply: `Object.assign(params, sc.params || {}); changed(); sync();
      return {version: 1, process: processId, name: 'Scrub', reference: {seconds: referenceDuration}, parameters: {...params}};`,
    problem: `return problem();`,
    command: `return {argv: command(), tables: {}};`,
    result: 'result'
  },
  cases: [
    {name: 'defaults', params: {}},
    {name: 'turns 0.3–1.4, ±12 st, 6 s', params: {early: .3, late: 1.4, low: -12, high: 12, duration: 6}},
    {name: 'single forward stroke, low −24', params: {forward: true, low: -24, high: 5}},
    {name: 'stereo', wavs: ['stereo.wav'], params: {early: .5, late: 1, duration: 3}},
    {name: 'early after late (error)', params: {early: 1.2, late: .8}},
    {name: 'pitch limits reversed (error)', params: {low: 10, high: -10}},
    {name: 'duration too short (error)', params: {duration: 0}}
  ]
};
