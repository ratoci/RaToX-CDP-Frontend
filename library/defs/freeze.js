// EXTEND FREEZE · definition for cdp-lib
// CDP: extend freeze 1 infile outfile outduration delay rand pshift ampcut starttime_of_freeze endtime gain [-sseed]
//      extend freeze 2 infile outfile repetitions delay rand pshift ampcut starttime_of_freeze endtime gain [-sseed]
CDP.process({
  key: 'freeze', program: 'extend', argv0: 'freeze', title: 'FREEZE', processId: 'cdp.extend.freeze',
  paths: {cdp: 'Time domain › EXTEND › FREEZE', soundshaper: 'Soundfile › REVERB/DELAY › FREEZE-DELAY', command: 'extend freeze'},
  manual: 'freeze', engine: ['extend'], output: '-f',
  intro: 'Drag the ends of the frozen interval on the source. CDP repeats this interval and retains the surrounding material.',
  modes: [{label: 'Target duration'}, {label: 'Repetition count'}],
  timeline: {native: 'outduration', desc: 'Target output', unit: 's', range: [0, 32767], init: d => Math.min(d * 2, 32767), label: m => m === 1 ? 'Target output (outduration, at least the source duration)' : 'Automation span'},
  params: [
    {id: 'count', native: 'repetitions', type: 'integer', desc: 'Repetitions', range: [1, 32767], init: 4, modes: [2]},
    {id: 'start', native: 'starttime_of_freeze', type: 'number', desc: 'Freeze start', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d * .2},
    {id: 'end', native: 'endtime', type: 'number', desc: 'Freeze end', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d * .7},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Frozen segment gain', range: [.25, 4], init: 1, common: 'gain'},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], note: '0 = fresh draw', init: 0, common: 'seed'},
    {id: 'spacing', native: 'delay', type: 'curve', desc: 'Delay', unit: 's', range: [.000002, 100], init: d => Math.min(.1, d * .25), view: d => [.000002, Math.min(100, Math.max(.2, d))],
      // Checks on the delay lane against CDP's minimum and the frozen interval.
      laneCheck: (v, c) => {
        const r = c.rate, s = c.state;
        if (Math.round(c.curves.valueAt('spacing', s.start) * r) < 512) return 'At the start of the frozen interval, allow at least 512 frames of delay (' + CDP.util.fmt(512 / r, 7) + ' s) for CDP’s splice.';
        if (v.every(x => Math.round(x * r) > Math.round(s.end * r) - Math.round(s.start * r))) return 'The minimum delay exceeds the selected source interval.';
        return v.some(x => Math.round(x * r) < 1) ? 'Delay must advance by at least one sample frame.' : '';
      }},
    {id: 'rand', native: 'rand', type: 'curve', desc: 'Delay scatter', range: [0, 1], init: 0},
    {id: 'pshift', native: 'pshift', type: 'curve', desc: 'Pitch scatter', unit: 'st', range: [0, 12], init: 0},
    {id: 'ampcut', native: 'ampcut', type: 'curve', desc: 'Amplitude cut', range: [0, 1], init: 0}
  ],
  argv: m => [m === 1 ? '@duration' : 'count', 'spacing', 'rand', 'pshift', 'ampcut', 'start', 'end', 'gain', 'seed'],
  markers: [
    {id: 'start', get: s => s.start, set: (s, t) => { s.start = Math.min(t, s.end); }, scale: (s, k) => { s.start *= k; }},
    {id: 'end', get: s => s.end, set: (s, t) => { s.end = Math.max(t, s.start); }, scale: (s, k) => { s.end *= k; }}
  ],
  check: (s, c) => Math.round(s.end * c.source.rate) - Math.round(s.start * c.source.rate) <= 512 ? 'Select a frozen interval longer than 512 sample frames.' : c.mode === 1 && c.duration < c.source.d ? 'Target duration must be at least the source duration.' : '',
  readout: (s, c) => 'Frozen interval · ' + CDP.util.seconds(s.end - s.start) + (c.mode === 2 ? ' · Repetition count sets the stopping rule. The automation span sets the curve ruler.' : '')
});
