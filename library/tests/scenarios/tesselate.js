// The single-file TESSELATE keeps its bank in a global and has command() and validation().
module.exports = {
  wavs: ['mono-a.wav', 'mono-b.wav'],
  old: {
    apply: `bank.forEach((s, i) => { if (sc.slots?.[i]) Object.assign(s, sc.slots[i]); });
      if (sc.channels) { $('channels').value = String(sc.channels); setRouting(sc.type ?? 0); } else if (sc.type !== undefined) setRouting(sc.type);
      if (sc.cycle) $('cycle').value = sc.cycle; if (sc.duration) $('duration').value = sc.duration;
      changed(); draw();
      return {process: 'tesselate', channels: channelCount(), type: routingType(), cycle: cycle(), duration: duration(), slots: bank.map(({id, name, hash, count, entry}) => ({id, name, hash, count, entry}))};`,
    problem: `return validation().errors[0] || '';`,
    command: true,
    result: 'result'
  },
  cases: [
    {name: 'two sources, defaults (8 ch, odd/even)'},
    {name: 'entries and counts, 4 ch adjacent', channels: 4, type: 1, cycle: .8, duration: 10, slots: [{count: 3, entry: 0}, {count: 7, entry: .35}]},
    {name: 'three sources, 6 ch, type 2', wavs: ['mono-a.wav', 'mono-b.wav', 'mono-a.wav'], channels: 6, type: 2, duration: 8, slots: [{count: 5, entry: .1}, {count: 4, entry: .5}, {count: 9, entry: .75}]},
    {name: 'equal entries (error)', slots: [{count: 4, entry: .2}, {count: 5, entry: .2}]},
    {name: 'output shorter than cycle (error)', cycle: 5, duration: 2}
  ]
};
