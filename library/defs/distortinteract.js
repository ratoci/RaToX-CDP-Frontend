// DISTORT INTERACT · definition for cdp-lib
// CDP: distort interact 1-2 infile1 infile2 outfile
// Two mono sources (bank slots 1 and 2). Checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  const {$, el, parseWave} = CDP.util;
  // The role of each file, from the CDP usage text (“impose wavecycle-lengths of 1st file on wavecycles of 2nd”).
  const ROLES = {
    1: ['wavecycles interleaved with file 2', 'wavecycles interleaved with file 1'],
    2: ['gives the wavecycle lengths', 'gives the wavecycle shapes, fitted to the lengths of file 1']
  };
  // Module: one Open button per input file, its role in the current mode, and Swap (process-specific).
  // The files are the first two bank slots, so the bank list and the source view stay in step with this panel.
  CDP.modules.interactFiles = function (ctx) {
    let slots = [null, null], lastBank = '', panel;
    const sig = list => list.map(f => f.name + ':' + f.bytes.length).join('|');   // the bank array is changed in place
    function publish() {
      const list = slots[0] ? slots.filter(Boolean) : [];   // file 2 alone waits until file 1 is open
      ctx.setBank(list); lastBank = sig(list);
      const pick = $('bank'); if (pick) { pick.value = list.length ? '0' : ''; pick.dispatchEvent(new Event('change')); }
      ctx.markChanged(); ctx.update();
    }
    function adopt() {   // files loaded with the general Load WAV button or reordered in the bank list
      if (sig(ctx.bank) === lastBank) return;
      if (ctx.bank.length || !slots[1]) slots = [ctx.bank[0] || null, ctx.bank[1] || null];
      lastBank = sig(ctx.bank);
    }
    // Loads one of the two sounds. Both must be mono and have the same sample rate.
    async function open(i, file) {
      const msg = $('interactMsg'); msg.textContent = '';
      try {
        const bytes = new Uint8Array(await file.arrayBuffer()), wav = parseWave(bytes);
        if (wav.channels !== 1) throw Error(file.name + ' is not mono. DISTORT INTERACT works on mono files only.');
        const other = slots[1 - i];
        if (other && other.rate !== wav.rate) throw Error(file.name + ' is at ' + wav.rate + ' Hz; file ' + (2 - i) + ' is at ' + other.rate + ' Hz. Both files need the same sample rate.');
        adopt(); slots[i] = {name: file.name, bytes, rate: wav.rate, channels: wav.channels, d: wav.d}; publish();
      } catch (e) { msg.textContent = e.message; }
    }
    function mount(holder) {
      const row = i => '<div class="controls"><b>File ' + (i + 1) + ' (infile' + (i + 1) + ')</b> <span class="mono" id="interactName' + i + '"></span>' +
        '<label class="button">Open file ' + (i + 1) + '<input type="file" id="interactOpen' + i + '" accept=".wav,.wave,audio/wav" aria-label="Open file ' + (i + 1) + ' (infile' + (i + 1) + ')"></label>' +
        '<span class="subtle" id="interactRole' + i + '"></span></div>';
      panel = el('div', {class: 'data-text', id: 'interactPanel', html: row(0) + row(1) +
        '<div class="controls"><button id="interactSwap">Swap files 1 and 2</button><span class="msg" role="status" id="interactMsg"></span></div>'});
      holder.append(panel);
      for (const i of [0, 1]) $('interactOpen' + i).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) open(i, f); };
      $('interactSwap').onclick = () => { adopt(); slots.reverse(); publish(); };
    }
    function update() {
      adopt();
      for (const i of [0, 1]) {
        $('interactName' + i).textContent = slots[i] ? slots[i].name : 'not open';
        $('interactRole' + i).textContent = '· ' + ROLES[ctx.mode][i];
      }
      $('interactSwap').disabled = !slots[0] && !slots[1];
    }
    const problem = () => { adopt(); return !slots[0] ? 'Open file 1 (infile1).' : !slots[1] ? 'Open file 2 (infile2).' : ''; };
    return {mount, update, problem};
  };
  CDP.process({
    key: 'distortinteract', ...DISTORT_CMD('distort', 'interact'), title: 'DISTORT INTERACT', processId: 'cdp.distort.interact',
    paths: D.paths('INTERACT', 'distort interact'), manual: 'distortinteract', mono: true, input: 'bank',
    intro: 'Two mono sources. Mode 1 alternates wavecycles from the two files. Mode 2 gives the wavecycles of file 2 the lengths of the wavecycles of file 1.',
    modes: [{label: 'Interleave wavecycles of the two files'}, {label: 'Impose the wavecycle lengths of file 1 on file 2'}],
    params: [],
    modules: [{use: 'interactFiles'}],
    argv: [],
    check: (_s, c) => c.bank.length > 2 ? 'Only two files are used: remove the extra sources from the bank (file 1 and file 2 are the first two).' : '',
    notes: [
      {id: 'DISTORT-007', text: 'infile1 is file 1 and infile2 is file 2 (the first two bank slots). In mode 2 file 1 gives the wavecycle lengths and file 2 the wavecycle shapes. Both must be mono and share a sample rate.'}
    ]
  });
})();
