// FRAME SHIFT+ · Snake ring (process-specific interface module, CDP.modules.frameSnake), modes 1-2.
// FRAME SHIFT rotation has no randomness, so FRAME_SNAKE.model below (a port of rotate() in standalone/frame.c) gives
// the speaker pair and the pan position of every input channel at every moment, before the render:
// - every input channel pans between a 'left' and a 'right' speaker; the position steps by ROTATION/srate*chans per
//   sample, and the rotation curve is read every round(srate/500) samples (linear between breakpoints, like CDP);
// - crossing 0 or 1 moves the pair one route step (mode 2: two steps, odd and even channels separately);
// - SNAKE: the route. Entry k of the list is the speaker at route step k; with "0" the route is the ring 1, 2, 3...
//   Each input channel starts on its own speaker and joins the route at the step after its own number. A route change
//   at time T takes effect at each group's next speaker crossing after T;
// - levels: CDP's set_stereo_levels (hole-in-the-middle compensation), times 1 - 2*SMEAR; SMEAR sends level*SMEAR to
//   the two ring neighbours of each speaker of the pair (ring neighbours, not route neighbours).
// FRAME-003: anticlockwise, CDP starts one step too far (mode 1: one speaker, mode 2: two speakers anticlockwise).
// The page: the ring with the route drawn as a numbered path (mode 2: odd and even entries in two colours), the input
// channels as dots at the scrubbed time (halo = SMEAR), the route list (time + route; click speakers to draw a route),
// and after the render the measured level of every output speaker over time.
(() => {
  const {el, surface, clamp, fmt, parseWave} = CDP.util;
  const TAU = 2 * Math.PI, MAX_ROT = 500;

  // CDP set_stereo_levels (standalone/frame.c)
  function levels(pos) {
    const rel = Math.abs(pos * 2 - 1), hole = Math.SQRT2 / Math.sqrt(1 + rel * rel);
    return [(1 - pos) * hole, pos * hole];
  }
  // Breakpoint rows [[t, v]...] -> value at t (linear, ends held), as CDP's brktable reader.
  function curve(rows) {
    return t => {
      if (t <= rows[0][0]) return rows[0][1];
      for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) {
        const [t0, v0] = rows[i - 1], [t1, v1] = rows[i];
        return t1 > t0 ? v0 + (v1 - v0) * (t - t0) / (t1 - t0) : v1;
      }
      return rows.at(-1)[1];
    };
  }
  // get_first_rotation_orientation: sign of the first non-zero breakpoint value.
  const orientation = rows => { for (const [, v] of rows) if (v) return Math.sign(v); return 0; };

  // p: {chans, srate, frames, mode (1|2), rot: [rows, rows2], snakes: [{frame, perm (0-based)}] or [], smear}
  // Returns records at every rotation read: {f, pos: [p0, p1], ol, or}, plus the input-channel groups.
  function model(p) {
    const {chans, srate, frames} = p, two = p.mode === 2, stepN = two ? 2 : 1;
    const rot = p.rot.map(rows => rows && curve(rows));
    const click = Math.max(1, Math.round(srate / MAX_ROT));
    const step = [0, 0], pos = [0, 0], orient = [orientation(p.rot[0]), two ? orientation(p.rot[1]) : 0];
    if (two && !orient[0] && !orient[1]) return {error: 'CDP: “No rotations specified (rotation speeds always zero)”'};
    const read = t => { step[0] = rot[0](t) / srate * chans; if (two) step[1] = rot[1](t) / srate * chans; };
    read(0);
    const snakes = p.snakes || [], snaking = snakes.length > 0;
    let perm = null, nextSnake = 0;
    const nextRoute = () => { perm = snakes[nextSnake].perm; nextSnake++; };
    if (snaking) nextRoute();
    const L = new Int16Array(chans), R = new Int16Array(chans), ol = new Int16Array(chans), or = new Int16Array(chans);
    const sp = n => (snaking ? perm[n] : n);
    const wrap = n => ((n % chans) + chans) % chans;
    const groups = two ? [[0, 2], [1, 2]] : [[0, 1]];
    groups.forEach(([start, by], g) => {
      // mode 1 tests orient >= 0 for clockwise, mode 2 orient > 0 (as CDP)
      const clockwise = two ? orient[g] > 0 : orient[g] >= 0;
      for (let n = start; n < chans; n += by) {
        if (clockwise) { L[n] = n; ol[n] = n; R[n] = (n + stepN) % chans; or[n] = sp(R[n]); }
        else { R[n] = n; or[n] = n; L[n] = wrap(n - stepN); ol[n] = sp(L[n]); }
      }
      pos[g] = clockwise ? -step[g] : step[g];   // FRAME-003: the anticlockwise start is one step too far
    });
    // A record holds the state used for output frame f and the steps added after it; one at every rotation read and at
    // every speaker crossing, so the pair is exact at every frame and the position is rec.pos + rec.step * (frame - f).
    const records = [], keep = f => records.push({f, pos: [pos[0], pos[1]], step: [step[0], step[1]], ol: ol.slice(), or: or.slice()});
    let f = 0, nextClick = click;
    while (f < frames) {
      while (f < nextClick && f < frames) {
        let crossed = false;
        groups.forEach(([start, by], g) => {
          pos[g] += step[g];
          if (pos[g] >= 0 && pos[g] <= 1) return;
          const up = pos[g] > 1; crossed = true;
          for (let n = start; n < chans; n += by) {
            if (up) { L[n] = R[n]; R[n] = (R[n] + stepN) % chans; } else { R[n] = L[n]; L[n] = wrap(L[n] - stepN); }
            ol[n] = sp(L[n]); or[n] = sp(R[n]);
          }
          pos[g] += up ? -1 : 1;
        });
        if (f === 0 || crossed) keep(f);
        f++;
        if (snaking && nextSnake < snakes.length && f >= snakes[nextSnake].frame) nextRoute();
      }
      read(f / srate);
      keep(f - 1);
      nextClick += click;
    }
    return {records, chans, two, srate, frames, smear: p.smear || 0};
  }
  // Level of input channel n on every output speaker at record r.
  function gains(m, r, n) {
    const g = new Float64Array(m.chans), s = m.smear, comp = s > 0 ? 1 - 2 * s : 1, [l, rr] = levels(r.pos[m.two ? n % 2 : 0]);
    const add = (ch, v) => { g[ch] += v; if (s > 0) { g[(ch + m.chans - 1) % m.chans] += v * s; g[(ch + 1) % m.chans] += v * s; } };
    add(r.ol[n], l * comp); add(r.or[n], rr * comp);
    return g;
  }
  // Position of the frame at time t: the last record at or before it, moved on by its step.
  const at = (m, t) => {
    const f = t * m.srate, rec = m.records;
    let lo = 0, hi = rec.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (rec[mid].f <= f) lo = mid; else hi = mid - 1; }
    const r = rec[lo], k = Math.max(0, Math.floor(f) - r.f);
    return k ? {...r, pos: [r.pos[0] + r.step[0] * k, r.pos[1] + r.step[1] * k]} : r;
  };
  // Snake text -> [{time, route (1-based)}], or [] for "0". Invalid text -> null.
  function parseSnake(text, chans) {
    const tok = String(text ?? '').split(/\r?\n/).map(r => r.trim()).filter(r => r && !r.startsWith(';')).flatMap(r => r.split(/\s+/));
    if (tok.length === 1 && Number(tok[0]) === 0) return [];
    if (!tok.length || tok.length % (chans + 1)) return null;
    const rows = [];
    for (let i = 0; i < tok.length; i += chans + 1) rows.push({time: Number(tok[i]), route: tok.slice(i + 1, i + chans + 1).map(v => Math.round(Number(v)))});
    return rows.every(r => Number.isFinite(r.time) && r.route.every(v => v >= 1 && v <= chans) && new Set(r.route).size === chans) ? rows : null;
  }
  const writeSnake = rows => rows.length ? rows.map(r => String(Number(r.time.toFixed(6))) + ' ' + r.route.join(' ')).join('\n') + '\n' : '0';
  window.FRAME_SNAKE = {model, gains, at, levels, parseSnake, writeSnake};

  // MODULE: Frame snake. Shows the route the channels take round the speaker ring and edits the snake text.
  CDP.modules.frameSnake = function (ctx) {
    const S = ctx.state;
    let ring, out, times, which, list, status, slider, readout, m = null, key = '', measured = null, picking = null, selected = 0, drag = false;
    const chans = () => ctx.source?.channels || 0;
    const D = () => ctx.source?.d || 0;
    const snakeText = () => ctx.module('snake')?.text() ?? '0';
    const rows = () => parseSnake(snakeText(), chans());
    const setRows = r => { ctx.module('snake').setText(writeSnake(r)); };
    // Rotation speed as [time, value] rows, taken from the table the page sends to CDP.
    function rotRows(id) {
      let table; try { table = ctx.command().tables['/' + id + '.txt']; } catch { table = undefined; }
      if (table) {
        const v = table.trim().split(/\s+/).map(Number), r = [];
        for (let i = 0; i + 1 < v.length; i += 2) r.push([v[i], v[i + 1]]);
        if (r.length) return r;
      }
      return [[0, ctx.curves?.lane(id) ? ctx.curves.valueAt(id, 0) : Number(S[id]) || 0]];
    }
    // Recomputes the prediction when an input has changed.
    function compute() {
      const n = chans(); if (n < 2) { m = null; return; }
      const r = rows(), rate = ctx.source.rate, frames = Math.round(D() * rate);
      const p = {chans: n, srate: rate, frames, mode: ctx.mode, smear: Number(S.smear) || 0,
        rot: [rotRows('rotation'), ctx.mode === 2 ? rotRows('rotation2') : null],
        snakes: (r || []).map(x => ({frame: Math.round(x.time * rate), perm: x.route.map(v => v - 1)}))};
      const k = JSON.stringify([p.chans, p.srate, p.frames, p.mode, p.smear, p.rot, r]);
      if (k === key) return; key = k;
      m = ctx.mode === 2 && n % 2 ? null : model(p);
      if (m?.error) m = null;
    }
    const now = () => Number(slider.value) * D();
    const speakerXY = (k, n, cx, cy, rad) => { const a = k / n * TAU; return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; };
    const colour = (n, N) => `hsl(${Math.round(n / N * 360)} 70% 66%)`;
    // The route in force at the viewed time, or the one being edited.
    function routeNow() {
      const r = rows(); if (!r?.length) return null;
      const t = now(); let k = 0; r.forEach((x, i) => { if (x.time <= t) k = i; });
      return {list: r, index: picking ? selected : (drag ? selected : k)};
    }

    function draw() {
      const s = surface(ring); if (!s) return; const {ctx: c, w, h} = s, n = chans();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
      if (n < 2) { c.fillStyle = '#9db5b0'; c.fillText('Load a multichannel sound.', 8, 18); ring.dataset.geom = '{}'; return; }
      const cx = w / 2, cy = h / 2 + 6, rad = Math.min(w, h) / 2 - 34, spk = [];
      for (let k = 0; k < n; k++) spk.push(speakerXY(k, n, cx, cy, rad));
      c.strokeStyle = '#2f4a4c'; c.beginPath(); c.arc(cx, cy, rad, 0, TAU); c.stroke();
      // route
      const rn = routeNow(), route = picking ? picking : rn ? rn.list[rn.index].route : null;
      if (route?.length) {
        const two = ctx.mode === 2, sets = two ? [[0, '#ffb178'], [1, '#78c8ff']] : [[0, '#ffb178']];
        sets.forEach(([start, col]) => {
          const idx = []; for (let i = start; i < route.length; i += two ? 2 : 1) idx.push(i);
          c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = .75; c.beginPath();
          idx.forEach((i, j) => { const [x, y] = spk[route[i] - 1]; j ? c.lineTo(x, y) : c.moveTo(x, y); });
          if (!picking || route.length === n) { const [x, y] = spk[route[idx[0]] - 1]; c.lineTo(x, y); }
          c.stroke(); c.globalAlpha = 1; c.lineWidth = 1;
          idx.forEach(i => { const [x, y] = spk[route[i] - 1], a = Math.atan2(y - cy, x - cx); c.fillStyle = col;
            c.fillText(String(i + 1), x + Math.cos(a) * 22 - 4, y + Math.sin(a) * 22 + 4); });
        });
      }
      // speakers
      spk.forEach(([x, y], k) => {
        c.fillStyle = picking?.includes(k + 1) ? '#ffd54f' : '#e8efe7'; c.fillRect(x - 9, y - 7, 18, 14);
        c.fillStyle = '#172e31'; c.textAlign = 'center'; c.fillText(String(k + 1), x, y + 4); c.textAlign = 'start';
      });
      // channel dots
      if (m && !picking) {
        const r = at(m, now());
        for (let ch = 0; ch < n; ch++) {
          const p = r.pos[m.two ? ch % 2 : 0], [l, rr] = levels(p), a = spk[r.ol[ch]], b = spk[r.or[ch]];
          const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p;
          const toward = (q, k) => [q[0] + (cx - q[0]) * k, q[1] + (cy - q[1]) * k];
          const [X, Y] = toward([x, y], .16);
          if (m.smear > 0) { c.fillStyle = colour(ch, n); c.globalAlpha = clamp(m.smear * 1.2, .08, .5); c.beginPath(); c.arc(X, Y, 10 + 40 * m.smear, 0, TAU); c.fill(); c.globalAlpha = 1; }
          c.strokeStyle = colour(ch, n); c.globalAlpha = .35; c.beginPath(); c.moveTo(...toward(a, .16)); c.lineTo(...toward(b, .16)); c.stroke(); c.globalAlpha = 1;
          c.fillStyle = colour(ch, n); c.beginPath(); c.arc(X, Y, 8, 0, TAU); c.fill();
          c.fillStyle = '#172e31'; c.textAlign = 'center'; c.fillText(String(ch + 1), X, Y + 4); c.textAlign = 'start';
          void l; void rr;
        }
      }
      c.fillStyle = '#9db5b0';
      c.fillText(picking ? 'click speakers in route order: ' + picking.length + ' of ' + n : fmt(now(), 2) + ' s' + (m?.two ? ' · orange: odd entries (channels 1, 3, 5…) · blue: even entries' : ''), 8, 14);
      ring.dataset.geom = JSON.stringify({spk});
    }
    // Time map: which speaker each input channel is on.
    function drawTimes() {
      const s = surface(times); if (!s) return; const {ctx: c, w, h} = s, n = chans();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (!m) return;
      const L = 30, rowH = (h - 4) / n, cols = Math.min(400, w - L), d = D() || 1;
      for (let k = 0; k <= cols; k++) {
        const r = at(m, k / cols * d);
        const only = Number(which.value);
        for (let ch = 0; ch < n; ch++) {
          if (only && ch !== only - 1) continue;
          const g = gains(m, r, ch);
          for (let o = 0; o < n; o++) if (g[o] > .05) { c.globalAlpha = clamp(g[o], 0, 1) * .8; c.fillStyle = colour(ch, n); c.fillRect(L + k * (w - L) / cols, 2 + o * rowH, Math.ceil((w - L) / cols) + 1, rowH - 1); }
        }
      }
      c.globalAlpha = 1; c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9db5b0'; c.textAlign = 'end';
      for (let o = 0; o < n; o++) c.fillText(String(o + 1), L - 4, 2 + o * rowH + rowH / 2 + 3);
      c.textAlign = 'start';
      (rows() || []).forEach(x => { if (x.time > 0) { const X = L + x.time / d * (w - L); c.strokeStyle = '#ffd54f'; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, h); c.stroke(); } });
      const X = L + now() / d * (w - L); c.strokeStyle = '#e8efe7'; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, h); c.stroke();
    }
    // Level per speaker, measured from the rendered file.
    function drawOut() {
      const s = surface(out); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      if (!measured) { c.fillText('Render to see the level CDP wrote on each speaker.', 8, 18); return; }
      const {rms} = measured, n = rms.length, L = 30, rowH = (h - 4) / n, peak = Math.max(...rms.flat(), 1e-9);
      rms.forEach((row, ch) => {
        c.fillStyle = '#9db5b0'; c.textAlign = 'end'; c.fillText(String(ch + 1), L - 4, 2 + ch * rowH + rowH / 2 + 3); c.textAlign = 'start';
        row.forEach((v, k) => { if (v <= 0) return; c.globalAlpha = clamp(v / peak * 1.3, 0, 1); c.fillStyle = '#9ee6c4';
          c.fillRect(L + k * (w - L) / row.length, 2 + ch * rowH, Math.ceil((w - L) / row.length), rowH - 1); });
        c.globalAlpha = 1;
      });
    }
    // List of route changes with their times.
    function drawList() {
      const r = rows(), n = chans();
      if (r === null) { list.replaceChildren(el('p', {class: 'subtle', text: 'The snake text is not a complete route list; edit it in the data panel.'})); return; }
      if (!r.length) { list.replaceChildren(el('p', {class: 'subtle', text: 'No snake (0): every channel goes round the ring 1 → 2 → … → ' + n + '.'})); return; }
      selected = Math.min(selected, r.length - 1);
      list.replaceChildren(...r.map((x, i) => el('div', {class: 'controls', 'data-row': i, style: i === selected ? 'outline: 1px solid #ffd54f' : ''},
        el('button', {type: 'button', text: 'Show', onclick: () => { selected = i; slider.value = String(D() ? x.time / D() : 0); redraw(); }}),
        el('span', {text: fmt(x.time, 3) + ' s : ' + x.route.join(' ')}),
        ...(i ? [el('button', {type: 'button', text: 'Delete', onclick: () => { const all = rows(); all.splice(i, 1); selected = 0; setRows(all); }})] : []))));
    }
    // Status line with the faults that apply to the current settings.
    function say() {
      const flags = [];
      const anti = id => orientation(rotRows(id)) < 0;
      if (anti('rotation') || (ctx.mode === 2 && anti('rotation2')))
        flags.push('Anticlockwise, CDP starts every channel one step anticlockwise of its own speaker (' + (ctx.mode === 2 ? 'two speakers' : 'one speaker') + (rows()?.length ? ', here one route step' : '') + '; shown on the ring at 0 s).');
      if (ctx.mode === 2 && chans() % 2) flags.push('Mode 2 needs an even number of input channels.');
      status.replaceChildren(...flags.map(t => el('p', {style: 'color:#ffb4a8', text: t})));
      readout.textContent = m ? fmt(now(), 2) + ' s' : '';
    }
    // Fills the channel menu with the channels of the source.
    function fillWhich() {
      const n = chans(), keep = which.value;
      which.replaceChildren(el('option', {value: '0', text: 'all input channels'}), ...Array.from({length: n}, (_, i) => el('option', {value: String(i + 1), text: 'input channel ' + (i + 1)})));
      which.value = n && Number(keep) <= n ? keep : '1';
    }
    function redraw() { compute(); draw(); drawTimes(); drawOut(); drawList(); say(); }

    // While a route is being picked, each click on a speaker adds it to the route.
    function click(e) {
      if (!picking) return;
      const r = ring.getBoundingClientRect(), g = JSON.parse(ring.dataset.geom || '{}'), px = e.clientX - r.left, py = e.clientY - r.top;
      const k = (g.spk || []).findIndex(([x, y]) => Math.hypot(x - px, y - py) < 14);
      if (k < 0 || picking.includes(k + 1)) return;
      picking.push(k + 1);
      if (picking.length === chans()) {
        const all = rows() || [], route = picking; picking = null;
        if (!all.length) all.push({time: 0, route}); else all[selected].route = route;
        setRows(all); return;
      }
      draw();
    }

    return {
      mount(holder) {
        ring = el('canvas', {id: 'fsRing', class: 'canvas lane', style: 'height: 340px; touch-action: none', role: 'img', 'aria-label': 'Speaker ring with the route and the input channels'});
        slider = el('input', {type: 'range', id: 'fsTime', min: 0, max: 1, step: .001, value: 0, 'aria-label': 'Time', oninput: () => { draw(); drawTimes(); say(); }});
        readout = el('span', {class: 'subtle'});
        times = el('canvas', {id: 'fsTimes', class: 'canvas lane', style: 'height: 130px', role: 'img', 'aria-label': 'Computed level of each input channel on every speaker over time'});
        out = el('canvas', {id: 'fsOut', class: 'canvas lane', style: 'height: 130px', role: 'img', 'aria-label': 'Measured level of each output speaker over time'});
        list = el('div', {id: 'fsRoutes'});
        which = el('select', {id: 'fsChan', 'aria-label': 'Input channel shown in the computed strip', onchange: () => drawTimes()});
        which.append(el('option', {value: '1', text: 'input channel 1'}));
        status = el('div', {id: 'fsStatus', role: 'status'});
        const draw1 = el('button', {type: 'button', id: 'fsDraw', text: 'Click speakers to draw the route', onclick: () => { picking = []; draw(); }});
        // Adds a route change at the viewed time, starting from the route before it.
        const add = el('button', {type: 'button', id: 'fsAdd', text: 'Add a route change here', onclick: () => {
          const all = rows() || [], t = Math.round(now() * 1000) / 1000, n = chans();
          if (!all.length) all.push({time: 0, route: Array.from({length: n}, (_, i) => i + 1)});
          if (t <= 0 || all.some(x => Math.abs(x.time - t) < .001)) return;
          const prev = [...all].reverse().find(x => x.time < t);
          all.push({time: t, route: [...prev.route]}); all.sort((a, b) => a.time - b.time);
          selected = all.findIndex(x => x.time === t); setRows(all); picking = [];
        }});
        const none = el('button', {type: 'button', id: 'fsNone', text: 'No snake (0)', onclick: () => { selected = 0; setRows([]); }});
        holder.append(el('h3', {text: 'Snake ring'}), ring, el('div', {class: 'controls'}, el('label', {text: 'Time '}), slider, readout),
          el('div', {class: 'controls'}, draw1, add, none), list, status,
          el('h3', {text: 'Speakers over time (computed before the render)'}), el('div', {class: 'controls'}, el('label', {text: 'Show '}), which), times,
          el('h3', {text: 'Speakers over time (measured after the render)'}), out,
          el('p', {class: 'subtle', text: 'The route is the snake list: entry 1, entry 2, … in order round the speakers. Each input channel starts on its own speaker and joins the route at the entry after its own number. ' +
            'A route change at a later time takes effect at the next speaker crossing. Mode 2 splits the route: odd entries carry channels 1, 3, 5… at ROTATION, even entries channels 2, 4, 6… at ROTATION2. ' +
            'The dots are the input channels, panned between their two current speakers; the halo is SMEAR (it reaches the ring neighbours of those speakers).'}));
        new ResizeObserver(() => { draw(); drawTimes(); drawOut(); }).observe(ring);
        ring.onpointerdown = click;
      },
      sourceLoaded() { measured = null; key = ''; picking = null; selected = 0; fillWhich(); redraw(); },
      update() { redraw(); },
      // After a render: RMS level per channel.
      rendered(data) {
        if (!data?.out) return;
        const wav = parseWave(data.out, false, true), cols = 300, frames = wav.pcm[0].length, per = Math.max(1, Math.floor(frames / cols));
        measured = {rate: wav.rate, per, rms: wav.pcm.map(ch => Array.from({length: cols}, (_, k) => { let a = 0, q = 0; for (let i = k * per; i < Math.min(frames, (k + 1) * per); i++, q++) a += ch[i] * ch[i]; return q ? Math.sqrt(a / q) : 0; }))};
        drawOut();
      },
      get model() { compute(); return m; }, get measured() { return measured; },
      gainsAt(t, ch) { compute(); return m ? Array.from(gains(m, at(m, t), ch)) : null; }
    };
  };
})();
