// NEWMIX MULTICHAN · the mixfile editor (cdp-lib/maquette.js) with a multichannel mixfile: Space view, routes, speakers.
// newmix multichan mixfile outsndfile [-sSTART] [-eEND] [-gATTENUATION] (newmix.c usage1; setup_newmix_param_ranges_and_defaults:
// start and end 0 to the mix duration, attenuation 0–1, default end = mix duration).
(function () {
  const mix = () => CDP.page?.module('maquette');
  const mixEnd = () => mix()?.duration() || 32767;
  const note = (id, text) => ({id, text});
  CDP.process({
    key: 'newmixmultichan', program: 'newmix', argv0: 'multichan', engine: ['newmix'], title: 'NEWMIX MULTICHAN', processId: 'cdp.newmix.multichan',
    paths: {cdp: 'Time domain › MULTICHANNEL › NEWMIX MULTICHAN', soundshaper: 'not yet verified', command: 'newmix multichan'},
    manual: 'newmixmultichan', input: 'none', downloadSuffix: 'newmix-multichan',
    intro: 'Mixes sounds into a multichannel sound as a multichannel mixfile instructs. Each line is a block in the maquette: x is its entry time; in the Space view each route of the line is a strip at its output channel. The speakers beside the line’s values show its routes. The mixfile text below is what CDP reads.',
    modules: [{use: 'maquette', format: 'multichannel', path: '/mixfile.mmx', gainField: 'gain', program: 'newmix'}, {use: 'multichannelMonitor'}],
    params: [
      {id: 'start', flag: '-s', native: 'START', desc: 'Mix start', type: 'number', unit: 's', range: [0, mixEnd], rangeText: '0 s to before the mix end, for testing',
        init: 0, omitWhen: s => s.start === 0, value: s => CDP.util.cdpNumber(s.start)},
      {id: 'end', flag: '-e', native: 'END', desc: 'Mix end', type: 'number', unit: 's', range: [0, mixEnd], rangeText: 'after the start, up to the mix end; blank = mix end',
        init: null, optional: true, value: s => CDP.util.cdpNumber(s.end)},
      {id: 'gain', flag: '-g', native: 'ATTENUATION', desc: 'Attenuation', type: 'number', range: [0, 1], rangeText: '0 to 1, 1 = none (0 gives silence)', init: 1, common: 'gain',
        omitWhen: s => s.gain === 1, value: s => CDP.util.cdpNumber(s.gain)}
    ],
    argv: ['@module:maquette', '@out', 'start', 'end', 'gain'],
    // The sounds are staged under their own names; only the mixfile goes on the command line.
    transformCommand: (cmd, ctx) => { const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))}; },
    check(state) {
      if (state.end !== null && state.end <= state.start) return 'Mix end (-e) must be after the mix start (-s).';
      return '';
    },
    notes: [
      note('NEWMIX-001', 'Documentation and engine. The usage says route levels run from −1 to 1; newmix refuses any negative level (“not of correct type”) and accepts levels above 1. The page allows 0 and above, as gains or dB (-6dB).'),
      note('Mixfile rules', 'Behaviour, verified with cdp-wasm 0.7.0. First line: the output channel count (1–64). Then name time chans and routes in:out level, as many as you like. An input channel with no route is left out; several routes to one output add up. A route to an output above the count refuses the whole mixfile. A line starting with ; is a comment (a muted line in the maquette). Silence before the first entry is skipped. The output is a 32-bit float WAV with the stated channel count. Sounds of any channel count, all at one sample rate. Names: as in SUBMIX MIX (no spaces, an extension).'),
      note('Manual', 'The manual’s example mixfile has a line “sound3.wav 0.0 4 1:5 0.25 2:6 0.25 3:7 4:8 0.25”: route 3:7 has no level, and newmix refuses such a line.'),
      note('Names', 'The page stages every sound under its CDP name: its file name with characters CDP cannot read replaced by _, ending in .wav. The mixfile and the ZIP use the same names, so the ZIP renders in a folder with newmix multichan as it does here.')
    ]
  });
})();
