// SPIN+ · Turntable view (process-specific interface module, CDP.modules.spinTurntable).
// The motion CDP computes, before the render, from SPIN_MODEL (defs/spin-model.js, a port of science/spin.c whose speaker
// levels and output length match the engine's render):
// A. Top view of the turntable, listener at the bottom. The bar joins the two image edges: edge 1 = the source's left
//    channel (green ring), edge 2 = its right channel (magenta ring). Dot size = the edge's level, dot colour = its Doppler shift
//    (warm = up, cool = down). QUAD: an inner bar (sound 1) and an outer bar (sound 2), turning together.
//    The output speakers that carry the image are drawn in front, with a meter of the level each edge sends them;
//    wide and bare-centre modes also show the whole output ring (top right) with the centre channel highlighted.
//    "Turn to draw rate": drag round the turntable; the turning speed is written into the RATE curve as it is recorded
//    (cycles per second, in real time from the shown time).
// B. Edge strip: the two edge positions over time (left at the top, right at the bottom), line colour = Doppler shift,
//    thickness = level. Move over it to show that moment on the turntable; the render's playback moves it too.
// Faults shown: SPIN-002 (Doppler scale from the signed largest rate value), SPIN-003 (stereo mode 1: front/rear swapped
// in the written pass), SPIN-004 (QUAD bare centre: sound 2's inner speakers use boost / 2), SPIN-005 (QUAD with buffer
// expansion 1: a stretch near the first buffer reload has wrong edge levels).
// Options: {quad}.
(() => {
  const {el, surface, clamp, fmt} = CDP.util;
  const TAU = 2 * Math.PI, ONE = '#8fe39f', TWO = '#e78fe0'   // edge colours (green, magenta), apart from the Doppler scale (blue … red);
  // Doppler shift (semitones) → colour: cool blue (down) … pale (none) … warm red (up), full at ±dmax.
  function shiftColour(st, dmax) {
    const k = clamp((st || 0) / Math.max(.01, dmax), -1, 1), a = Math.abs(k);
    const mix = (x, y) => Math.round(x + (y - x) * a);
    return k >= 0 ? `rgb(${mix(220, 255)},${mix(225, 110)},${mix(215, 70)})` : `rgb(${mix(220, 90)},${mix(225, 150)},${mix(215, 255)})`;
  }

  // MODULE: Spin turntable. Shows the rotating stereo image, records a hand-turned rotation and predicts levels and
  // Doppler.
  CDP.modules.spinTurntable = function (ctx, opts) {
    const S = ctx.state, quad = !!opts.quad;
    let table, strip, readout, status, drawBtn, model = null, flags = [], viewT = 0, playT = null, playRaf = 0, drawing = false, rec = null, key = '';

    const wide = () => (quad ? [1, 2] : [2, 3]).includes(ctx.mode), bare = () => quad ? ctx.mode === 2 : ctx.mode === 3;
    // The rate CDP reads: the breakpoint table the page writes (linear between rows), or the fixed value.
    function rateRows() {
      let table = null; try { table = ctx.command().tables['/rate.txt']; } catch { /* invalid settings: fall back to the lane */ }
      if (table) return table.trim().split(/\r?\n/).map(l => l.trim().split(/\s+/).map(Number)).filter(r => r.length >= 2 && r.every(Number.isFinite));
      return [[0, ctx.curves?.valueAt('rate', 0) ?? 1]];
    }
    // Rotation speed at time t, from the table CDP reads.
    function rateFn(rows) {
      return t => {
        if (rows.length === 1 || t <= rows[0][0]) return rows[0][1];
        for (let i = 1; i < rows.length; i++) if (t <= rows[i][0]) { const [t0, v0] = rows[i - 1], [t1, v1] = rows[i]; return t1 > t0 ? v0 + (v1 - v0) * (t - t0) / (t1 - t0) : v1; }
        return rows.at(-1)[1];
      };
    }
    function sources() { const list = quad ? ctx.module('labelledSources')?.list() || [] : [ctx.source]; return list.filter(Boolean); }
    function params() {
      const rows = rateRows(), files = sources(), rate = files[0]?.rate || 44100;
      return {rate: rateFn(rows), maxrate: Math.max(...rows.map(r => r[1])), minrate: Math.min(...rows.map(r => r[1])), rows,
        dopl: Number(S.dopl) || 0, boost: Number(S.boost) || 0, att: Number(S.att) || 0, cmn: Number(S.cmn) || 0, cmx: Number(S.cmx) || 0,
        wide: wide(), bare: bare(), quad, srate: rate, inframes: Math.max(0, ...files.map(f => Math.round(f.d * f.rate))), carry: !quad && ctx.mode === 1, step: .01};
    }
    // Recomputes the model when a parameter has changed and collects the faults that apply.
    function compute() {
      const p = params(), k = JSON.stringify([p.rows, p.dopl, p.boost, p.att, p.cmn, p.cmx, p.wide, p.bare, p.inframes, p.srate, ctx.mode]);
      if (k === key) return; key = k; flags = [];
      if (!p.inframes) { model = null; return; }
      model = SPIN_MODEL.model(p); model.p = p;
      if (p.dopl > 0 && p.maxrate <= 0) flags.push('The largest rate value is ' + fmt(p.maxrate, 3) + '. CDP divides DOPL by it, so the Doppler shift ignores the spin direction (' + (p.maxrate < 0 ? 'here: anticlockwise sounds like clockwise' : 'rate 0 gives no shift') + ').');
      else if (p.dopl > 0 && -p.minrate > p.maxrate) flags.push('The rate goes further negative (' + fmt(p.minrate, 3) + ') than positive (' + fmt(p.maxrate, 3) + '): CDP scales DOPL by the largest value, so the shift reaches ' + fmt(p.dopl * -p.minrate / p.maxrate, 2) + ' semitones, more than DOPL.');
      if (p.carry && p.boost > 0) {
        const clean = SPIN_MODEL.model({...p, carry: false}).frames;
        const i = model.frames.findIndex((f, k) => clean[k] && f.front !== clean[k].front);
        if (i >= 0) flags.push('With this rate and length, CDP’s written pass keeps the front/rear state left by its level-scan pass, so from ' + fmt(model.frames[i].t, 2) +
          ' s the boost goes to the edge passing behind and the edge in front is lowered (BOOST works the wrong way round). The view shows what CDP writes.');
      }
      if (quad && bare() && p.boost > 0) flags.push('Sound 2’s inner speakers use boost / 2, so the front edge is lowered there while boost < 2 (near the sides).');
      if (quad && Math.round(S.xbuf) === 1) flags.push('With buffer expansion 1, a stretch of the output near CDP’s first buffer reload (about 0.14 s for most sounds) has wrong edge levels. Buffer expansion 2 or more moves or removes it.');
    }
    const frameAt = t => { if (!model?.frames.length) return null; const f = model.frames; return f[clamp(Math.round(t / .01), 0, f.length - 1)]; };
    const level = g => SPIN_MODEL.level(g);
    // Speakers offset from the centre channel, as CDP numbers them (wrapping round the output ring).
    const offsets = () => !wide() ? [-1, 1] : quad ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
    const channel = off => { const n = Math.round(S.chns), c = Math.round(S.cntr); return ((c - 1 + off) % n + n) % n + 1; };
    const now = () => playT ?? viewT;

    // Top view: listener, speakers and the two sound edges on the turntable.
    function drawTable() {
      const s = surface(table); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * .44, R = Math.min(w * .36, h * .34), f = frameAt(now()), dmax = Math.max(.5, model?.p.dopl || 0);
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      // listener and the speakers in front (left … right as seen by the listener)
      const offs = offsets(), sy = cy + R + 34, sx = k => cx + (offs.length === 2 ? (k ? 1 : -1) * R * 1.05 : (k - (offs.length - 1) / 2) * R * 2.1 / (offs.length - 1));
      c.fillStyle = '#9db5b0'; c.fillText('listener (front)', cx, h - 6);
      c.strokeStyle = '#4f6e70'; c.setLineDash([3, 4]); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); if (quad) { c.beginPath(); c.arc(cx, cy, R * .6, 0, TAU); c.stroke(); } c.setLineDash([]);
      offs.forEach((off, k) => {
        const x = sx(k), centre = off === 0;
        c.fillStyle = centre ? '#c98a4bcc' : '#2f4a4ccc'; c.strokeStyle = centre ? '#ffd0a0' : '#6f8e8a';
        c.beginPath(); c.rect(x - 11, sy - 9, 22, 18); c.fill(); c.stroke();
        c.fillStyle = '#e8efe7'; c.fillText(wide() ? String(channel(off)) : off < 0 ? 'L' : 'R', x, sy + 4);
        if (!f) return;   // meter: what each edge sends to this speaker (summed over the sounds)
        const g1 = f.sounds.reduce((a, s) => a + s.e1[off + 2], 0), g2 = f.sounds.reduce((a, s) => a + s.e2[off + 2], 0), top = sy - 14, H = 40;
        c.fillStyle = ONE; c.fillRect(x - 8, top - Math.min(1, g1 / 2) * H, 7, Math.min(1, g1 / 2) * H);
        c.fillStyle = TWO; c.fillRect(x + 1, top - Math.min(1, g2 / 2) * H, 7, Math.min(1, g2 / 2) * H);
      });
      // the output ring (wide and bare modes): all channels, the used ones lit, the centre highlighted
      if (wide()) {
        const n = Math.round(S.chns), rx = w - 46, ry = 46, rr = 30, used = new Set(offs.map(channel));
        c.strokeStyle = '#4f6e70'; c.beginPath(); c.arc(rx, ry, rr, 0, TAU); c.stroke();
        for (let k = 1; k <= n; k++) {
          const a = (k - 1) / n * TAU, x = rx + rr * Math.sin(a), y = ry - rr * Math.cos(a);
          c.fillStyle = k === Math.round(S.cntr) ? '#ffd0a0' : used.has(k) ? '#a4c7c0' : '#2f4a4c'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill();
        }
        c.fillStyle = '#9db5b0'; c.fillText(n + ' ch', rx, ry + 4);
      }
      if (!f) { table.dataset.geom = JSON.stringify({cx, cy, R}); return; }
      // the bars: edge 1 at angle θ = 2π·phase (x = −cos θ); depth from CDP's front/rear state (front = towards the listener)
      const th = f.phase * TAU, dx = -Math.cos(th), dy = Math.abs(Math.sin(th)) * f.front;
      f.sounds.forEach((snd, i) => {
        const r = quad && i === 0 ? R * .6 : R, p1 = [cx + dx * r, cy + dy * r], p2 = [cx - dx * r, cy - dy * r];
        c.strokeStyle = '#a4c7c0'; c.lineWidth = quad ? 3 - i : 3; c.beginPath(); c.moveTo(...p1); c.lineTo(...p2); c.stroke(); c.lineWidth = 1;
        [[p2, snd.e2, f.st2, TWO], [p1, snd.e1, f.st1, ONE]].forEach(([p, g, st, ring]) => {
          const size = 4 + 9 * Math.min(2, level(g)) / 2;
          c.fillStyle = shiftColour(st, dmax); c.beginPath(); c.arc(p[0], p[1], size, 0, TAU); c.fill();
          c.strokeStyle = ring; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], size + 2, 0, TAU); c.stroke(); c.lineWidth = 1;
          c.fillStyle = '#172e31'; c.fillText(ring === ONE ? '1' : '2', p[0], p[1] + 4);
        });
      });
      c.fillStyle = '#e8efe7'; c.textAlign = 'start';
      c.fillText(fmt(now(), 2) + ' s · rate ' + fmt(f.rate, 3) + ' c/s · ' + (f.front > 0 ? 'edge 1' : 'edge 2') + ' in front', 8, 16);
      c.fillText('Doppler: edge 1 ' + fmt(f.st1, 2) + ' st, edge 2 ' + fmt(f.st2, 2) + ' st', 8, 30);
      if (drawing) { c.fillStyle = '#ffd54f'; c.fillText(rec ? 'recording rate… ' + fmt(rec.t, 2) + ' s' : 'drag round the turntable to draw the rate', 8, 44); }
      table.dataset.geom = JSON.stringify({cx, cy, R, th, front: f.front});
    }

    // Time strip: the level of each side.
    function drawStrip() {
      const s = surface(strip); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const L = 40, Rm = 12, top = 10, H = h - 32, T = Math.max(.01, model?.length || ctx.source?.d || 1), x = t => L + clamp(t / T, 0, 1) * (w - L - Rm), y = pos => top + (pos + 1) / 2 * H;
      c.fillStyle = '#9db5b0'; c.font = '11px ui-monospace,monospace'; c.textAlign = 'start'; c.fillText('L', 4, top + 8); c.fillText('R', 4, top + H); c.fillText('0 s', L, h - 6);
      c.textAlign = 'end'; c.fillText(fmt(T, 2) + ' s', w - Rm, h - 6);
      c.strokeStyle = '#2f4a4c'; c.beginPath(); c.moveTo(L, y(0)); c.lineTo(w - Rm, y(0)); c.stroke();
      if (model) {
        const dmax = Math.max(.5, model.p.dopl), every = Math.max(1, Math.floor(model.frames.length / (w - L - Rm)));
        for (const edge of [2, 1]) for (let i = every; i < model.frames.length; i += every) {   // front edge drawn last
          const a = model.frames[i - every], b = model.frames[i], sign = edge === 1 ? 1 : -1, g = b.sounds.reduce((m, snd) => Math.max(m, level(edge === 1 ? snd.e1 : snd.e2)), 0);
          const wd = .8 + 3.5 * Math.min(2, g) / 2;   // edge colour as an outline, Doppler colour inside
          c.beginPath(); c.moveTo(x(a.t), y(sign * a.pos)); c.lineTo(x(b.t), y(sign * b.pos));
          c.strokeStyle = edge === 1 ? ONE : TWO; c.lineWidth = wd + 2.5; c.stroke();
          c.strokeStyle = shiftColour(edge === 1 ? b.st1 : b.st2, dmax); c.lineWidth = wd; c.stroke();
        }
        c.lineWidth = 1;
        const f0 = model.frames[0];   // edge labels at the start
        c.textAlign = 'start'; c.fillStyle = ONE; c.fillText('1', L - 12, y(f0.pos) + 4); c.fillStyle = TWO; c.fillText('2', L - 12, y(-f0.pos) + 4);
      }
      c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x(now()), top); c.lineTo(x(now()), top + H); c.stroke();
      strip.dataset.geom = JSON.stringify({L, Rm, T});
    }

    // Status text and fault warnings.
    function say() {
      status.replaceChildren(...(model ? [] : [el('p', {text: quad ? 'Load two stereo sounds to see the motion.' : 'Load a stereo sound to see the motion.'})]),
        ...flags.map(text => el('p', {class: 'fault', text, style: 'color:#ffb4a8'})));
      readout.textContent = model ? 'Output ' + fmt(model.length, 3) + ' s (CDP runs until both Doppler read positions reach the end). Largest rate value ' + fmt(model.p.maxrate, 3) +
        ' c/s: Doppler scale = DOPL / that value.' : '';
    }
    function redraw() { compute(); drawTable(); drawStrip(); say(); }

    // "Turn to draw rate": the bar follows the pointer; every 0.1 s of real time the turning speed becomes a rate point.
    function angle(e) { const r = table.getBoundingClientRect(), g = JSON.parse(table.dataset.geom || '{}'); return Math.atan2(-(e.clientY - r.top - g.cy), -(e.clientX - r.left - g.cx)); }
    // While recording: turns the drawn angle into a rotation speed every 0.1 s.
    function recordTick() {
      if (!rec) return;
      const t = rec.t0 + (performance.now() - rec.start) / 1000, end = ctx.curves?.duration ?? model?.length ?? 1;
      if (t >= rec.next) {
        let d = rec.angle - rec.lastAngle; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;   // unwrap
        rec.turn += d; rec.lastAngle = rec.angle;
        const dt = t - rec.lastT; rec.points.push([Math.round(rec.next * 1000) / 1000, clamp(Math.round(rec.turn / TAU / dt * 1000) / 1000, -100, 100)]);
        rec.turn = 0; rec.lastT = t; rec.next += .1;
      }
      rec.t = t; viewT = Math.min(t, end); drawTable(); drawStrip();
      if (t >= end) finishRecord(); else requestAnimationFrame(recordTick);
    }
    // Ends the recording and writes the speeds as timepoints.
    function finishRecord() {
      if (!rec) return; const r = rec; rec = null;
      if (r.points.length) writeRate(r.t0, r.points);
      drawTable();
    }
    // Replace the RATE curve between the recording's start and end with the recorded points; keep the rest.
    function writeRate(t0, pts) {
      const p = CDP.page.preset(), lane = p.automation.parameters.rate, t1 = pts.at(-1)[0];
      const old = lane.curve && lane.points.length ? lane.points : [[0, lane.value]];
      const before = old.filter(([t]) => t < t0), after = old.filter(([t]) => t > t1 + 1e-9);
      if (before.length && pts[0][0] - before.at(-1)[0] < 1e-6) pts = pts.slice(1);
      let points = [...before, ...pts, ...after];
      if (points[0][0] !== 0) points = [[0, points[0][1]], ...points];
      points = points.filter((pt, i) => i === 0 || pt[0] > points[i - 1][0]);
      Object.assign(lane, {curve: true, points});
      CDP.page.restore(p); key = ''; redraw();
    }
    // Starts a recording at the viewed time.
    function tableDown(e) {
      if (!drawing || !model) return;
      table.setPointerCapture(e.pointerId);
      const a = angle(e);
      rec = {t0: Math.round(viewT * 10) / 10, start: performance.now(), next: Math.round(viewT * 10) / 10 + .1, lastT: Math.round(viewT * 10) / 10, angle: a, lastAngle: a, turn: 0, points: [], t: viewT};
      requestAnimationFrame(recordTick);
    }
    function tableMove(e) { if (rec) rec.angle = angle(e); }
    // Moving over the strip changes the viewed time.
    function stripMove(e) {
      if (rec || playT != null) return;
      const r = strip.getBoundingClientRect(), g = JSON.parse(strip.dataset.geom || '{}');
      viewT = clamp((e.clientX - r.left - g.L) / Math.max(1, r.width - g.L - g.Rm), 0, 1) * g.T; drawTable(); drawStrip();
    }
    // Follows playback of the result.
    function wirePlay() {
      const out = document.getElementById('outAudio'); if (!out || out.dataset.spin) return; out.dataset.spin = '1';
      let last = 0;
      // One animation step, limited to about 30 redraws a second.
      const tick = ts => {
        if (out.paused) { playT = null; drawTable(); drawStrip(); playRaf = 0; return; }
        if (ts - last > 33) { playT = out.currentTime; drawTable(); drawStrip(); last = ts; }
        playRaf = requestAnimationFrame(tick);
      };
      out.addEventListener('play', () => { if (!playRaf) playRaf = requestAnimationFrame(tick); });
    }

    return {
      mount(holder) {
        table = el('canvas', {id: 'spinTable', class: 'canvas lane', style: 'height: clamp(300px, 44vh, 420px); touch-action: none', role: 'img',
          'aria-label': 'Top view of the turning stereo image, with the output speakers in front'});
        strip = el('canvas', {id: 'spinStrip', class: 'canvas lane', style: 'height: 130px', role: 'img', 'aria-label': 'Edge positions over time; colour = Doppler shift, thickness = level'});
        drawBtn = el('button', {type: 'button', id: 'spinDraw', text: 'Turn to draw rate', 'aria-pressed': 'false', onclick: () => {
          drawing = !drawing; drawBtn.setAttribute('aria-pressed', String(drawing)); drawBtn.textContent = drawing ? 'Stop drawing' : 'Turn to draw rate'; drawTable();
        }});
        readout = el('output', {id: 'spinReadout'}); status = el('div', {id: 'spinStatus', role: 'status'});
        holder.append(el('h3', {text: 'Turntable'}), table, el('div', {class: 'controls'}, drawBtn), strip, readout, status,
          el('p', {class: 'subtle', text: 'Exact before the render: positions, levels, Doppler shift and output length follow science/spin.c (checked against the engine’s render). ' +
            'Green ring and outline: edge 1 (the source’s left channel); magenta: edge 2 (right). Dot size and line thickness = level; dot and line colour = Doppler shift (red up, blue down, pale none). ' +
            (quad ? 'Inner bar: sound 1 (channels CNTR ± 1), outer bar: sound 2 (CNTR ± 2). ' : '') +
            'The meters over the speakers show what each edge sends there. Move over the strip to see a moment; playback moves it too. ' +
            '“Turn to draw rate”: drag round the turntable, the speed you turn becomes the RATE curve from the shown time (anticlockwise = negative).'}));
        new ResizeObserver(() => { drawTable(); drawStrip(); }).observe(table);
        table.onpointerdown = tableDown; table.onpointermove = tableMove; table.onpointerup = table.onpointercancel = () => finishRecord();
        strip.onpointermove = stripMove;
      },
      sourceLoaded() { key = ''; redraw(); },
      update() { redraw(); },
      rendered() { wirePlay(); },
      get model() { compute(); return model; }, flags: () => { compute(); return flags.slice(); },
      writeRate, at: t => { viewT = t; drawTable(); drawStrip(); return frameAt(t); }
    };
  };
})();
