(() => {
  const S = SPECTRAL;
  const {el, surface, line, clamp, cdpNumber} = CDP.util;

  // Reads the band file and checks each line as CDP does. Returns an error text or the bands.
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
      bands.push({lo: edges[0], hi: edges[1], action: [flags, ...data], row: line.row, edgeText: [low, high],
        bits: {gain: !!gain, slope: !!slope, shift: !!shift, add: !!add},
        amp1: gain ? Number(amps[0]) : null, amp2: slope ? Number(amps[1]) : null,
        plus: shift ? transpose.startsWith('+') : false, trans: shift ? Number(transpose.replace(/^\+/, '')) : null});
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

  // Gain that BAND applies at frequency hz inside band b (hilite.c process_specsplit_channel): amp1, or, with bit 2,
  // a straight line in Hz from amp1 at the lower edge to amp2 at the upper edge. Outside every band the gain is 1.
  const bandGain = (b, hz) => !b.bits.gain ? 1 : !b.bits.slope ? b.amp1 : b.amp1 + (hz - b.lo) / (b.hi - b.lo) * (b.amp2 - b.amp1);
  const shifted = (b, hz) => b.plus ? hz + b.trans : hz * b.trans;
  const dB = gain => gain > 0 ? 20 * Math.log10(gain) : -Infinity;
  const gainLabel = gain => !Number.isFinite(gain) ? '' : gain <= 0 ? (gain < 0 ? 'negative' : '−∞ dB') : (dB(gain) >= 0 ? '+' : '') + dB(gain).toFixed(1) + ' dB';
  // Response scale (right axis) and slider ranges. CDP sets no limit on amp1, amp2 or transpose; the sliders cover a
  // practical range and the number boxes accept any value CDP reads.
  const respTop = 12, respBottom = -60, ampMax = 4, octaves = 3, addSpan = 2000;

  // This BAND editor wraps the shared native text editor. Graph edits update only the selected row's edges; the
  // treatment controls rewrite only the selected row's bitflag and values. Typed rows are read back into the controls.
  CDP.modules.hiliteBand = (ctx, opts) => {
    const file = CDP.modules.textFile(ctx, opts);
    let plot, help, low, high, add, remove, selected = null, drag = null, peaks = null, lastSource;
    let bands = [];
    const memo = {amp1: 1, amp2: 1, trans: 2, plus: false, shift: 100};   // values restored when a bit is set again
    const t = {};   // treatment controls
    const nyquist = () => ctx.rate / 2;
    const xFor = (hz, width) => left + frequencyPosition(hz, nyquist()) * (width - left - right);
    const hzFor = (x, width) => 20 * Math.expm1(clamp((x - left) / (width - left - right), 0, 1) * Math.log1p(nyquist() / 20));
    const point = e => e.clientX - plot.getBoundingClientRect().left;
    const edgeNear = x => bands.flatMap(b => ['lo', 'hi'].map(edge => ({b, edge, distance: Math.abs(xFor(b[edge], plot.clientWidth) - x)})))
      .sort((a, b) => a.distance - b.distance).find(hit => hit.distance <= 9);
    const chosen = () => bands.find(b => b.row === selected);
    const bandAt = hz => bands.find(b => hz >= b.lo && hz <= b.hi);

    // Shows the settings of the selected band in the controls.
    function showTreatment(band) {
      const off = !band;
      for (const name of ['gain', 'slope', 'shift', 'add']) { t[name].disabled = off; t[name].checked = !!band?.bits[name]; }
      const set = (input, value) => { if (document.activeElement !== input) input.value = value; };
      const a1 = band?.bits.gain, a2 = band?.bits.slope, tr = band?.bits.shift;
      t.amp1Row.hidden = !a1; t.amp2Row.hidden = !a2; t.transRow.hidden = !tr;
      t.amp1Name.textContent = a2 ? 'Gain at lower edge ' : 'Gain ';
      if (a1) { set(t.amp1, band.amp1); set(t.amp1Slider, clamp(band.amp1, 0, ampMax)); t.amp1dB.textContent = gainLabel(band.amp1); }
      if (a2) { set(t.amp2, band.amp2); set(t.amp2Slider, clamp(band.amp2, 0, ampMax)); t.amp2dB.textContent = gainLabel(band.amp2); }
      if (tr) {
        t.mode.value = band.plus ? 'add' : 'multiply';
        set(t.trans, band.trans);
        t.transSlider.min = band.plus ? -addSpan : -octaves; t.transSlider.max = band.plus ? addSpan : octaves;
        t.transSlider.step = band.plus ? 1 : .01;
        set(t.transSlider, band.plus ? clamp(band.trans, -addSpan, addSpan) : band.trans > 0 ? clamp(Math.log2(band.trans), -octaves, octaves) : -octaves);
        t.transName.textContent = band.plus ? 'Shift (+transpose, Hz added to each partial) ' : 'Transposition (transpose, frequency multiplier) ';
        const lo = shifted(band, band.lo), hi = shifted(band, band.hi);
        t.transInfo.textContent = (lo < 0 || hi < 0 ? 'Some partials would go below 0 Hz: CDP stops with an error. ' : '') +
          'Band moves to ' + Math.round(Math.min(lo, hi)) + '–' + Math.round(Math.max(lo, hi)) + ' Hz' +
          (band.plus ? '' : band.trans > 0 ? ' (' + (12 * Math.log2(band.trans)).toFixed(2) + ' semitones)' : '') + '.';
      }
    }
    // Rewrite the selected row's action from the band's current values with one change applied.
    function writeAction(change) {
      const b = chosen();
      if (!b) return;
      const next = {...b, bits: {...b.bits}, ...change, bits: {...b.bits, ...change.bits}};
      const {gain, slope, shift, add: addBit} = next.bits;
      if (!gain && !slope && !shift && !addBit) { help.textContent = 'A band needs at least one action bit.'; showTreatment(b); return; }
      const amp1 = next.amp1 ?? memo.amp1, amp2 = next.amp2 ?? memo.amp2;
      const trans = next.trans ?? (next.plus ? memo.shift : memo.trans);
      if (gain) memo.amp1 = amp1;
      if (slope) memo.amp2 = amp2;
      if (shift) memo[next.plus ? 'shift' : 'trans'] = trans;
      const tokens = [...b.edgeText, [gain, slope, shift, addBit].map(Number).join('')];
      if (gain) tokens.push(cdpNumber(amp1));
      if (slope) tokens.push(cdpNumber(amp2));
      if (shift) tokens.push((next.plus ? '+' : '') + cdpNumber(trans));
      const rows = file.text().split(/\r?\n/);
      rows[b.row] = tokens.join(' ');
      file.setText(rows.join('\n'));
    }
    // Switches one treatment on or off; dependent bits change with it.
    const toggle = name => () => {
      const on = t[name].checked, bits = {[name]: on};
      if (name === 'slope' && on) bits.gain = true;              // amp2 needs amp1 (parser: "Cannot have amp2 when no amp1")
      if (name === 'gain' && !on) bits.slope = false;
      if (name === 'add' && on) bits.shift = true;               // bit 4 needs bit 3 ("Cannot add_in partials without first transposing")
      if (name === 'shift' && !on) bits.add = false;
      const change = {bits};
      if (bits.gain && !chosen()?.bits.gain) change.amp1 = null;
      if (bits.slope && !chosen()?.bits.slope) change.amp2 = chosen()?.amp1 ?? memo.amp1;
      if (bits.shift && !chosen()?.bits.shift) { change.plus = memo.plusLast ?? false; change.trans = null; }
      writeAction(change);
    };
    // Writes one number to the selected band, rounded to four decimals.
    function setValue(field, value) {
      if (!Number.isFinite(value)) return;
      writeAction({[field]: Math.round(value * 10000) / 10000});
    }
    // Switches between a frequency multiplier and an added shift in Hz; each keeps its own last value.
    function setMode() {
      const plus = t.mode.value === 'add';
      memo.plusLast = plus;
      writeAction({plus, trans: plus ? memo.shift : memo.trans});
    }

    // Overlay: band gain as a response curve (right axis, dB), the destination of transposed bands, and the
    // source peaks as the documented process would leave them. The engine's transposition differs (HILITE-002).
    function drawResponse(c, w, end, x) {
      const yFor = db => top + (respTop - clamp(db, respBottom, respTop)) / (respTop - respBottom) * (end - top);
      c.save();
      c.setLineDash([3, 4]); line(c, left, yFor(0), w - right, yFor(0), '#e8d48a80'); c.setLineDash([]);
      c.fillStyle = '#e8d48a'; c.textAlign = 'right';
      for (const db of [respTop, 0, -24, -48]) c.fillText((db > 0 ? '+' : '') + db, w - right - 2, yFor(db) - 3);
      c.beginPath();
      for (let px = left; px <= w - right; px++) {
        const hz = hzFor(px, w), b = bandAt(hz), y = yFor(b ? dB(bandGain(b, hz)) : 0);
        px === left ? c.moveTo(px, y) : c.lineTo(px, y);
      }
      c.strokeStyle = '#e8d48a'; c.lineWidth = 2; c.stroke();
      for (const b of bands) {
        if (!b.bits.shift) continue;
        const lo = shifted(b, b.lo), hi = shifted(b, b.hi), a = Math.max(0, Math.min(lo, hi)), z = Math.min(nyquist(), Math.max(lo, hi));
        if (z <= a) continue;
        c.setLineDash([5, 3]); c.strokeStyle = b.row === selected ? '#d9a6ff' : '#a98bc4'; c.lineWidth = 1;
        c.strokeRect(x(a), top + 1, x(z) - x(a), end - top - 2); c.setLineDash([]);
        c.fillStyle = c.strokeStyle; c.textAlign = 'center';
        c.fillText((b.plus ? (b.trans >= 0 ? '+' : '') + cdpNumber(b.trans) + ' Hz' : '×' + cdpNumber(b.trans)) + (b.bits.add ? ' add' : ''),
          (x(a) + x(z)) / 2, top + 12);
      }
      c.restore();
    }
    // Predicted spectrum: the treatment of each band applied to the peaks of the source.
    function drawPredicted(c, w, end) {
      const maximum = Math.max(...peaks);
      if (!(maximum > 0)) return;
      const out = new Float32Array(peaks.length), n = peaks.length - 1, nyq = nyquist();
      // Adds one partial to the predicted spectrum.
      const put = (hz, amp) => {
        if (!(hz >= 0 && hz < nyq)) return;
        const i = Math.round(frequencyPosition(hz, nyq) * n);
        out[i] = Math.max(out[i], amp);
      };
      for (const [i, peak] of peaks.entries()) {
        if (peak <= 0) continue;
        const hz = 20 * Math.expm1(i / n * Math.log1p(nyq / 20)), b = bandAt(hz);
        if (!b) { put(hz, peak); continue; }
        const amp = Math.abs(peak * bandGain(b, hz));
        if (!b.bits.shift) { put(hz, amp); continue; }
        put(shifted(b, hz), amp);
        if (b.bits.add) put(hz, peak);
      }
      c.fillStyle = '#f29a5c';
      for (const [i, v] of out.entries()) {
        if (v <= 0) continue;
        const db = 20 * Math.log10(v / maximum);
        if (db < -72) continue;
        c.fillRect(left + i / n * (w - left - right) - 1, top - Math.min(db, 6) / 72 * (end - top) - 1, 3, 3);
      }
    }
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
      remove.disabled = !band || bands.length < 2;
      showTreatment(band);
      help.textContent = typeof parsed === 'string' && file.text().trim() ? 'The native rows cannot be read: ' + parsed
        : !ctx.source ? 'Load an analysis file to place bands over its spectrum.'
        : !band ? 'Add a band or correct the native rows below.'
        : 'Band ' + (bands.indexOf(band) + 1) + ' of ' + bands.length + ' · ' + band.lo + '–' + band.hi + ' Hz · bitflag ' + band.action[0] +
          ' · Drag an edge to move it; click inside a band to select it.';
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
        if (t.predict.checked && bands.length) drawPredicted(c, w, end);
      }
      if (t.response.checked && bands.length) drawResponse(c, w, end, x);
      for (const b of bands) {
        const active = b.row === selected, ink = active ? '#ffc095' : '#89b6c8';
        for (const hz of [b.lo, b.hi]) {
          line(c, x(hz), top, x(hz), end, ink, active ? 2 : 1);
          if (active) { c.fillStyle = ink; c.fillRect(x(hz) - 3, top, 6, 9); }
        }
      }
    }
    // Moves a band edge, limited by the band's other edge and the next band.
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
    // Adds a band in the widest free part of the spectrum.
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
    // Removes the selected band. One band must remain.
    function removeBand() {
      const b = chosen();
      if (!b || bands.length < 2) return;
      const rows = file.text().split(/\r?\n/);
      rows.splice(b.row, 1);
      selected = null;
      file.setText(rows.join('\n'));
    }
    // Builds the controls of the treatment panel.
    function treatmentControls() {
      const check = (name, text) => {
        t[name] = el('input', {type: 'checkbox', id: 'bandBit-' + name, onchange: toggle(name)});
        return el('label', {for: t[name].id, class: 'band-bit'}, t[name], ' ' + text);
      };
      // One amplitude control: slider, number and its value in dB.
      const amp = name => {
        t[name] = el('input', {id: 'band-' + name, type: 'number', step: 'any', style: 'width: 7em', onchange: () => setValue(name, t[name].valueAsNumber)});
        t[name + 'Slider'] = el('input', {id: 'band-' + name + '-slider', type: 'range', min: 0, max: ampMax, step: .01,
          'aria-label': name + ' slider', oninput: () => setValue(name, Number(t[name + 'Slider'].value))});
        t[name + 'dB'] = el('span', {class: 'subtle'});
        return [t[name + 'Slider'], t[name], t[name + 'dB']];
      };
      t.amp1Name = el('span', {text: 'Gain '});
      t.amp1Row = el('div', {class: 'controls'}, el('label', {for: 'band-amp1'}, t.amp1Name, '(amp1, multiplier; no CDP limit, 0 removes) '), ...amp('amp1'));
      t.amp2Row = el('div', {class: 'controls'}, el('label', {for: 'band-amp2', text: 'Gain at upper edge (amp2, multiplier; no CDP limit) '}), ...amp('amp2'));
      t.mode = el('select', {id: 'band-trans-mode', onchange: setMode},
        el('option', {value: 'multiply', text: 'Multiply frequency (transpose)'}), el('option', {value: 'add', text: 'Add Hz (+transpose)'}));
      t.trans = el('input', {id: 'band-trans', type: 'number', step: 'any', style: 'width: 7em', onchange: () => setValue('trans', t.trans.valueAsNumber)});
      t.transSlider = el('input', {id: 'band-trans-slider', type: 'range', 'aria-label': 'transposition slider',
        oninput: () => setValue('trans', t.mode.value === 'add' ? Number(t.transSlider.value) : 2 ** Number(t.transSlider.value))});
      t.transName = el('span');
      t.transInfo = el('p', {class: 'subtle', id: 'bandTransInfo'});
      t.transRow = el('div', {}, el('div', {class: 'controls'}, t.mode,
        el('label', {for: t.trans.id}, t.transName), t.transSlider, t.trans), t.transInfo);
      t.response = el('input', {type: 'checkbox', id: 'bandShowResponse', checked: true, onchange: draw});
      t.predict = el('input', {type: 'checkbox', id: 'bandShowPredicted', checked: true, onchange: draw});
      return el('div', {class: 'band-treatment'},
        el('h3', {text: 'Band treatment (bitflag, selected band)'}),
        el('div', {class: 'controls'},
          check('gain', 'Gain (bit 1: amp1)'), check('slope', 'Gain slope (bit 2: amp2, sets bit 1)'),
          check('shift', 'Transpose (bit 3: transpose)'), check('add', 'Add to spectrum (bit 4, sets bit 3; off = replace)')),
        t.amp1Row, t.amp2Row, t.transRow,
        el('div', {class: 'controls'},
          el('label', {for: t.response.id}, t.response, ' Show band response (yellow, right scale in dB)'),
          el('label', {for: t.predict.id}, t.predict, ' Show intended result (orange dots)')),
        el('p', {class: 'subtle', text: 'The overlay is an approximate preview drawn from the source peaks and the band rows. ' +
          'It follows the CDP manual. The real spectrum appears only after rendering and resynthesis; in cdp-wasm, transposed bands do not land where the manual says.'}));
    }
    return {
      ...file,
      mount(holder) {
        plot = el('canvas', {id: 'bandSpectrum', class: 'canvas lane', style: 'height: 245px',
          role: 'img', 'aria-label': 'Source spectrum in Hz with editable band edges and the band response'});
        help = el('p', {class: 'subtle', id: 'bandSelection'});
        low = el('input', {id: 'bandLow', type: 'number', step: 'any', onchange: () => setEdge('lo', low.valueAsNumber)});
        high = el('input', {id: 'bandHigh', type: 'number', step: 'any', onchange: () => setEdge('hi', high.valueAsNumber)});
        add = el('button', {text: 'Add band', onclick: addBand});
        remove = el('button', {text: 'Delete band', onclick: removeBand});
        holder.append(el('h3', {text: 'Band placement'}), plot,
          el('p', {class: 'subtle', text: 'Green: source peak levels across sampled analysis frames, relative to the strongest partial. Select a band to edit its edges and treatment.'}),
          help, el('div', {class: 'controls'},
            el('label', {for: low.id, text: 'Lower edge (lofrq, 0 Hz to Nyquist) '}, low),
            el('label', {for: high.id, text: 'Upper edge (hifrq, 0 Hz to Nyquist) '}, high), add, remove),
          treatmentControls());
        file.mount(holder);
        new ResizeObserver(draw).observe(plot);
        // Pointer down: grabs a band edge or selects a band.
        plot.onpointerdown = e => {
          if (e.button !== 0 || !ctx.source) return;
          const x = point(e), hit = edgeNear(x), hz = hzFor(x, plot.clientWidth);
          const band = hit?.b || bandAt(hz);
          if (!band) return;
          selected = band.row; draw();
          if (hit) { drag = hit.edge; plot.setPointerCapture(e.pointerId); }
        };
        // Dragging moves the edge; the cursor shows where an edge can be grabbed.
        plot.onpointermove = e => {
          if (drag) setEdge(drag, Math.round(hzFor(point(e), plot.clientWidth) * 100) / 100);
          plot.style.cursor = ctx.source && (drag || edgeNear(point(e))) ? 'ew-resize' : 'default';
        };
        plot.onlostpointercapture = () => { drag = null; };
      },
      update() { file.update(); draw(); },
      // Used by the render scenario to place the pointer at the selected native edge.
      edgeX: hz => xFor(hz, plot.clientWidth),
      // Used by the render scenario: the drawn band gain at hz.
      gainAt: hz => { const b = bandAt(hz); return b ? bandGain(b, hz) : 1; }
    };
  };

  S.process('HILITE', 'hiliteband', 'hilite', 'band', {
    ...S.result('HiliteBand analysis'),
    intro: 'Place frequency bands over the source spectrum, then tick the action bits and set the gain, gain slope or transposition of each band. The controls and the native rows stay in sync.',
    params: [],
    argv: ['@module:datafile'],
    modules: [...S.result('Processed bands').modules,
      {...S.textFile('datafile', 'Band instructions (datafile, lofrq hifrq bitflag [amp1 amp2 [+]transpose])', '100 1000 1100 0.5 1.5\n',
        (raw, ctx) => { const result = parseBands(raw, ctx); return typeof result === 'string' ? result : ''; }), use: 'hiliteBand'}], dataPanel: 'editor',
    notes: [{id: 'HILITE-001', text: "BAND sorts frequency bands and rejects overlap. The parser swaps reversed edges and clips the high value to Nyquist before checking for overlap. Its zero-bit check counts flags across the file, so an all-zero row can slip past after a valid one. The editor requires an action on each row."},
      {id: 'HILITE-002', text: "Transposition (bit 3) does not give the result the manual describes. hilite.c moves each channel to the target channel and also leaves the target frequency in the source channel, with the average of its neighbours' amplitude (replace) or its own amplitude (bit 4). Measured with cdp-wasm 0.7.0 on a 440 Hz sine, band 300–600 Hz: ×2 leaves no 880 Hz partial and no 440 Hz partial (with or without bit 4; overall level falls by about 13–16 dB and the strongest component is near 535 Hz); +300 Hz leaves the strongest component near 395 Hz. The band response and the intended-result overlay follow the manual, not this behaviour."},
      {id: 'HILITE-003', text: "A transposition that takes any partial in the band below 0 Hz (a negative multiplier, or a negative +shift larger than a partial's frequency) stops the render: get_channel_corresponding_to_frq reports a negative frequency as a program error. The treatment panel warns when the band would move below 0 Hz."}]
  });
})();
