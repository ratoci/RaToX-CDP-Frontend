(() => {
  const S = SPECTRAL;
  const {el, surface, line, clamp, cdpNumber} = CDP.util;

  function parseBands(raw, ctx) {
    const rows = raw.split(/\r?\n/).map((text, row) => ({text: text.trim(), row})).filter(line => line.text);
    if (!rows.length) return 'Enter at least one band.';
    const decimal = /^-?(?:\d+(?:\.\d*)?|\.\d+)$/;
    const bands = [];
    for (const [i, line] of rows.entries()) {
      const [low, high, flags, ...data] = line.text.split(/\s+/), name = 'Band ' + (i + 1);
      if (!decimal.test(low) || !decimal.test(high) || Number(low) < 0 || Number(low) > ctx.rate / 2 || Number(high) < 0)
        return name + ' needs lower and upper frequencies of 0 Hz or more. The lower value cannot exceed Nyquist.';
      const edges = [Number(low), Math.min(Number(high), ctx.rate / 2)].sort((a, b) => a - b);
      if (edges[1] - edges[0] <= .000002) return name + ' has zero width.';
      if (!/^[01]{4}$/.test(flags) || flags === '0000') return name + ' needs four action bits with at least one set.';
      const [gain, slope, shift, add] = Array.from(flags, Number);
      if (slope && !gain) return name + ' needs amp1 before amp2.';
      if (add && !shift) return name + ' must transpose partials before adding them.';
      const amps = data.slice(0, gain + slope), transpose = data.slice(gain + slope).join('');
      if (amps.length !== gain + slope || amps.some(value => !decimal.test(value)) ||
        (shift ? !decimal.test(transpose.replace(/^\+/, '')) || data.length > gain + slope + 2 : data.length !== gain + slope))
        return name + ' needs exactly the amplitudes and transposition selected by its action bits.';
      bands.push({lo: edges[0], hi: edges[1], action: [flags, ...data], row: line.row});
    }
    bands.sort((a, b) => a.lo - b.lo);
    return bands.some((b, i) => i && bands[i - 1].hi > b.lo) ? 'The frequency bands overlap.' : bands;
  }

  const plotWidth = 640, left = 44, right = 12, top = 14, bottom = 28;
  const frequencyPosition = (hz, nyquist) => Math.log1p(hz / 20) / Math.log1p(nyquist / 20);

  // The trace uses the amplitude and instantaneous frequency carried by each pair.
  // Limit overview work for long sources by taking up to 512 evenly spaced frames.
  function spectrum(source) {
    const {bytes, frames, bins, rate} = source, view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let start = 12;
    while (start + 8 < bytes.length && view.getUint32(start, false) !== 0x64617461) {
      const length = view.getUint32(start + 4, true);
      start += 8 + length + (length % 2);
    }
    start += 8;
    const peaks = new Float32Array(plotWidth), stride = Math.max(1, Math.ceil(frames / 512));
    for (let frame = 0; frame < frames; frame += stride) {
      for (let channel = 0; channel < bins; channel++) {
        const at = start + (frame * bins + channel) * 8;
        const amp = view.getFloat32(at, true), hz = view.getFloat32(at + 4, true);
        if (!Number.isFinite(amp) || hz < 0 || hz > rate / 2 || !Number.isFinite(hz)) continue;
        const index = Math.round(frequencyPosition(hz, rate / 2) * (plotWidth - 1));
        peaks[index] = Math.max(peaks[index], amp);
      }
    }
    return peaks;
  }

  // This BAND editor wraps the shared native text editor. Graph edits update only the selected row's edges.
  CDP.modules.hiliteBand = (ctx, opts) => {
    const file = CDP.modules.textFile(ctx, opts);
    let plot, help, low, high, add, selected = null, drag = null, peaks = null, lastSource;
    let bands = [];
    const nyquist = () => ctx.rate / 2;
    const xFor = (hz, width) => left + frequencyPosition(hz, nyquist()) * (width - left - right);
    const hzFor = (x, width) => 20 * Math.expm1(clamp((x - left) / (width - left - right), 0, 1) * Math.log1p(nyquist() / 20));
    const point = e => e.clientX - plot.getBoundingClientRect().left;
    const edgeNear = x => bands.flatMap(b => ['lo', 'hi'].map(edge => ({b, edge, distance: Math.abs(xFor(b[edge], plot.clientWidth) - x)})))
      .sort((a, b) => a.distance - b.distance).find(hit => hit.distance <= 9);
    const chosen = () => bands.find(b => b.row === selected);
    function draw() {
      if (!plot) return;
      if (ctx.source !== lastSource) {
        lastSource = ctx.source;
        peaks = lastSource ? spectrum(lastSource) : null;
      }
      const parsed = parseBands(file.text(), ctx);
      bands = Array.isArray(parsed) ? parsed : [];
      if (bands.length && !chosen()) selected = bands[0].row;
      const band = chosen();
      low.disabled = high.disabled = !band || !ctx.source;
      if (document.activeElement !== low) low.value = band?.lo ?? '';
      if (document.activeElement !== high) high.value = band?.hi ?? '';
      add.disabled = !ctx.source || (!bands.length && !!file.text().trim());
      help.textContent = !ctx.source ? 'Load an analysis file to place bands over its spectrum.'
        : !band ? 'Add a band or correct the native rows below.'
        : 'Band ' + (bands.indexOf(band) + 1) + ' · ' + band.lo + '–' + band.hi + ' Hz · Drag an edge to move it.';
      const box = surface(plot);
      if (!box) return;
      const {ctx: c, w, h} = box, end = h - bottom, x = hz => xFor(hz, w);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace, monospace'; c.fillStyle = '#c9d8cd';
      for (const db of [0, -24, -48, -72]) {
        const y = top + (-db / 72) * (end - top);
        line(c, left, y, w - right, y, '#405855');
        c.textAlign = 'right'; c.fillText(db + ' dB', left - 6, y + 4);
      }
      let lastTick = -Infinity;
      for (const hz of [0, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
        if (hz > nyquist() || x(hz) - lastTick < 31) continue;
        lastTick = x(hz);
        line(c, lastTick, top, lastTick, end, '#405855');
        c.textAlign = 'center'; c.fillText(hz >= 1000 ? hz / 1000 + 'k' : hz, lastTick, end + 16);
      }
      c.textAlign = 'right'; c.fillText('Hz', w - 4, h - 4);
      for (const b of bands) {
        const active = b.row === selected, l = x(b.lo), r = x(b.hi);
        c.fillStyle = active ? '#dba37c40' : '#688d9c40';
        c.fillRect(l, top, r - l, end - top);
      }
      if (peaks) {
        const maximum = Math.max(...peaks);
        if (maximum > 0) for (const [i, peak] of peaks.entries()) {
          if (peak <= 0) continue;
          const db = clamp(20 * Math.log10(peak / maximum), -72, 0);
          const xp = left + i / (peaks.length - 1) * (w - left - right);
          line(c, xp, end, xp, top - db / 72 * (end - top), '#afd7c6', 1.5);
        }
      }
      for (const b of bands) {
        const active = b.row === selected, ink = active ? '#ffc095' : '#89b6c8';
        for (const hz of [b.lo, b.hi]) {
          line(c, x(hz), top, x(hz), end, ink, active ? 2 : 1);
          if (active) { c.fillStyle = ink; c.fillRect(x(hz) - 3, top, 6, 9); }
        }
      }
    }
    function setEdge(edge, hz) {
      const b = chosen();
      if (!b || !Number.isFinite(hz)) return;
      const i = bands.indexOf(b), previous = bands[i - 1]?.hi ?? 0, next = bands[i + 1]?.lo ?? nyquist();
      const bounds = edge === 'lo' ? [previous, b.hi - .00001] : [b.lo + .00001, next];
      if (bounds[0] > bounds[1]) return;
      const value = clamp(hz, ...bounds), rows = file.text().split(/\r?\n/);
      rows[b.row] = [cdpNumber(edge === 'lo' ? value : b.lo), cdpNumber(edge === 'hi' ? value : b.hi), ...b.action].join(' ');
      if (value !== b[edge]) file.setText(rows.join('\n'));
      low.value = chosen()?.lo ?? ''; high.value = chosen()?.hi ?? '';
    }
    function addBand() {
      const gaps = bands.map((b, i) => [bands[i - 1]?.hi ?? 0, b.lo]);
      gaps.push([bands.at(-1)?.hi ?? 0, nyquist()]);
      const [a, b] = gaps.sort(([a, b], [c, d]) => d - c - (b - a))[0];
      if (b - a < .1) return;
      const text = file.text().replace(/\s+$/u, '');
      const lo = cdpNumber(Math.round((a + (b - a) * .2) * 100) / 100);
      const hi = cdpNumber(Math.round((a + (b - a) * .65) * 100) / 100);
      selected = text ? text.split(/\r?\n/).length : 0;
      file.setText((text ? text + '\n' : '') + lo + ' ' + hi + ' 1000 1\n');
    }
    return {
      ...file,
      mount(holder) {
        plot = el('canvas', {id: 'bandSpectrum', class: 'canvas lane', style: 'height: 245px',
          role: 'img', 'aria-label': 'Source spectrum in Hz with editable band edges'});
        help = el('p', {class: 'subtle', id: 'bandSelection'});
        low = el('input', {id: 'bandLow', type: 'number', step: 'any', onchange: () => setEdge('lo', low.valueAsNumber)});
        high = el('input', {id: 'bandHigh', type: 'number', step: 'any', onchange: () => setEdge('hi', high.valueAsNumber)});
        add = el('button', {text: 'Add band', onclick: addBand});
        holder.append(el('h3', {text: 'Band placement'}), plot,
          el('p', {class: 'subtle', text: 'Source peak levels across sampled analysis frames, relative to the strongest partial. Select a band to edit its edges.'}),
          help, el('div', {class: 'controls'},
            el('label', {for: low.id, text: 'Lower edge (lofrq, 0 Hz to Nyquist) '}, low),
            el('label', {for: high.id, text: 'Upper edge (hifrq, 0 Hz to Nyquist) '}, high), add));
        file.mount(holder);
        new ResizeObserver(draw).observe(plot);
        plot.onpointerdown = e => {
          if (e.button !== 0 || !ctx.source) return;
          const x = point(e), hit = edgeNear(x), hz = hzFor(x, plot.clientWidth);
          const band = hit?.b || bands.find(b => hz >= b.lo && hz <= b.hi);
          if (!band) return;
          selected = band.row; draw();
          if (hit) { drag = hit.edge; plot.setPointerCapture(e.pointerId); }
        };
        plot.onpointermove = e => {
          if (drag) setEdge(drag, Math.round(hzFor(point(e), plot.clientWidth) * 100) / 100);
          plot.style.cursor = ctx.source && (drag || edgeNear(point(e))) ? 'ew-resize' : 'default';
        };
        plot.onlostpointercapture = () => { drag = null; };
      },
      update() { file.update(); draw(); },
      // Used by the render scenario to place the pointer at the selected native edge.
      edgeX: hz => xFor(hz, plot.clientWidth)
    };
  };

  S.process('HILITE', 'hiliteband', 'hilite', 'band', {
    ...S.result('HiliteBand analysis'),
    intro: 'Place frequency bands over the source spectrum, then set the gain or shift of their partials.',
    params: [],
    argv: ['@module:datafile'],
    modules: [...S.result('Processed bands').modules,
      {...S.textFile('datafile', 'Band instructions (datafile, lofrq hifrq bitflag [amp1 amp2 [+]transpose])', '100 1000 1100 0.5 1.5\n',
        (raw, ctx) => { const result = parseBands(raw, ctx); return typeof result === 'string' ? result : ''; }), use: 'hiliteBand'}], dataPanel: 'editor',
    notes: [{id: 'HILITE-001', text: "BAND sorts frequency bands and rejects overlap. The parser swaps reversed edges and clips the high value to Nyquist before checking for overlap. Its zero-bit check counts flags across the file, so an all-zero row can slip past after a valid one. The editor requires an action on each row."}]
  });
})();
