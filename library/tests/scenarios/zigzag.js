// The single-file ZIGZAG keeps its settings in a global `state` and has command() and validation().
module.exports = {
  controlIds: {start: 'f-start', end: 'f-end', min: 'f-min', max: 'f-max',
    duration: 'f-duration', splice: 'f-splice', seed: 'f-seed'},
  controlIdsByMode: {2: {splice: 'f-splice'}},
  wavs: ['mono-a.wav'],
  old: {
    apply: `state.mode = String(sc.mode); if (sc.route) state.route = sc.route.slice(); Object.assign(state.random, sc.random || {});
      if (sc.splice !== undefined) { state.spliceMode = 'explicit'; state.splice = sc.splice; }
      changed(); sync();
      return {version: 1, process: 'cdp.extend.zigzag', name: 'ZigZag', reference: {seconds: referenceDuration}, parameters: JSON.parse(JSON.stringify(state)), editor: {unit, bpm, grid: Number($('grid').value)}};`,
    problem: `return validation().errors[0] || '';`,
    command: true,
    result: 'result'
  },
  cases: [
    {name: 'mode 2 route of four visits', mode: 2, route: [.2, 1.5, .6, 1.8]},
    {name: 'mode 2 route, splice 30', mode: 2, route: [0, 1.9, .3, 1.2, .9], splice: 30},
    {name: 'mode 1 defaults (seed 17)', mode: 1},
    {name: 'mode 1 interval, legs, seed 5', mode: 1, random: {start: .3, end: 1.7, duration: 6, min: .12, max: .6, seed: 5}, splice: 8},
    {name: 'stereo mode 2', mode: 2, wavs: ['stereo.wav'], route: [.1, 1.2, .4]},
    {name: 'mode 2 visit outside source (error)', mode: 2, route: [.2, 5]},
    {name: 'mode 1 interval narrower than min leg (error)', mode: 1, random: {start: .5, end: .55, min: .1}},
    {name: 'mode 1 duration not above source (error)', mode: 1, random: {duration: 1}},
    {name: 'mode 1 min leg below two splices (error)', mode: 1, random: {min: .05}, splice: 40}
  ]
};
