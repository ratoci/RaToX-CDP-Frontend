// TESSELATE · definition for cdp-lib
// CDP: tesselate tesselate infile1 infile2 [...] outfile datafile chans cycledur outdur type
//      datafile: line 1 = drifting cycles to reunion for each source, line 2 = entry time of each source in the cycle.
// Ported from the single-file Tesselate editor. The bank is the library's ordered source bank;
// each bank entry carries its own count and entry, so they follow the source when it moves.
(function () {
  const {$, el, clamp, line, surface} = CDP.util;
  const round = v => Number(v.toFixed(9)), seconds = v => round(v) + ' s';
  const inRange = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;
  const validRouting = (n, t) => Number.isInteger(n) && n >= 2 && n <= 16 && n % 2 === 0 && Number.isInteger(t) && t >= 0 && t < n;
  // MODULE: Tesselate phase. The delays of the sources, the channels and the routing pattern.
  CDP.modules.tesselatePhase = function (ctx) {
    let heldSpan = null;
    const bank = () => ctx.bank, active = () => bank()[ctx.slot];
    const cycle = () => Number($('cycle').value), duration = () => Number($('duration').value);
    const channelCount = () => Number($('channels').value), routingType = () => Number($('routing').value);
    // Fills the routing menu for the number of channels.
    function setRouting(type) {
      const count = channelCount(), labels = ['Odd / even', 'Adjacent channels', 'Alternate channels'];
      $('routing').replaceChildren(...Array.from({length: count}, (_, i) => new Option(i + ' · ' + (labels[i] || ('Channel offset +' + i)), String(i))));
      $('routing').value = String(Math.min(type, count - 1));
    }
    // New sources get a count of 4–8 and a distinct entry, as in the single-file editor.
    function defaults() { bank().forEach((s, i) => { if (s.count === undefined) { s.count = 4 + i % 5; s.entry = 0; while (bank().some(o => o !== s && o.entry === s.entry)) s.entry += cycle() / 128 || .001; } }); }
    function changed() { ctx.markChanged(); ctx.update(); draw(); }
    function mount(holder) {
      holder.append(el('div', {html:
        '<h3>Cycle phase editor</h3><div class="controls"><label>Output channels (chans) <select id="channels">' + [2, 4, 6, 8, 10, 12, 14, 16].map(n => '<option value="' + n + '"' + (n === 8 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        '<label>Routing type (type) <select id="routing"></select></label><button id="clearBank">Clear all</button>' +
        '<label>Cycle (cycledur, s) <input id="cycle" type="number" min=".00001" max="60" step="any" value="1"></label><label>Output (outdur, s) <input id="duration" type="number" min="1" max="7200" step="any" value="12"></label></div>' +
        '<div class="phaseBox"><h3>Entries within one cycle</h3><canvas class="phase paper-plot" id="entries" aria-label="Source entries in seconds"></canvas></div>' +
        '<div class="controls"><label>Selected entry (s) <input id="entry" type="number" min="0" step="any"></label><label>Drifting cycles to reunion <input id="count" type="number" min="2" max="1024"></label></div>' +
        '<div class="phaseBox"><h3>Successive cycles · selected source</h3><canvas class="phase paper-plot" id="drift" aria-label="Reference and drifting attacks"></canvas></div><p id="routeInfo"></p><p id="phaseRead"></p>' +
        '<p class="subtle">Drag an entry on its source row. Drag the square on the lower diagram to move the reunion by whole cycles. Both views also accept numeric edits.</p>'}));
      setRouting(0);
      const wire = (id, move) => { const c = $(id); c.onpointerdown = e => { if (!bank().length || e.button !== 0) return; c.setPointerCapture(e.pointerId); move(e, true); }; c.onpointermove = e => { if (c.hasPointerCapture(e.pointerId)) move(e, false); }; c.onlostpointercapture = () => { heldSpan = null; draw(); }; };
      wire('entries', (e, start) => {
        const b = $('entries').getBoundingClientRect();
        if (start) { const i = clamp(Math.round((e.clientY - b.top - 32) / 27), 0, bank().length - 1); if (i !== ctx.slot) { $('bank').value = i; $('bank').dispatchEvent(new Event('change')); } }
        active().entry = round(clamp((e.clientX - b.left - 12) / (b.width - 24), 0, .999999) * cycle()); changed();
      });
      wire('drift', (e, start) => {
        const s = active(), b = $('drift').getBoundingClientRect(); if (start) heldSpan = Math.max(10, Math.ceil((s.count + 1) * 1.4));
        s.count = clamp(Math.round((e.clientX - b.left - 70) / (b.width - 84) * heldSpan) - 1, 2, 1024); changed();
      });
      for (const id of ['entry', 'count', 'cycle', 'duration']) $(id).onchange = () => { if ((id === 'entry' || id === 'count') && active()) active()[id] = $(id).valueAsNumber; changed(); };
      $('channels').onchange = () => { setRouting(routingType()); changed(); };
      $('routing').onchange = changed;
      $('clearBank').onclick = () => { while (bank().length) $('drop').click(); };
      new ResizeObserver(() => draw()).observe($('entries'));
    }
    function draw() {
      const slot = active(), c = cycle(), rate = slot?.rate || 48000, B = bank();
      $('entry').disabled = $('count').disabled = !slot; $('entry').value = slot?.entry ?? ''; $('count').value = slot?.count ?? ''; $('clearBank').disabled = !B.length;
      $('entries').style.height = Math.max(76, B.length * 27 + 22) + 'px';
      const p = surface('entries'), q = surface('drift');
      const label = (p, t, x, y) => { p.ctx.fillStyle = '#223c34'; p.ctx.font = '12px sans-serif'; p.ctx.fillText(t, x, y); };
      if (p && c > 0) {
        label(p, '0 s', 3, 14); label(p, c + ' s', p.w - 52, 14);
        B.forEach((s, i) => { const y = 32 + i * 27, x = 12 + s.entry / c * (p.w - 24); line(p.ctx, 10, y, p.w - 10, y, '#afbab2'); line(p.ctx, x, y - 8, x, y + 8, s === slot ? '#bb491b' : '#416254', 4); label(p, (i + 1) + ' · ' + s.name, Math.min(x + 8, Math.max(3, p.w - 120)), y - 3); });
      }
      $('phaseRead').textContent = '';
      const type = routingType(), channels = channelCount(), idx = B.indexOf(slot), group = Array.from({length: channels}, (_, i) => i + 1);
      const baseCh = type === 0 ? group.filter(n => n % 2) : group.filter(n => n === idx + 1), driftCh = type === 0 ? group.filter(n => !(n % 2)) : [(idx + type) % channels + 1];
      $('routeInfo').textContent = slot ? 'Base channels: ' + (baseCh.join(', ') || 'none') + ' · Drift channels: ' + driftCh.join(', ') : '';
      if (q && slot && c > 0) {
        const base = Math.ceil(c * rate), slow = Math.round(base * (1 + 1 / slot.count)), span = heldSpan ?? Math.max(10, Math.ceil((slot.count + 1) * 1.4)), x = k => 70 + k / span * (q.w - 84);
        for (const [labelText, period, y] of [['Base', base, 35], ['Drift', slow, 68]]) {
          if (y === 35 && !baseCh.length) continue; label(q, labelText, 3, y + 4); line(q.ctx, 70, y, q.w - 14, y, '#afbab2');
          for (let i = 0; i * period <= span * base; i++) line(q.ctx, x(i * period / base), y - 8, x(i * period / base), y + 8, '#416254', 2);
        }
        const end = x(slot.count * slow / base); q.ctx.fillStyle = '#bb491b'; q.ctx.fillRect(end - 6, 62, 12, 12);
        label(q, 'Entry', 70, 14); label(q, '+' + span + ' cycles', q.w - 75, 90);
        $('phaseRead').textContent = slot.count + ' drifting cycles meet ' + (slot.count + 1) + ' base cycles at approximately ' + seconds(slot.entry + slot.count * slow / rate) + ' in the output.';
        if (!baseCh.length) $('phaseRead').textContent = 'This source has only a drifting channel in the selected routing.';
      }
    }
    function earlyProblem() {
      const B = bank();
      if (!B.length) return 'Add your mono WAV files.';
      if (!inRange(cycle(), .00001, 60) || !inRange(duration(), 1, 7200) || duration() < cycle()) return 'Use a positive cycle up to 60 seconds and an output of 1–7200 seconds covering the cycle.';
      if (B.some((s, i) => !Number.isInteger(s.count) || !inRange(s.count, 2, 1024) || !inRange(s.entry, 0, cycle()) || s.entry >= cycle() || B.slice(0, i).some(o => Math.abs(o.entry - s.entry) < .000002))) return 'Each entry must be distinct and inside the cycle. Use 2–1024 drifting cycles.';
      return '';
    }
    // CDP numbers the inputs from 1 in this editor's virtual paths.
    const inputFiles = () => Object.fromEntries(bank().map((s, i) => ['/in' + (i + 1) + '.wav', s.bytes]));
    function argument(tables) {
      tables['/phase.txt'] = bank().map(s => s.count).join(' ') + '\n' + bank().map(s => s.entry).join(' ') + '\n';
      return ['/phase.txt', $('channels').value, String(cycle()), String(duration()), $('routing').value];
    }
    function save() { return {channels: channelCount(), type: routingType(), cycle: cycle(), duration: duration(), slots: bank().map(({name, count, entry}) => ({name, count, entry}))}; }
    function restore(p) {
      if (!validRouting(p.channels ?? 2, p.type ?? 0) || !Array.isArray(p.slots) || !inRange(p.cycle, .00001, 60) || !inRange(p.duration, 1, 7200) ||
        p.slots.some(s => !s || typeof s.name !== 'string' || !Number.isFinite(s.entry) || !Number.isInteger(s.count) || !inRange(s.count, 2, 1024))) throw Error('Invalid TESSELATE preset.');
      if (bank().length && bank().length !== p.slots.length) throw Error('Load the ' + p.slots.length + ' sources of this preset first: ' + p.slots.map(s => s.name).join(', '));
      bank().forEach((s, i) => { s.count = p.slots[i].count; s.entry = p.slots[i].entry; });
      $('channels').value = String(p.channels ?? 2); setRouting(p.type ?? 0); $('cycle').value = p.cycle; $('duration').value = p.duration;
    }
    return {mount, render: () => { defaults(); draw(); }, slotChange: () => { defaults(); draw(); }, earlyProblem, inputFiles, argument, save, restore};
  };
  // Presets saved by the single-file editor: {process: 'tesselate', channels, type, cycle, duration, slots: [{id, name, hash, count, entry}]}.
  window.TESSELATE_IMPORT = function (p, ctx) {
    if (p?.process !== 'tesselate') return p;
    if (!Array.isArray(p.slots)) throw Error('Invalid TESSELATE preset.');
    return {version: 1, process: 'cdp.tesselate.tesselate', name: 'TESSELATE', mode: 1, reference: {seconds: ctx.d, rate: ctx.rate}, parameters: {},
      bank: p.slots.map(s => s.name), channels: p.channels, type: p.type, cycle: p.cycle, duration: p.duration, slots: p.slots.map(({name, count, entry}) => ({name, count, entry})), automation: null};
  };
})();
CDP.process({
  key: 'tesselate', program: 'tesselate', argv0: 'tesselate', title: 'TESSELATE', processId: 'cdp.tesselate.tesselate',
  paths: {cdp: 'Time domain › EXTEND › TESSELATE', soundshaper: 'Soundfile › REVERB/DELAY › TESSELATE', command: 'tesselate tesselate'},
  manual: 'tesselate', engine: ['tesselate'], output: '', input: 'bank', mono: true,
  intro: 'Each mono source repeats once per cycle on its base channels, and a drifting copy runs slightly slower until it meets the base again. Set each source’s entry in the cycle and the number of drifting cycles to the reunion.',
  params: [],
  modules: [{use: 'tesselatePhase'}],
  argv: ['@module:tesselatePhase'],
  importPreset: (p, ctx) => TESSELATE_IMPORT(p, ctx),
  css: '.phase{width:100%;height:96px;display:block;background:#e6ebe2;touch-action:none}.phaseBox{margin:12px 0}.phaseBox h3{margin:4px 0;font-size:1em}'
});
