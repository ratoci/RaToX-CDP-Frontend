(() => {
  const {el, $, download} = CDP.util;
  const manifest = '/filelist.txt', output = 'out.wav', cue = '/out.wav.cue', report = 2;
  const files = ctx => ctx.bank.map((_, i) => '/in' + i + '.wav');
  // MODULE: file list. Writes the names of the sounds to the text file NJOIN reads.
  CDP.modules.njoinFiles = ctx => ({
    argument(tables) {
      tables[manifest] = files(ctx).join('\n') + '\n';
      return manifest;
    }
  });
  // MODULE: report. In the report mode the result is the text CDP prints.
  CDP.modules.njoinReport = (ctx, opts) => {
    const result = CDP.modules.textResult(ctx, opts);
    const rendered = result.rendered;
    result.rendered = data => {
      if (ctx.mode === report) return rendered({...data, out: new TextEncoder().encode(data.stderr + '\n')});
    };
    return result;
  };
  // MODULE: cue sheet. Shows and saves the cue file that NJOIN writes next to the sound.
  CDP.modules.njoinCue = ctx => {
    let panel, preview, text;
    return {
      mountResult(holder) {
        preview = el('pre', {class: 'textresult', 'aria-label': 'CDP cue sheet'});
        const save = el('button', {text: 'Save out.cue', onclick: () => download('out.cue', text, 'text/plain')});
        panel = el('div', {hidden: true}, el('h3', {text: 'CDP cue sheet'}), preview, save);
        holder.append(panel);
      },
      update() { panel.hidden = ctx.mode === report || !text; },
      // Shows the cue sheet if CDP wrote one.
      rendered({outs}) {
        if (ctx.mode === report) return;
        const sheet = outs.find(file => '/' + file.name === cue);
        text = sheet ? new TextDecoder().decode(sheet.bytes) : '';
        preview.textContent = text;
        panel.hidden = !text;
        if (text) $('download').dataset.filename = output;
      }
    };
  };
  CDP.process({
    key: 'njoin', program: 'njoin', title: 'NJOIN', manual: 'njoin', engine: ['njoin'], standaloneEngine: 'njoin',
    paths: {cdp: 'Time domain › M-C TOOLKIT › NJOIN', command: 'njoin'},
    intro: 'Concatenate an ordered WAV bank or scan its properties. The cue sheet uses the name out.wav for the audio download.',
    input: 'bank', dataPanel: true, modeLabel: 'Result mode (outfile, include = join, omit = scan only)',
    modes: [{label: 'Join WAVs'}, {label: 'Scan and report'}], textResult: mode => mode === report,
    params: [
      {id: 'spacing', type: 'choice', desc: 'Silence placement', native: '-s / -S',
        rangeText: 'off = no gaps, -s = before first and between, -S = between only', options: ['No gaps', 'Before first and between', 'Between only'], init: 0},
      {id: 'gap', native: 'SECS', label: 'Silence duration (-sSECS / -SSECS, 0 s to available output length)', type: 'number',
        range: [0, (_d, rate) => Math.floor(0x7fffffff / rate)], init: 0.1, activeWhen: s => s.spacing !== 0},
      {id: 'cue', type: 'switch', flag: '-c', native: 'CUEFILE', desc: 'Write cue sheet', states: ['WAV only', 'WAV and cue file'], modes: [1]},
      {id: 'strict', type: 'switch', flag: '-x', desc: 'Require CD-compatible sources', states: ['any matched WAVs', 'stereo, 44.1 kHz, at least 4 s each']}
    ],
    argv: ['spacing', 'gap', 'cue', 'strict', '@module:njoinFiles', '@out'], outputPath: () => '',
    outPattern: '^out\\.wav(?:\\.cue)?$',
    modules: [{use: 'njoinFiles'}, {use: 'printedResult', modes: [report], name: 'njoin-report.txt'},
      {use: 'njoinReport', key: 'textResult', modes: [report], name: 'njoin-report.txt', label: 'CDP file-list report'},
      {use: 'multichannelMonitor'}, {use: 'njoinCue'}],
    transformCommand: (cmd, ctx) => {
      const {spacing, gap, cue: writeCue, strict} = ctx.state;
      return {...cmd, argv: [...(spacing ? [(spacing === 1 ? '-s' : '-S') + gap] : []),
        ...(writeCue && ctx.mode !== report ? ['-c' + cue] : []), ...(strict ? ['-x'] : []),
        manifest, ...(ctx.mode === report ? [] : [output])]};
    },
    check: (s, ctx) => {
      const paths = ctx.command().tables[manifest].split('\n').map(line => line.replace(/^ +/, '')).filter(Boolean);
      if (paths.length < 2) return 'CDP: “njoin: only one file listed - nothing to do!” Load at least two sources or list a staged source twice.';
      if (paths.length > 512) return 'NJOIN can read up to 512 filelist.txt entries.';
      const staged = new Map(files(ctx).map((path, i) => [path, ctx.bank[i]]));
      if (paths.some(path => !staged.has(path))) return 'Use the staged WAV paths shown in filelist.txt, one per line.';
      const sources = paths.map(path => staged.get(path));
      const bad = sources.findIndex(file => s.strict && (file.rate !== 44100 || file.d < 4 || file.channels !== 2));
      if (bad >= 0) return 'CDP: “Strict: file ' + paths[bad] + ' is not CD-compatible.”';
      const first = MCToolkitWave.header(sources[0].bytes);
      let {format, precision} = first;
      for (let i = 1; i < sources.length; i++) {
        const next = MCToolkitWave.header(sources[i].bytes);
        if (format !== next.format && format !== 'generic' && next.format !== 'generic') {
          return 'CDP: “njoin: channel format mismatch in file ' + paths[i] + '”.';
        }
        if (next.precision > precision) {
          ({format, precision} = next);
        } else if ((format === 'standard' && next.format === 'generic') || (format === 'generic' && next.format !== 'standard')) {
          format = next.format;
        }
      }
      return '';
    },
    notes: [
      {id: 'NJOIN-001', text: 'The scan report goes to stderr even when CDP exits successfully. The page shows that stream as the report.'},
      {id: 'NJOIN-002', text: 'The strict check requires stereo in addition to the documented sample-rate and duration rules.'},
      {id: 'NJOIN-003', text: 'The native cue timecode can be malformed at track positions at or after 60 seconds. The cue download contains CDP’s original text.'}
    ]
  });
})();
