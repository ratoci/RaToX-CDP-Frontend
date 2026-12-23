(() => {
  const {el, surface, line, clamp, fmt, seconds} = CDP.util;
  const left = 51, top = 10, right = 12, bottom = 25;
  const edgeLanes = [[], [], ['frq_divide'], ['frq_divide'], ['frqlo', 'frqhi'], ['frqlo', 'frqhi']];
  const edgeInk = {frq_divide: '#ffe2a3', frqlo: '#ffe2a3', frqhi: '#a8e3ee'};
  const frequencyPosition = (hz, nyquist) => Math.log1p(hz / 20) / Math.log1p(nyquist / 20);

  // The PVOC analysis already carries amplitude and instantaneous frequency. Sample at most
  // two frames per overview column and cache the raster until the source changes.
  function spectrogram(source) {
    const {bytes, frames, bins, rate} = source;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let at = 12;
    while (at + 8 < bytes.length && view.getUint32(at) !== 0x64617461) {
      const size = view.getUint32(at + 4, true);
      at += 8 + size + size % 2;
    }
    const start = at + 8, w = Math.min(448, frames), h = 192, nyquist = rate / 2;
    const peaks = new Float32Array(w * h);
    let max = 0;
    for (let x = 0; x < w; x++) {
      const first = Math.floor(x * frames / w), last = Math.floor((x + 1) * frames / w) - 1;
      for (let frame = first; frame <= last; frame += Math.max(1, last - first)) {
        const base = start + frame * bins * 8;
        for (let i = 0; i < bins; i++) {
          const amp = view.getFloat32(base + i * 8, true);
          const hz = Math.abs(view.getFloat32(base + i * 8 + 4, true));
          if (!(amp > 0) || !Number.isFinite(amp) || !(hz <= nyquist)) continue;
          const y = Math.round((1 - frequencyPosition(hz, nyquist)) * (h - 1));
          const pixel = y * w + x;
          if (amp > peaks[pixel]) peaks[pixel] = amp;
          if (amp > max) max = amp;
        }
      }
    }
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    const c = image.getContext('2d'), pixels = c.createImageData(w, h);
    for (let i = 0; i < peaks.length; i++) {
      const v = max ? clamp(1 + Math.log10(peaks[i] / max) / 3, 0, 1) : 0;
      pixels.data.set([23 + 136 * v, 46 + 163 * v, 49 + 119 * v, 255], i * 4);
    }
    c.putImageData(pixels, 0, 0);
    return image;
  }

  // SHIFT compares the edges in the supplied order. Reversed edges select nothing in
  // Between, and the whole spectrum in Outside (dev/strange/strange.c).
  function selectedBands(mode, edges, topHz) {
    const [lo, hi] = edges;
    if (mode === 2) return [[lo, topHz]];
    if (mode === 3) return [[0, lo]];
    if (mode === 4) return lo < hi ? [[lo, hi]] : [];
    if (mode === 5 && lo <= hi) return [[0, lo], [hi, topHz]];
    return [[0, topHz]];
  }

  // Reads a shift lane as CDP will hear it.
  function sampler(curves, id, logarithmic) {
    if (!logarithmic || !curves.lane(id).curve) return time => curves.valueAt(id, time);
    // Evaluate the polyline the curve editor actually exports, including its sampling
    // of nonlinear lanes. CDP's -l falls back to linear across zero or sign changes.
    const tables = {}, argument = curves.argument(id, tables);
    if (!tables[argument]) return () => Number(argument);
    const rows = tables[argument].trim().split('\n').map(row => row.split(' ').map(Number));
    return time => {
      let lo = 0, hi = rows.length - 1;
      while (hi - lo > 1) {
        const middle = Math.floor((lo + hi) / 2);
        if (time < rows[middle][0]) hi = middle;
        else lo = middle;
      }
      const [a, u] = rows[lo], [b, v] = rows[hi];
      if (time <= a) return u;
      if (time >= b) return v;
      const t = (time - a) / (b - a);
      return u * v > 0 ? u * Math.pow(v / u, t) : u + (v - u) * t;
    };
  }

  // MODULE: Shift spectrum. The spectrum of the source with the shift lines; drag them to change the values at the
  // cursor.
  CDP.modules.shiftSpectrum = ctx => {
    let plot, seek, readout, source, raster, drag, pending;
    const nyquist = () => ctx.rate / 2;
    const xFor = (t, width) => left + (t / ctx.d) * (width - left - right);
    const yFor = (hz, height) => top + (1 - frequencyPosition(clamp(hz, 0, nyquist()), nyquist())) * (height - top - bottom);
    const timeFor = x => clamp((x - left) / (plot.clientWidth - left - right), 0, 1) * ctx.d;
    const hzFor = y => 20 * Math.expm1(clamp(1 - (y - top) / (plot.clientHeight - top - bottom), 0, 1) * Math.log1p(nyquist() / 20));
    const lanes = () => edgeLanes[ctx.mode];
    const sample = id => sampler(ctx.curves, id, ctx.state.logInterp);

    function draw() {
      if (!plot) return;
      if (source !== ctx.source) {
        source = ctx.source;
        raster = source ? spectrogram(source) : null;
      }
      const box = surface(plot);
      if (!box || !ctx.curves) return;
      const {ctx: c, w, h} = box, end = h - bottom, topHz = nyquist();
      const x = t => xFor(t, w), y = hz => yFor(hz, h);
      c.fillStyle = '#172e31';
      c.fillRect(0, 0, w, h);
      seek.disabled = !source || ctx.fitPending();
      if (!source) {
        readout.textContent = 'Load a .ana or .pvx analysis to see its spectrum.';
        return;
      }
      const cursor = clamp(ctx.curves.cursor, 0, ctx.d), ids = lanes(), edges = ids.map(sample);
      const bands = t => selectedBands(ctx.mode, edges.map(valueAt => valueAt(t)), topHz);
      const offset = sample('frqshift')(cursor);
      const span = bands(cursor);
      seek.max = ctx.d;
      seek.value = cursor;

      c.drawImage(raster, left, top, w - left - right, end - top);
      c.fillStyle = '#e6b96f42';
      for (let px = left; px < w - right; px += 2) {
        for (const [low, high] of bands(timeFor(px))) c.fillRect(px, y(high), Math.min(2, w - right - px), y(low) - y(high));
      }
      c.font = '11px ui-monospace, monospace';
      c.fillStyle = '#d1ddd3';
      c.textAlign = 'right';
      let previous = end + 16;
      for (const hz of [0, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
        const row = y(hz);
        if (hz > topHz || previous - row < 14) continue;
        previous = row;
        line(c, left, row, w - right, row, '#80958c55');
        c.fillText(hz >= 1000 ? hz / 1000 + 'k' : hz, left - 6, row + 4);
      }
      c.textAlign = 'left';
      c.fillText('Hz', 8, 15);
      c.fillText('0 s', left, h - 7);
      c.textAlign = 'right';
      c.fillText(seconds(ctx.d), w - right, h - 7);
      for (const [i, id] of ids.entries()) {
        c.beginPath();
        for (let px = left; px <= w - right; px++) {
          const row = y(edges[i](timeFor(px)));
          if (px === left) c.moveTo(px, row);
          else c.lineTo(px, row);
        }
        c.strokeStyle = edgeInk[id];
        c.lineWidth = 1.5;
        c.stroke();
        c.fillStyle = edgeInk[id];
        c.fillRect(x(cursor) - 3, y(edges[i](cursor)) - 3, 6, 6);
      }
      line(c, x(cursor), top, x(cursor), end, '#eff4e9aa');
      for (const [low, high] of span) {
        const a = clamp(low + offset, 0, topHz), b = clamp(high + offset, 0, topHz);
        if (a < b) line(c, clamp(x(cursor) + 5, left, w - right), y(a), clamp(x(cursor) + 5, left, w - right), y(b), '#ddaaff', 3);
      }
      const format = hz => fmt(hz, 1) + ' Hz';
      const bounds = ids.map((id, i) => id + ' ' + format(edges[i](cursor)));
      readout.textContent = seconds(cursor) + ' · Shift ' + (offset > 0 ? '+' : '') + format(offset) +
        (bounds.length ? ' · ' + bounds.join(' · ') : '') + (span.length ? '' : ' · No frequencies selected');
    }

    // Redraws once per screen refresh at most.
    function redraw() {
      if (!plot || pending) return;
      pending = requestAnimationFrame(() => { pending = 0; draw(); });
    }

    // Moves the cursor of the timeline.
    function setCursor(t) {
      ctx.curves.fromSource(t);
      redraw();
    }

    // Pointer position in pixels.
    const coords = e => {
      const rect = plot.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    return {
      mountSource(holder) {
        plot = el('canvas', {id: 'shiftSpectrum', class: 'canvas lane', style: 'height: clamp(240px, 42vh, 390px)',
          role: 'img', 'aria-label': 'Source spectrogram and selected SHIFT frequencies'});
        seek = el('input', {id: 'shiftSpectrumCursor', type: 'range', min: 0, max: 1, step: 'any',
          style: 'width: min(240px, 55vw)', oninput: () => setCursor(seek.valueAsNumber)});
        readout = el('output', {id: 'shiftSpectrumReadout'});
        holder.append(el('h3', {text: 'Frequency selection'}), plot,
          el('div', {class: 'controls'}, el('label', {for: seek.id, text: 'Analysis cursor'}), seek, readout),
          el('p', {class: 'subtle', text: 'Gold shading shows which frequencies are selected. The violet mark shows the shifted range at the cursor before CDP assigns partials to channels. Click to move the cursor or drag a boundary to edit its existing Fixed or Curve setting.'}));
        new ResizeObserver(redraw).observe(plot);
        // Pointer down: moves the cursor to that time and grabs a shift line within 9 px.
        plot.onpointerdown = e => {
          if (e.button !== 0 || !ctx.source || ctx.fitPending()) return;
          const [px, py] = coords(e);
          if (px < left - 4 || px > plot.clientWidth - right + 4 || py < top - 4 || py > plot.clientHeight - bottom + 4) return;
          const cursor = ctx.curves.cursor, nearCursor = Math.abs(px - xFor(cursor, plot.clientWidth)) <= 7;
          const time = nearCursor ? cursor : timeFor(px);
          const hit = lanes().map(id => ({id, distance: Math.abs(yFor(sample(id)(time), plot.clientHeight) - py)}))
            .sort((a, b) => a.distance - b.distance)[0];
          setCursor(time);
          if (hit?.distance <= 9) {
            drag = {id: hit.id, pointer: e.pointerId, initialY: py};
            plot.setPointerCapture(e.pointerId);
          }
        };
        // Dragging sets the value at the cursor.
        plot.onpointermove = e => {
          if (!drag || drag.pointer !== e.pointerId) return;
          const [, py] = coords(e);
          if (py === drag.initialY) return;
          drag.initialY = py;
          ctx.curves.setAtCursor(drag.id, Math.round(hzFor(py) * 100) / 100);
          redraw();
        };
        plot.onpointerup = plot.onpointercancel = plot.onlostpointercapture = () => { drag = null; };
      },
      update: redraw
    };
  };
})();
