(() => {
  const {el, $} = CDP.util;
  const inspect = 1, preview = 2, edit = 3, masks = 4;
  const reportName = 'wave-format.txt';
  // MODULE: speaker mask. The channel mask to write in the edit mode, and a file picker that accepts .amb.
  CDP.modules.chxformatMask = ctx => {
    let input, row;
    return {
      mount(holder) {
        $('file').accept = '.wav,.wave,.amb,audio/wav';
        input = el('input', {type: 'text', id: 'speakerMask', spellcheck: 'false', placeholder: 'Keep current mask',
          oninput: () => { ctx.markChanged(); ctx.update(); }});
        row = el('div', {class: 'controls'}, el('label', {}, 'Speaker mask (-sMASK, 0–262143 decimal or 0x0–0x3ffff hex, 0 = unset, at most one position per source channel) ', input));
        holder.append(row);
      },
      update: () => { row.hidden = ![preview, edit].includes(ctx.mode) || ctx.state.guid === 2; },
      inputFiles: () => ctx.mode === masks || !ctx.source ? {} : {[ctx.mode === edit ? '/out.wav' : '/in.wav']: ctx.source.bytes},
      get value() { return input.value.trim(); },
      save: () => ({mask: input.value}),
      restore: p => { input.value = typeof p.mask === 'string' ? p.mask : ''; }
    };
  };
  // MODULE: result name. Saves the edited file as .amb or .wav, according to the header CDP wrote.
  CDP.modules.chxformatResultName = ctx => ({
    rendered({out}) {
      if (ctx.mode !== edit) return;
      const {ambisonic} = MCToolkitWave.header(out);
      const sourceName = ctx.source.name.replace(/\.(wav|wave|amb)$/i, '');
      $('download').dataset.filename = sourceName + '-chxformat.' + (ambisonic ? 'amb' : 'wav');
      $('download').textContent = ambisonic ? 'Download AMB' : 'Download WAV';
    }
  });
  const reports = [inspect, preview, masks];
  CDP.process({
    key: 'chxformat', program: 'chxformat', title: 'CHXFORMAT', manual: 'chxformat', engine: ['chxformat'], standaloneEngine: 'chxformat',
    paths: {cdp: 'Time domain › M-C TOOLKIT › CHXFORMAT', command: 'chxformat'},
    intro: 'Inspect a WAVE_EX header, preview changes, or download a modified copy. The source file on disk is never changed.',
    modeLabel: 'Operation (filename alone = report, -t = test, -g/-s = modify, -m = mask table)',
    modes: [{label: 'Inspect header'}, {label: 'Preview changes'}, {label: 'Modify copy'}, {label: 'List speaker masks'}],
    params: [{id: 'guid', type: 'choice', desc: 'Subformat', flag: '-g', native: 'GUID',
      rangeText: 'omitted = keep current, 1 = PCM/float WAVE_EX, 2 = Ambisonic B-format',
      options: ['Keep current', '1 · PCM/float WAVE_EX', '2 · Ambisonic B-format'], init: 0, modes: [preview, edit]}],
    argv: ['@out', 'guid'], outputPath: () => '',
    sourceless: mode => mode === masks,
    importPreset: p => p?.mode === masks && p.reference === null ? {...p, reference: {seconds: 1, rate: 48000, name: ''}} : p,
    textResult: mode => mode !== edit, outPattern: '^out\\.wav$',
    modules: [{use: 'chxformatMask'}, {use: 'printedResult', modes: reports, name: reportName},
      {use: 'textResult', modes: reports, name: reportName, label: 'CDP header report'},
      {use: 'multichannelMonitor'}, {use: 'chxformatResultName'}],
    transformCommand: (_cmd, ctx) => {
      if (ctx.mode === masks) return {argv: ['-m'], tables: {}};
      const changes = ctx.mode !== inspect;
      const mask = changes && ctx.state.guid !== 2 && ctx.module('chxformatMask').value;
      return {argv: [...(ctx.mode === preview ? ['-t'] : []),
        ...(changes && ctx.state.guid ? ['-g' + ctx.state.guid] : []), ...(mask ? ['-s' + mask] : []),
        ctx.mode === edit ? '/out.wav' : '/in.wav'], tables: {}};
    },
    sourceCheck: (_s, ctx) => {
      if (ctx.mode === masks) return '';
      const source = MCToolkitWave.header(ctx.source.bytes);
      if (!source.extended) return 'CDP: “not a recognized WAVEX file.” Load a WAVE_FORMAT_EXTENSIBLE WAV.';
      return source.knownGuid ? '' : 'CHXFORMAT requires a PCM, float or Ambisonic WAVE_EX subformat.';
    },
    check: (s, ctx) => {
      if (ctx.mode === inspect || ctx.mode === masks) return '';
      const mask = s.guid === 2 ? '' : ctx.module('chxformatMask').value;
      if (!mask) return ctx.mode === edit && !s.guid ? 'Choose a subformat or speaker mask to modify the staged copy.' : '';
      if (!/^(?:[0-9]+|0x[0-9a-f]+)$/i.test(mask) || mask.startsWith('0X')) return 'CDP: “Bad format for mask argument.” Use decimal or a lowercase 0x prefix.';
      if (Number(mask) >= 0x40000) return 'CDP: “Mask value out of range!” Use 0–262143.';
      if (s.guid !== 1 && MCToolkitWave.header(ctx.source.bytes).ambisonic) return 'CDP: “-s flag only supported for PCM files (AMB speaker mask must be zero).”';
      if (Number(mask).toString(2).replaceAll('0', '').length > ctx.source.channels) return 'CDP: the number of requested positions exceeds the source channel count.';
      return '';
    },
    notes: [{id: 'CHXFORMAT-001', text: 'CDP changes the header in place and retains the sample data. The browser stages a copy. Selecting Ambisonic B-format lets CDP clear the speaker mask, and the download uses .amb.'}]
  });
})();
