// MULTIMIX CREATE · CDP writes a multichannel mixfile from a list of sounds; the page shows it in the mixfile editor
// (cdp-lib/maquette.js, role 'create': read-only) and plays it with newmix multichan, as the TANGENT pages do.
// multimix create 1-8 infile1 infile2 [infile3..] mixfile [params] (multimix.c usage2, setup_multimix_application,
// setup_multimix_param_ranges_and_defaults; modes 0-based in the source).
(function () {
  const maq = ctx => ctx.module('maquette');
  const note = (id, text) => ({id, text});
  const n = (id, native, desc, range, init, rangeText, extra = {}) => ({id, native, desc, type: 'number', range, init, rangeText, value: s => CDP.util.cdpNumber(s[id]), ...extra});
  const i = (id, native, desc, range, init, rangeText, extra = {}) => ({id, native, desc, type: 'integer', range, init, rangeText, ...extra});
  // Worker job: multimix writes the mixfile (kept unchanged), newmix multichan plays it.
  const JOB = CUSTOM => {
    // Worker: MULTIMIX CREATE writes the mixfile and NEWMIX MULTICHAN renders it, so the page returns sound.
    CUSTOM.multimix = async (data, run, stdout) => {
      const step = (prog, argv, inputs, tables, out) => cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, stdout, stdout, out);
      const [mix] = await step('multimix', data.argv, data.inputs, data.tables, /^out\.mmx$/);
      const outs = await step('newmix', ['multichan', '/out.mmx', '/out.wav'], {...data.inputs, '/out.mmx': mix.bytes}, {}, /^out\.wav$/);
      return {outs, mmx: new TextDecoder().decode(mix.bytes)};
    };
  };
  // The render: CDP's own two commands; the maquette shows the mixfile multimix wrote.
  CDP.modules.multimixJob = ctx => ({
    // The render job; the shown command text has both steps.
    renderJob() {
      const {argv, tables} = ctx.command();
      return {message: {custom: 'multimix', argv, tables, inputs: maq(ctx).inputFiles()}, tables,
        commandText: 'multimix ' + argv.join(' ') + '\nnewmix multichan /out.mmx /out.wav'};
    },
    rendered(data) { if (typeof data.mmx === 'string') maq(ctx).showMixfile(data.mmx); }
  });
  const chans = ctx => maq(ctx)?.order().map(nm => maq(ctx).sounds().find(s => s.name === nm)?.chans) || [];
  CDP.process({
    key: 'multimixcreate', program: 'multimix', argv0: 'create', engine: ['multimix', 'newmix'], title: 'MULTIMIX CREATE', processId: 'cdp.multimix.create',
    paths: {cdp: 'Time domain › MULTICHANNEL › MULTIMIX CREATE', command: 'multimix create'},
    manual: 'multimixcreate', input: 'none', downloadSuffix: 'multimix-create', workerCode: JOB,
    intro: 'Converts a list of sounds into a multichannel mixfile: the mode sets where each sound starts and which outputs it goes to. CDP writes the mixfile; the page shows it in the maquette (read-only) and plays it with newmix multichan. Open it in NEWMIX MULTICHAN to edit it.',
    modes: [{label: 'All sounds start at time zero'}, {label: 'Each sound starts where the previous one ends'}, {label: 'Each sound starts a timestep after the previous start'},
      {label: 'Stereo over narrow and wide pairs (8 outputs)'}, {label: 'Stereo over 8 speakers, pair at the front'}, {label: 'N mono sounds to N successive outputs'},
      {label: 'Mono sounds to successive outputs, wrapping round'}, {label: 'All at time zero, chosen output count'}],
    modules: [{use: 'maquette', format: 'multichannel', role: 'create', path: '/out.mmx'}, {use: 'multimixJob'}, {use: 'multichannelMonitor'}],
    outputPath: () => '/out.mmx',
    params: [
      n('timestep', 'TIMESTEP', 'Time between entries', [0, 10000], 1, '0–10000 s', {unit: 's', modes: [3]}),
      n('balance', 'BALANCE', 'Balance, wide pair to narrow pair', [0, 256], 1, '0–256; below 1 the wide pair is quieter, above 1 the narrow pair', {modes: [4]}),
      n('stage', 'STAGE', 'Front pair level', [0, 1], 1, '0–1', {modes: [5]}),
      n('wide', 'WIDE', 'Front-wide pair level', [0, 1], 1, '0–1', {modes: [5]}),
      n('rearwide', 'REARWIDE', 'Rear-wide pair level', [0, 1], 1, '0–1', {modes: [5]}),
      n('rear', 'REAR', 'Rear pair level', [0, 1], 1, '0–1', {modes: [5]}),
      i('ochans', 'OCHANS', 'Output channels', [2, 16], 8, '2–16', {modes: [7, 8]}),
      i('startch', 'STARTCH', 'First output channel', [1, 16], 1, '1 to the output count', {modes: [7]}),
      i('skip', 'SKIP', 'Channel step', [-16, 16], 1, '−16 to 16; 1 = next channel, 2 = every other, −1 = backwards, 0 = same channel', {flag: '-s', modes: [7], omitWhen: s => s.skip === 1}),
      n('tstep', 'TIMESTEP', 'Time between entries', [0, 3600], 0, '0–3600 s', {flag: '-t', unit: 's', modes: [7], omitWhen: s => s.tstep === 0})
    ],
    argv: ['timestep', 'balance', 'stage', 'wide', 'rearwide', 'rear', 'ochans', 'startch', 'skip', 'tstep'],
    // The sounds go on the command line by their bare names, in the list's order (a sound may come twice): the mixfile
    // CDP writes then names them as the files in the ZIP and in NEWMIX MULTICHAN.
    transformCommand: (cmd, ctx) => {
      const m = maq(ctx), paths = m.stagedPaths(), [argv0, mode, ...rest] = cmd.argv;
      return {...cmd, argv: [argv0, mode, ...m.order(), ...rest.filter(a => !paths.has(a))]};
    },
    check(state, ctx) {
      const c = chans(ctx);
      if ((ctx.mode === 4 || ctx.mode === 5) && c.some(x => x > 2)) return 'Modes 4 and 5 take mono or stereo sounds only (CDP: “too many channels for this mode”).';
      if ((ctx.mode === 6 || ctx.mode === 7) && c.some(x => x !== 1)) return 'Modes 6 and 7 take mono sounds only.';
      if (ctx.mode === 7 && state.startch > state.ochans) return 'The first output channel must not be above the output count.';
      if (ctx.mode === 8 && c.some(x => x > state.ochans)) return 'A sound has more channels than the output count.';
      return '';
    },
    notes: [
      note('Modes', 'Verified with cdp-wasm 0.7.0. Modes 1–3 and 8 route channel n of each sound to output n at level 1; the output count is the largest channel count (mode 8: the count you set). Mode 4 writes 8 outputs: each channel to its narrow pair at level 1 and its wide pair at BALANCE (BALANCE above 1: the wide pair at 1, the narrow pair at 1/BALANCE). Mode 5 writes 8 outputs with the four pair levels. A mono sound in modes 4 and 5 is treated as two identical channels. Mode 6: one mono sound per output, output count = number of sounds. Mode 7: mono sounds go to STARTCH, then every SKIP channels, wrapping round the output count, each TIMESTEP later.'),
      note('Names', 'The page gives CDP the sounds by their CDP names (characters CDP cannot read become _, .wav kept), so the mixfile names the files of the ZIP and opens with its sounds in NEWMIX MULTICHAN.')
    ]
  });
})();
