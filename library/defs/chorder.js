(() => {
  const {el} = CDP.util;
  // MODULE: channel order. The letter string that names the source channel for each output channel.
  CDP.modules.chorderOrder = ctx => {
    let input;
    return {
      mount(holder) {
        input = el('input', {id: 'orderstring', type: 'text', placeholder: 'Source channel order', spellcheck: 'false',
          oninput: () => { ctx.markChanged(); ctx.update(); }});
        holder.append(el('div', {class: 'controls'}, el('label', {}, 'Channel order (orderstring, 1–26 characters, a–z up to source channel count, 0 = silence, repetitions allowed) ', input)));
      },
      argument: () => input.value || input.placeholder,
      update: () => { if (ctx.source) input.placeholder = 'abcdefghijklmnopqrstuvwxyz'.slice(0, ctx.source.channels); },
      save: () => ({orderstring: input.value}),
      restore: p => { input.value = typeof p.orderstring === 'string' ? p.orderstring : ''; }
    };
  };
  CDP.process({
    key: 'chorder', program: 'chorder', title: 'CHORDER', manual: 'chorder', engine: ['chorder'], standaloneEngine: 'chorder',
    paths: {cdp: 'Time domain › M-C TOOLKIT › CHORDER', command: 'chorder'},
    intro: 'Reorder, duplicate or omit channels, and insert silent channels. CDP writes a WAV with unassigned speaker positions.',
    params: [], argv: ['@out', '@module:chorderOrder'], outputPath: () => '/out.wav',
    modules: [{use: 'chorderOrder'}, {use: 'multichannelMonitor'}],
    check: (_s, ctx) => {
      const order = ctx.module('chorderOrder').argument();
      if (order.length > 26) return 'CDP: “error: order string too long.” (maximum 26 characters).';
      if (!/^[a-z0]+$/.test(order)) return 'CDP: “illegal character in order string”. Use lowercase letters a–z or 0.';
      if ([...order].some(c => c !== '0' && c.charCodeAt(0) - 96 > ctx.source.channels)) {
        return 'CDP: “order string defines non-existent channels.”';
      }
      return '';
    },
    notes: [{id: 'CHORDER-001', text: 'The classic WAV command always writes generic WAVE_EX, even for mono and stereo results. Existing speaker positions are discarded, as described in the usage.'}]
  });
})();
