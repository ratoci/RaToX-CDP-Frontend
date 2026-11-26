// The single-file REPEATER keeps rows/params in globals and has command() and validation().
module.exports = {
  wavs: ['mono-a.wav'],
  old: {
    apply: `$('mode').value = String(sc.mode); rows = sc.rows.map(r => ({...r})); index = rows.length ? 0 : -1;
      for (const [k, v] of Object.entries(sc.texts || {})) params[k].input.value = v;
      changed(); sync();
      return {process: 'cdp.repeater.repeater', version: 1, name: 'Repeater', source: source.name, mode: sc.mode, rows, parameters: Object.fromEntries(Object.entries(params).map(([k, p]) => [k, p.input.value]))};`,
    problem: `return validation().errors[0] || '';`,
    command: true,
    result: 'result'
  },
  cases: [
    {name: 'mode 1, two regions', mode: 1, rows: [{start: .1, end: .4, count: 3, spacing: .5}, {start: 1, end: 1.3, count: 2, spacing: .2}]},
    {name: 'mode 1 zero spacing (expanded to region length)', mode: 1, rows: [{start: .2, end: .45, count: 4, spacing: 0}]},
    {name: 'mode 2 gaps, rand 3, prand 2', mode: 2, rows: [{start: .3, end: .6, count: 3, spacing: .1}, {start: 1.2, end: 2, count: 0, spacing: .3}], texts: {rand: '3', prand: '2'}},
    {name: 'mode 3 accel table', mode: 3, rows: [{start: .5, end: .7, count: 6, spacing: .3}], texts: {accel: '0 2\n1 4\n2 6', warp: '1', fade: '.5'}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav'], rows: [{start: .2, end: .5, count: 2, spacing: .4}]},
    {name: 'region at end not last (error)', mode: 1, rows: [{start: 1.5, end: 2, count: 2, spacing: .2}, {start: .1, end: .3, count: 2, spacing: .2}]},
    {name: 'bad accel (error)', mode: 3, rows: [{start: .1, end: .4, count: 2, spacing: .2}], texts: {accel: '20'}},
    {name: 'no regions (error)', mode: 1, rows: []}
  ]
};
