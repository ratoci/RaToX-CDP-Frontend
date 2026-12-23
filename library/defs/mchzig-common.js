// MCHZIG definition, shared by the plain page (Mchzig.html) and Mchzig+ (MchzigPlus.html, plus = true: same processId,
// controls, command and render, plus the Zigzag ribbon of defs/mchzig-ribbon.js).
(() => {
  const file = '/timefile.txt';
  // One definition for the plain page and Mchzig+, which adds the ribbon view.
  window.MCHZIG_PAGE = plus => CDP.process({
    key: plus ? 'mchzigplus' : 'mchzig', ...(plus ? {processId: 'cdp.mchzig.mchzig'} : {}), program: 'mchzig', argv0: 'zag', engine: ['mchzig'], title: plus ? 'MCHZIG+' : 'MCHZIG',
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHZIG', command: 'mchzig zag'},
    manual: 'mchzig', dataPanel: true, firstMode: 2, showUnavailableModes: true,
    intro: mode => mode === 1 ? 'Read a mono sound back and forth at random source times while switching output channels.' + (plus ? ' Mchzig+ page: the same command and render as the plain MCHZIG page, with the zigzag ribbon.' : ' Plain faithful page. Mchzig+ shows the zigzag.') : 'Reads a mono sound forward and backward in the order you give and changes output channels between legs. Enter source timepoints in seconds. Consecutive legs in the same direction can be joined by CDP.',
    modes: [{label: 'Random zigzags'}, {label: 'Zigzag through a list of source times'}],
    refreshInitials: true,
    importPreset(p, _ctx, preset) {
      return p?.version === 1 && p.process === preset().process ? {...preset(), ...p, parameters: {...preset().parameters, ...p.parameters}} : p;
    },
    params: [
      {id: 'start', native: 'start', type: 'number', desc: 'Start of zigzag region', unit: 's', range: [0, d => d - .015], init: 0, modes: [1]},
      {id: 'end', native: 'end', type: 'number', desc: 'End of zigzag region', unit: 's', range: [.031, d => d], init: d => d, modes: [1]},
      {id: 'dur', native: 'dur', type: 'number', desc: 'Output duration', unit: 's', range: [d => d + .000002, 32767], init: d => 2 * d, common: 'duration', modes: [1]},
      {id: 'minzig', native: 'minzig', type: 'number', desc: 'Minimum zig length', unit: 's', range: [.031, d => d - .03], init: .031, modes: [1]},
      {id: 'maxzig', native: 'maxzig', flag: '-m', type: 'number', desc: 'Maximum zig length', unit: 's', range: [.031, d => d - .03], init: d => Math.min(2, d - .03), modes: [1]},
      {id: 'seed', native: 'seed', flag: '-r', type: 'integer', desc: 'Random seed', range: [0, 32767], init: 0, common: 'seed', modes: [1]},
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [2, 16], init: 8, common: 'channels', modes: [1, 2]},
      {id: 'splicelen', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice length', unit: 'ms',
        range: [1, 5000], rangeText: '1–5000 ms', init: 15, common: 'splice', modes: [1, 2]},
      {id: 'avoid', flag: '-a', type: 'switch', desc: 'Avoid adjacent channels', note: 'at least 5 output channels', modes: [1, 2]}
    ],
    argv: mode => mode === 2 ? ['@module:timefile', 'outchans', 'splicelen', 'avoid'] : ['start', 'end', 'dur', 'minzig', 'outchans', 'splicelen', 'maxzig', 'seed', 'avoid'],
    modules: [
      {use: 'textFile', key: 'timefile', file, modes: [2], loadFromPanel: true,
        label: 'Source timepoints (timefile, seconds from 0 to source duration, last timepoint can reach or pass the end)', init: ''},
      ...(plus ? [{use: 'mchzigRibbon'}] : []),
      {use: 'multichannelMonitor'}
    ],
    sourceCheck: (_state, ctx) => ctx.source.channels === 1 ? '' : 'CDP: “Mono files only”',
    check(state, ctx) {
      if (state.avoid && state.outchans < 5) return 'CDP: “Can\'t avoid adjacent chans + use all chans, with < 5 outchans.”';
      if (ctx.mode === 1) {
        if (state.maxzig <= state.minzig) return 'CDP: maximum zig duration <= minimum zig duration';
        if (state.minzig < (2 * state.splicelen + 1) / 1000) return 'Minimum zig length must be at least two splices plus 1 ms.';
        if (state.end <= state.start) return 'CDP: Zig start and end times incompatible.';
        if (Math.round((state.end - state.start) / state.minzig) < 1) return 'CDP: Zigzagging sector too short for zig-zag minlength specified.';
        return '';
      }
      const text = ctx.command().tables[file];
      const times = MCHAN_REUSE.numbers(text);
      if (times.some(t => t < 0)) return 'CDP: “Invalid zigzag time, less than zero”';
      if (!times.length) return 'CDP: “No data in file ' + file + '”';
      if (times.length < 2) return 'CDP: “Not enough zig information found in file ' + file + '”';
      const {rate, d} = ctx.source;
      const frame = t => Math.round(t * rate);
      const end = frame(d);
      if (end <= 2 * frame(state.splicelen / 1000)) return 'CDP: “Infile too short for splices.”';
      const frames = times.map(frame);
      const outside = frames.slice(0, -1).findIndex(t => t > end);
      if (outside >= 0) return 'CDP: “Invalid ' + (outside === 0 ? '1st ' : '') + 'zigtime ' + (frames[outside] / rate).toFixed(6) + '”';
      frames[frames.length - 1] = Math.min(end, frames.at(-1));
      if (frames.some((t, i) => i > 0 && Math.abs(t - frames[i - 1]) <= 3 * state.splicelen * rate / 1000)) {
        return 'Each zig must be longer than three splice lengths. CDP: “Some zigs too short to use with specified splicelen.”';
      }
      return '';
    },
    notes: [
      {id: 'MCHZIG-003', text: 'Mode 1: standalone/mchzig.c reads the seed (-r) only when vflag 0 is set, and vflag 0 is the -a switch. Without -a the seed is ignored and every run differs; with -a the same seed gives the same output (verified with cdp-wasm). The page warns when a seed is set without -a.'},
      {id: 'MCHZIG-001', text: 'The usage text lists a 25 ms splice default. standalone/mchzig.c uses MZIG_SPLICELEN = 15 ms. The page uses 15 ms.'},
      {id: 'MCHZIG-002', text: 'The usage requires each step to exceed three splice lengths. sort_zigs() uses two splices plus 1 ms for interior steps and a shorter limit at the file end. This editor checks the documented three-splice minimum before running CDP.'}
    ]
  });
})();
