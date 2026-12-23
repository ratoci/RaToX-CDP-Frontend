// HOUSEKEEP definitions use the normal CDP shell, fields, waveform and output selectors.
window.HOUSEKEEP = (() => {
  const modes = (...labels) => labels.map(label => ({label}));
  const field = (id, native, desc, range, init, extra = {}) => ({id, native, type: 'number', desc, range, init, ...extra});
  const integer = (id, native, desc, range, init, extra) => ({...field(id, native, desc, range, init, extra), type: 'integer'});
  const toggle = (id, flag, desc, extra) => ({id, flag, type: 'switch', desc, ...extra});
  const text = (key, file, label, extra) => ({use: 'textFile', key, file, label, ...extra});
  const wavSet = (label, modes) => [{use: modes ? 'housekeepNumberedWavs' : 'numberedWavs', key: 'numberedWavs', label, modes},
    {use: 'housekeepOutputList', format: 'audio/wav', modes}];
  const textSet = label => [{use: 'textResult', label, set: true}, {use: 'housekeepOutputList', format: 'text/plain'}];
  const choice = (id, native, desc, values, init, rangeText, extra) => ({
    id, native, type: 'choice', desc, options: values.map(String), optionValues: values, init, rangeText, ...extra
  });
  const wavPattern = '^out\\.wav$';
  // Registers one HOUSEKEEP page with the shared path line and engine.
  function define(key, settings) {
    const {program = 'housekeep', process = key, ...def} = settings;
    CDP.process({
      key, program, argv0: process, title: process.toUpperCase(), processId: 'cdp.' + program + '.' + process,
      manual: key, engine: [program], dataPanel: true, params: [], argv: [],
      paths: {cdp: 'Time domain › HOUSEKEEP › ' + process.toUpperCase(), command: program + ' ' + process},
      ...def
    });
  }

  const {el, download} = CDP.util;
  // MODULE: ordered input list. Shows the loaded files in the order CDP receives them.
  CDP.modules.housekeepBankList = (ctx, opts) => {
    let list;
    return {
      mountSource(holder) {
        list = el('ol', {'aria-label': 'Ordered input files'});
        if (opts.help) holder.append(el('p', {class: 'subtle', text: opts.help}));
        holder.append(list);
      },
      update() {
        list.replaceChildren(...ctx.bank.map((file, i) => {
          const details = [file.name, '/in' + i + '.wav', file.channels + ' ch', file.rate + ' Hz', CDP.util.seconds(file.d)];
          const role = opts.role?.(i, ctx);
          if (role) details.push(role);
          return el('li', {text: details.join(' · ')});
        }));
      }
    };
  };
  // Add mode gating around the existing numbered-WAV player.
  CDP.modules.housekeepNumberedWavs = (ctx, opts) => {
    const player = CDP.modules.numberedWavs(ctx, opts);
    let panel;
    const active = () => opts.modes.includes(ctx.mode);
    return {...player,
      mountResult(holder) { panel = el('div', {hidden: !active()}); holder.append(panel); player.mountResult(panel); },
      rendered(data) { if (active()) return player.rendered(data); },
      update() { panel.hidden = !active(); }
    };
  };
  // MODULE: output list. One download button for each file CDP wrote.
  CDP.modules.housekeepOutputList = (ctx, opts) => {
    let list, holder;
    return {
      mountResult(target) {
        list = el('ul', {'aria-label': 'Output files'});
        holder = el('div', {hidden: true}, list);
        target.append(holder);
      },
      // Fills the list, in numeric order. Hidden when there is one file.
      rendered({outs}) {
        if (opts.modes && !opts.modes.includes(ctx.mode)) { holder.hidden = true; return; }
        holder.hidden = outs.length < 2 && !opts.always;
        const files = outs.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
        list.replaceChildren(...files.map(({name, bytes}) => el('li', {}, el('button', {
          text: 'Download ' + name, onclick: () => download(name, bytes, opts.format)
        }))));
      },
      update() { if (opts.modes && !opts.modes.includes(ctx.mode)) holder.hidden = true; }
    };
  };
  return {define, modes, field, integer, toggle, text, choice, wavSet, textSet, wavPattern};
})();

// MODULE: split source. In the chosen modes the source is given to CDP as slice-x.wav instead of in.wav.
CDP.modules.housekeepSplitSource = (ctx, opts) => ({
  inputFiles() {
    if (!ctx.source) return {};
    const split = !opts.modes || opts.modes.includes(ctx.mode);
    return {[split ? '/slice-x.wav' : '/in.wav']: ctx.source.bytes};
  }
});
