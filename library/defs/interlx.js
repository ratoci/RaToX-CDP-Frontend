(() => {
  const {el} = CDP.util;
  const maxInputs = 16, output = '/out.wav';
  const formats = [
    '0 · Standard WAV', '1 · Generic WAVE_EX', '2 · WAVE_EX mono, stereo or quad', '3 · LCRS quad surround',
    '4 · 5.1 surround', '5 · Ambisonic B-format', '6 · 5.0 surround', '7 · 7.1 surround', '8 · Cube surround', '9 · 6.1 surround'
  ];
  const limits = {2: [1, 2, 4], 3: [4], 4: [6], 6: [5], 7: [8], 8: [8], 9: [7]};
  const errors = {2: 'infile nchans incompatible with requested WAVE-EX format', 3: 'result must have four channels',
    4: 'result must have six channels', 6: 'result must have five channels.', 7: 'result must have  channels',
    8: 'result must have  channels', 9: 'result must have  channels'};
  // MODULE: silences. One field per input file: the number of silent entries to put after it.
  CDP.modules.interlxSilence = ctx => {
    let rows, previous = [], counts = [];
    function update() {
      if (previous.length === ctx.bank.length && previous.every((f, i) => f === ctx.bank[i])) return;
      previous = ctx.bank.slice();
      rows.replaceChildren(...ctx.bank.map((file, i) => {
        const field = el('input', {id: 'silentAfter' + i, type: 'number', min: 0, max: maxInputs - 1, step: 1,
          value: counts[i] ?? 0, oninput: e => { counts[i] = e.target.valueAsNumber; ctx.markChanged(); ctx.update(); }});
        return el('label', {}, 'Silent entries after source ' + (i + 1) + ' · ' + file.name + ' (0 as filename, 0–15 silent entries, total inputs 2–16) ', field);
      }));
    }
    return {
      mount(holder) { rows = el('div', {class: 'controls'}); holder.append(rows); },
      update,
      bankDrop: index => { counts.splice(index, 1); },
      bankMove: (from, to) => { [counts[from], counts[to]] = [counts[to], counts[from]]; },
      silence: i => counts[i] ?? 0,
      save: () => ({silence: ctx.bank.map((_, i) => counts[i] ?? 0)}),
      restore(p) {
        counts = Array.isArray(p.silence) ? p.silence.slice(0, ctx.bank.length) : [];
        previous = []; update();
      }
    };
  };
  const positions = ctx => ctx.bank.map((_, i) => ctx.module('interlxSilence').silence(i));
  const validCount = n => Number.isInteger(n) && n >= 0 && n < maxInputs;
  CDP.process({
    key: 'interlx', program: 'interlx', title: 'INTERLX', manual: 'interlx', engine: ['interlx'], standaloneEngine: 'interlx',
    paths: {cdp: 'Time domain › M-C TOOLKIT › INTERLX', command: 'interlx'},
    intro: 'Interleave matching mono or stereo WAVs in source order. Each silent entry adds the same number of channels as one input file.',
    input: 'bank',
    params: [{id: 'format', type: 'choice', desc: 'Output format', flag: '-t', native: 'N', init: 0, options: formats,
      rangeText: '0–9, 2 = 1/2/4 channels, 3 = 4, 4 = 6, 6 = 5, 7/8 = 8, 9 = 7, 5 warns outside 2/3/4/5/6/7/8/9/11/16'}],
    argv: ['format', '@out'], outputPath: () => output,
    modules: [{use: 'interlxSilence'}, {use: 'multichannelMonitor'}],
    transformCommand: (cmd, ctx) => {
      const silence = positions(ctx);
      const inputs = cmd.argv.slice(0, -2).flatMap((file, i) => [file, ...Array(validCount(silence[i]) ? silence[i] : 0).fill('0')]);
      return {argv: ['-t' + ctx.state.format, output, ...inputs], tables: {}};
    },
    sourceCheck: (_s, ctx) => [1, 2].includes(ctx.source.channels) ? '' : 'CDP: “only mono and stereo files can be used”.',
    check: (s, ctx) => {
      const counts = positions(ctx);
      if (counts.some(n => !validCount(n))) return 'Silent entries must be whole numbers from 0 to 15.';
      const inputs = ctx.bank.length + counts.reduce((total, n) => total + n, 0);
      if (inputs < 2) return 'CDP: “interlx error: at least two infiles required!” Add another source or a silent entry.';
      if (inputs > maxInputs) return 'CDP: “The maximum accepted is 16 inputs.”';
      const total = ctx.source.channels * inputs;
      if (limits[s.format] && !limits[s.format].includes(total)) {
        return 'CDP: “' + errors[s.format] + '”. Format ' + s.format + ' accepts ' + limits[s.format].join(', ') + ' output channels.';
      }
      return '';
    },
    notes: [{id: 'INTERLX-001', text: 'The usage omits two channels from the B-format list. The executable accepts two and warns on unrecognised B-format counts.'}]
  });
})();
