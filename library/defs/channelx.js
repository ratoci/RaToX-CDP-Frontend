(() => {
  const {el} = CDP.util;
  const sourcePath = '/in.wav';
  const channels = ctx => Array.from({length: Math.min(ctx.source?.channels || 0, 16)}, (_, i) => i + 1);
  const selected = (state, ctx) => channels(ctx).filter(n => state['channel' + n]);
  // MODULE: output base name. CHANNELX names its files from this text.
  CDP.modules.channelxBasename = (ctx) => {
    let input;
    return {
      mount(holder) {
        input = el('input', {id: 'channelxBasename', type: 'text', placeholder: 'in', maxlength: 99,
          oninput: () => { ctx.markChanged(); ctx.update(); }});
        holder.append(el('div', {class: 'controls'}, el('label', {}, 'Output basename (-oBASENAME, optional WAV basename, 1–95 UTF-8 bytes before .wav) ', input)));
      },
      get stem() { return input.value.trim().replace(/\.wav$/i, ''); },
      problem() {
        if (!input.value.trim()) return '';
        return this.stem && !/[\x00-\x1f\x7f/\\]/.test(this.stem) && new TextEncoder().encode(this.stem).length <= 95
          ? '' : 'Enter a WAV basename with 1 to 95 UTF-8 bytes before .wav and no path separators.';
      },
      save: () => ({basename: input.value}),
      restore: p => { input.value = typeof p.basename === 'string' ? p.basename : ''; }
    };
  };
  CDP.process({
    key: 'channelx', program: 'channelx', title: 'CHANNELX', manual: 'channelx', engine: ['channelx'], standaloneEngine: 'channelx',
    paths: {cdp: 'Time domain › M-C TOOLKIT › CHANNELX', command: 'channelx'},
    intro: 'Extract the selected channels to individual mono WAVs. The result list offers each file and a ZIP of the set.',
    params: Array.from({length: 16}, (_, i) => ({
      id: 'channel' + (i + 1), type: 'switch', init: true, activeWhen: (_s, ctx) => (ctx.source?.channels || 0) > i,
      label: 'Channel ' + (i + 1) + ' (chan_no, 1 to source channel count, maximum 16, off = skip, on = extract)'
    })), argv: ['@out', ...Array.from({length: 16}, (_, i) => 'channel' + (i + 1))], outputPath: () => '',
    modules: [{use: 'channelxBasename'}, {use: 'numberedWavs', label: 'Extracted channel'}],
    outPattern: '^.+_c(?:[1-9]|1[0-6])\\.wav$',
    transformCommand: (_cmd, ctx) => {
      const stem = ctx.module('channelxBasename').stem;
      return {argv: [...(stem ? ['-o' + stem + '.wav'] : []), sourcePath, ...selected(ctx.state, ctx).map(String)], tables: {}};
    },
    sourceCheck: (_s, ctx) => ctx.source.channels > 16 ? 'CDP: “Channelx: infile has too many channels!” (maximum 16).' : '',
    check: (s, ctx) => selected(s, ctx).length ? '' : 'CDP: “channelx: must extract at least one channel”.',
    notes: [{id: 'CHANNELX-001', text: 'The usage advertises extracting all channels without a selection. The engine requires at least one explicit chan_no, so the page initially selects every channel.'}]
  });
})();
