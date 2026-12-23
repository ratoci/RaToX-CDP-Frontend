// CERACU · definition for cdp-lib
// CDP: ceracu ceracu insndfile outsndfile cyclcnts mincycdur chans outdur echo echshift [-o] [-l]
// cyclcnts: the list of counts, edited in the counts list (entry order kept in the preset; CDP sorts them).
(function () {
  const {$, el} = CDP.util;
  const validCounts = rows => Array.isArray(rows) && rows.length >= 2 && rows.every(n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647) && new Set(rows).size === rows.length;
  // MODULE: Cycle counts. The ordered list of cycle counts CERACU reads, with add, set, move, remove, load and save.
  CDP.modules.cycleCounts = function (ctx) {
    let counts = [3, 4], selected = 0;
    // Redraws the list, the value field and the enabled state of the buttons.
    function listView() {
      const list = $('countList'); list.replaceChildren(...counts.map((n, i) => new Option((i + 1) + '.   ' + n, i)));
      list.selectedIndex = selected; $('countValue').value = counts[selected] ?? '';
      $('countUp').disabled = selected < 1; $('countDown').disabled = selected < 0 || selected === counts.length - 1;
      $('countRemove').disabled = $('countSet').disabled = selected < 0;
    }
    function mount(holder) {
      holder.append(el('div', {class: 'controls', html: '<label>Cycle counts (cyclcnts) <select id="countList" size="4"></select></label><label>Count <input id="countValue" type="number" min="1" step="1"></label><button id="countAdd">Add after</button><button id="countSet">Set</button><button id="countUp">Up</button><button id="countDown">Down</button><button id="countRemove">Remove</button><label class="button">Load counts<input id="countsIn" type="file" accept=".txt,text/plain"></label><button id="countsOut">Save counts</button>'}),
        el('span', {class: 'subtle', role: 'status', id: 'countMsg'}));
      const mutate = () => { listView(); ctx.markChanged(); ctx.update(); };
      $('countList').onchange = e => { selected = e.target.selectedIndex; listView(); };
      // Add and Set. A count must be a positive 32-bit integer that is not yet in the list.
      for (const action of ['Add', 'Set']) $('count' + action).onclick = () => {
        const v = $('countValue').valueAsNumber;
        if (!Number.isSafeInteger(v) || v < 1 || v > 2147483647 || counts.some((n, i) => n === v && (action === 'Add' || i !== selected))) { $('countMsg').textContent = 'Choose a distinct positive integer.'; return; }
        if (action === 'Add') counts.splice(++selected, 0, v); else counts[selected] = v;
        $('countMsg').textContent = ''; mutate();
      };
      for (const [id, delta] of [['countUp', -1], ['countDown', 1]]) $(id).onclick = () => { const to = selected + delta; [counts[to], counts[selected]] = [counts[selected], counts[to]]; selected = to; mutate(); };
      $('countRemove').onclick = () => { counts.splice(selected, 1); selected = Math.min(selected, counts.length - 1); mutate(); };
      $('countsOut').onclick = () => { const a = el('a', {href: URL.createObjectURL(new Blob([counts.join('\n') + '\n'], {type: 'text/plain'})), download: 'counts.txt'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
      // Loads a counts file. Lines starting with ';' are comments. The current list is kept if the file is not valid.
      $('countsIn').onchange = async e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try {
          const entries = (await f.text()).split(/\r?\n/).filter(l => !l.trimStart().startsWith(';')).join(' ').trim().split(/\s+/).map(Number);
          if (!validCounts(entries)) throw Error('Use two or more distinct positive integer counts.');
          counts = entries; selected = 0; $('countMsg').textContent = f.name; mutate();
        } catch (err) { $('countMsg').textContent = err.message; }
      };
      listView();
    }
    function argument(tables) { tables['/counts.txt'] = counts.join('\n') + '\n'; return '/counts.txt'; }
    function save() { return {counts: [...counts]}; }
    function restore(p) { if (!validCounts(p.counts)) throw Error('Incompatible or incomplete CERACU preset.'); counts = p.counts.slice(); selected = 0; listView(); }
    return {mount, argument, save, restore, get counts() { return counts; }};
  };
  window.CERACU_COUNTS = validCounts;
})();
CDP.process({
  key: 'ceracu', program: 'ceracu', argv0: 'ceracu', title: 'CERACU', processId: 'cdp.ceracu.ceracu',
  paths: {cdp: 'Time domain › EXTEND › CERACU', soundshaper: 'Soundfile › REVERB/DELAY › POLYRHYTHMS', command: 'ceracu ceracu'},
  manual: 'ceracu', engine: ['ceracu'], output: '-f', mono: true,
  intro: 'Enter the number of attacks in each stream over one shared cycle. CDP sorts the counts before assigning streams to speakers. The preset retains your entry order.',
  params: [
    {id: 'fast', native: 'mincycdur', type: 'number', desc: 'Fastest repeat interval', unit: 's', range: [0, d => 32 * d], rangeText: '0 s to 32 × source', note: '0 = source length', init: .25},
    {id: 'channels', native: 'chans', type: 'integer', desc: 'Output channels', range: [1, 16], init: 2, common: 'channels'},
    {id: 'target', native: 'outdur', type: 'number', desc: 'Output duration', unit: 's', range: [0, 3600], note: '0 = one cycle', init: 0, common: 'duration'},
    {id: 'echo', native: 'echo', type: 'number', desc: 'Echo delay', unit: 's', range: [0, d => 16 * d], rangeText: '0 s to 16 × source', note: '0 = off', init: 0},
    // This build reverses the sign of negative offsets: the editor writes the equivalent positive rotation.
    {id: 'shift', native: 'echshift', type: 'integer', desc: 'Echo offset', unit: 'channels', range: [-16, 16], init: 0, value: s => ((s.shift % s.channels) + s.channels) % s.channels},
    {id: 'override', flag: '-o', type: 'switch', desc: 'Allow cycles longer than one hour'},
    {id: 'linear', flag: '-l', type: 'switch', desc: 'Linear speaker array'}
  ],
  modules: [{use: 'cycleCounts'}],
  argv: ['@module:cycleCounts', 'fast', 'channels', 'target', 'echo', 'shift', 'override', 'linear'],
  check: (s, c) => {
    const counts = c.module('cycleCounts').counts;
    if (!window.CERACU_COUNTS(counts)) return 'Enter at least two different positive whole-number counts.';
    const frames = Math.round(s.fast * c.source.rate) || Math.round(c.source.d * c.source.rate);
    if (Math.max(...counts) * frames > 2147483647) return 'This cycle exceeds CDP’s 32-bit frame range.';
    return '';
  },
  readout: (s, c) => { const counts = c.module('cycleCounts').counts; return 'Nominal resynchronisation · ' + CDP.util.seconds((s.fast || c.source.d) * Math.max(...counts)) + ' · ' + counts.length + ' streams · ' + s.channels + ' output channels'; }
});
