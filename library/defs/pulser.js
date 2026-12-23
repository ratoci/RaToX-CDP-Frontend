// PULSER PULSER and PULSER MULTI · definition for cdp-lib
// CDP: pulser pulser 1 infile outfile dur pitch minrise maxrise minsus maxsus mindecay maxdecay speed scatter
//                     [-eexpr] [-Eexpd] [-ppscat] [-aascat] [-ooctav] [-bbend] [-sseed]
//      mode 2 omits pitch; mode 3 puts spacedata before dur, takes minsus/maxsus as curves and adds -wwidth.
//      MULTI takes several mono infiles and adds -r.
// Both pages call CDP.process(CDP_DEFS.pulser(multi)).
window.CDP_DEFS = window.CDP_DEFS || {};
// One definition for PULSER and PULSER MULTI; multi adds the inputs and limits of the second process.
CDP_DEFS.pulser = function (multi) {
  const susMax = multi ? .2 : 1;
  const envelope = (id, desc, init, lo, hi, extra = {}) => ({id, native: id, type: 'number', desc, unit: 's', range: [lo, hi], init, ...extra});
  const def = {
    key: multi ? 'pulsermulti' : 'pulser', program: 'pulser', argv0: multi ? 'multi' : 'pulser', title: multi ? 'PULSER MULTI' : 'PULSER',
    processId: multi ? 'cdp.pulser.pulsermulti' : 'cdp.pulser.pulser',
    paths: {cdp: 'Time domain › EXTEND › ' + (multi ? 'PULSER MULTI' : 'PULSER'), soundshaper: 'Soundfile › EXTEND/SEGMENT › ' + (multi ? 'PULSER MULTI' : 'PULSER'), command: multi ? 'pulser multi' : 'pulser pulser'},
    manual: multi ? 'pulsermulti' : 'pulser', engine: ['pulser'], mono: true,
    input: multi ? 'bank' : 'one',
    intro: multi ? 'Packets draw from the loaded mono WAVs. Each permutation uses every source once.' : 'Each packet takes material from one mono WAV.',
    modes: [{label: 'Pitched packets'}, {label: 'Packets from source beginning'}, {label: 'Packets from random source positions'}],
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [.02, 32767], init: 4},
    params: [
      envelope('minrise', 'Minimum rise', .02, .002, .2), envelope('maxrise', 'Maximum rise', .02, .002, .2),
      envelope('minsus', 'Minimum sustain', 0, 0, .2, {modes: [1, 2]}), envelope('maxsus', 'Maximum sustain', 0, 0, .2, {modes: [1, 2]}),
      envelope('mindecay', 'Minimum decay', .05, .02, 2), envelope('maxdecay', 'Maximum decay', .05, .02, 2),
      {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], init: 0, common: 'seed'},
      ...(multi ? [
        {id: 'multiWidth', native: 'width', flag: '-w', type: 'number', desc: 'Spatial scatter', range: [0, 0], rangeText: 'CDP MULTI accepts 0 only', init: 0, modes: [3]},
        {id: 'independent', flag: '-r', type: 'switch', desc: 'Independent source choice', states: ['permutation', 'random with replacement']}
      ] : []),
      // Curves, in the order of the lanes.
      {id: 'pitch', native: 'pitch', type: 'curve', desc: 'Packet pitch', unit: 'MIDI', rangeText: 'MIDI 24–96', range: [24, 96], init: 60, pitch: 'midi', modes: [1]},
      {id: 'speed', native: 'speed', type: 'curve', desc: 'Mean onset spacing', unit: 's', range: [.05, 1], init: .1},
      {id: 'scatter', native: 'scatter', type: 'curve', desc: 'Onset scatter', range: [0, 1], init: 0},
      {id: 'expr', native: 'expr', flag: '-e', type: 'curve', desc: 'Rise exponent', range: [.25, 4], init: 1},
      {id: 'expd', native: 'expd', flag: '-E', type: 'curve', desc: 'Decay exponent', range: [.25, 4], init: 1},
      {id: 'pscat', native: 'pscat', flag: '-p', type: 'curve', desc: 'Pitch scatter', unit: 'st', range: [0, 1], init: 0},
      {id: 'ascat', native: 'ascat', flag: '-a', type: 'curve', desc: 'Amplitude scatter', range: [0, 1], init: 0},
      {id: 'octav', native: 'octav', flag: '-o', type: 'curve', desc: 'Octave reinforcement', range: [0, 24], note: 'no change in mode 3 audio test', init: 0},
      {id: 'bend', native: 'bend', flag: '-b', type: 'curve', desc: 'Upward pitch bend', unit: 'st', range: [0, 24], init: 0},
      {id: 'minsus', native: 'minsus', type: 'curve', desc: 'Minimum sustain', unit: 's', range: [0, susMax], init: 0, modes: [3]},
      {id: 'maxsus', native: 'maxsus', type: 'curve', desc: 'Maximum sustain', unit: 's', range: [0, susMax], init: 0, modes: [3]},
      ...(multi ? [] : [{id: 'width', native: 'width', flag: '-w', type: 'curve', desc: 'Spatial scatter', range: [0, 1], init: 0, modes: [3]}])
    ],
    groupLabels: {musical: 'Musical groups', variation: 'Variation together'},
    groups: {
      musical: {
        'Pitch and pitch variation': ['pitch', 'pscat', 'bend', 'octav'],
        'Packet timing': ['speed', 'scatter'],
        'Packet envelope': ['expr', 'expd', 'minsus', 'maxsus'],
        'Level and space': multi ? ['ascat'] : ['ascat', 'width']
      },
      variation: {
        'Pitch and octave': ['pitch', 'octav', 'bend'],
        'Random variation': multi ? ['scatter', 'pscat', 'ascat'] : ['scatter', 'pscat', 'ascat', 'width'],
        'Onset spacing and sustain': ['speed', 'minsus', 'maxsus'],
        'Rise and decay shape': ['expr', 'expd']
      }
    },
    modules: [{use: 'speakerSets', modes: [3], choices: [multi ? 'Default output' : 'Mono / stereo by width', 'Fixed eight-channel set', 'Timed eight-channel sets']}],
    argv: m => [...(m === 3 ? ['@module:speakerSets'] : []), '@duration', ...(m === 1 ? ['pitch'] : []),
      'minrise', 'maxrise', 'minsus', 'maxsus', 'mindecay', 'maxdecay', 'speed', 'scatter',
      'expr', 'expd', 'pscat', 'ascat', 'octav', 'bend', 'seed', ...(m === 3 ? [multi ? 'multiWidth' : 'width'] : []), ...(multi ? ['independent'] : [])],
    check: (s, c) => multi && c.bank.length < 2 ? 'Load at least two mono WAVs.' : c.duration < .02 ? 'Output duration must be at least 0.02 s.' : ''
  };
  // Presets from the earlier PULSER editor ({process, mode, settings}) are converted on load.
  def.importPreset = function (old, c, current) {
    if (old?.process !== def.key || !old.settings) return old;
    if (!c.source) throw Error('Load the source WAVs before importing this preset.');
    if (![1, 2, 3].includes(old.mode)) throw Error('Invalid packet mode.');
    const names = multi ? c.bank.map(item => item.name) : [c.source.name];
    if (old.sources?.length && JSON.stringify(names) !== JSON.stringify(old.sources)) throw Error('Load these sources in order: ' + old.sources.join(', '));
    const m = old.mode, settings = old.settings[m] || {}, doc = current();
    doc.mode = m; doc.space = old.space ?? '0'; doc.route = old.route ?? [];
    doc.reference = {seconds: c.source.d, rate: c.source.rate, name: c.source.name};
    doc.parameters = Object.fromEntries(def.params.filter(p => p.type !== 'curve').map(p => [p.id, p.init ?? false]));
    for (const p of def.params.filter(q => q.type === 'curve')) doc.automation.parameters[p.id] = {value: p.init, curve: false, points: [], axis: null, distribution: null};
    const order = ['dur', ...(m === 1 ? ['pitch'] : []), 'minrise', 'maxrise', 'minsus', 'maxsus', 'mindecay', 'maxdecay', 'speed', 'scatter'];
    const defaults = [2, ...(m === 1 ? [60] : []), .01, .05, .01, .05, .03, .1, .15, 0];
    // Reads one parameter from a legacy text preset.
    function assign(id, text) {
      if (id === 'independent') { doc.parameters[id] = !!text; return; }
      const nums = String(text).trim().split(/\s+/).map(Number);
      if (!nums.every(Number.isFinite)) throw Error('Invalid ' + id + ' value.');
      if (id === 'dur') { doc.automation.duration = nums[0]; return; }
      const lane = doc.automation.parameters[id];
      if (!lane || (m !== 3 && ['minsus', 'maxsus'].includes(id))) {
        if (nums.length !== 1) throw Error('Expected a fixed value for ' + id);
        doc.parameters[id] = nums[0]; return;
      }
      if (nums.length === 1) { lane.value = nums[0]; return; }
      if (nums.length % 2) throw Error('Expected time/value pairs for ' + id);
      for (let i = 0; i < nums.length; i += 2) lane.points.push([nums[i], nums[i + 1]]);
      if (lane.points[0][0] > 0) lane.points.unshift([0, lane.points[0][1]]);
      lane.value = lane.points[0][1]; lane.curve = true;
    }
    order.forEach((id, i) => assign(id, settings['p' + i] ?? defaults[i]));
    const flags = {e: 'expr', E: 'expd', p: 'pscat', a: 'ascat', o: 'octav', b: 'bend', s: 'seed', w: multi ? 'multiWidth' : 'width', r: 'independent'};
    for (const [flag, id] of Object.entries(flags)) { const v = settings['f' + flag]; if (v !== undefined && v !== '') assign(id, v); }
    return doc;
  };
  return def;
};
