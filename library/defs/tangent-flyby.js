// TANGENT+ · Fly-by view (process-specific interface module, CDP.modules.tangentFlyby).
// The events of CDP's mixfile, computed before the render by TANGENT_MODEL (defs/tangent-model.js, a port of
// new/tangent.c that matches the engine's mixfile line for line, jitter included):
// A. Top view of the 8-speaker ring (speaker 1 at the top, clockwise, as MCHANPAN). Each event is a bead on the edge
//    between the two speakers CDP pans it between, at CDP's pan position; bead size = level. Sound 2 (TWOFILES) is a
//    blue ring around the bead. Grey beads: the extension CDP adds to reach the focus speaker at full level.
//    Click a speaker: focus (-f). Drag the far-end handle: maxangle (mode 1). Click the arrow: approach / recede (-r).
//    Click the mirror mark: right / left side (-l).
// B. Time strip: every event at its time (jitter included), height = level. Mode 2: the bar under it splits the steps
//    between the first two speakers and the rest; drag the divider for skew.
// Faults shown: TANGENT-003 (approaching TWOFILES: BAL does not lower sound 1), TANGENT-004 (mode 2 with no step between
// the first two speakers: CDP writes -nan levels and newmix multichan refuses the mixfile).
// Options: {process, staged(ctx)}.
(() => {
  const {el, surface, clamp, fmt} = CDP.util;
  const TAU = 2 * Math.PI, N = 8, ONE = '#ffb178', TWO = '#7fb8ff', EXT = '#8fa3a0';
  const spk = k => (k - 1) / N * TAU;   // speaker k at angle (1 at the top, clockwise)

  // MODULE: Fly-by. Shows the tangent path past the speakers with every event CDP will write.
  CDP.modules.tangentFlyby = function (ctx, opts) {
    const S = ctx.state, multi = opts.process === 'list' || opts.process === 'sequence', two = opts.process === 'twofiles';
    let ring, strip, readout, status, model = null, problem = '', hover = -1, drag = null, playT = null, playRaf = 0;
    const names = () => opts.staged(ctx);
    const labels = () => { const files = ctx.module('labelledSources')?.list() || [ctx.source]; return names().map((p, i) => files[i]?.name || p); };
    function params() {
      return {process: opts.process, mode: ctx.mode, dur: Number(S.dur), steps: Math.round(S.steps), maxangle: Number(S.maxangle), skew: Number(S.skew),
        dec: Number(S.dec), bal: Number(S.bal), foc: Math.round(S.foc), slow: Number(S.slow), recede: !!S.recede, left: !!S.left,
        jitter: t => ctx.curves?.lane('jitter') ? ctx.curves.valueAt('jitter', t) : 0, names: names()};
    }
    // TANGENT-004: floor(steps × (1 − skew)) = 0 gives no step between the first two speakers.
    function between(p) { return Math.floor((multi ? p.names.length : p.steps) * (1 - p.skew)); }
    // Recomputes the model and looks for settings that make CDP write invalid levels.
    function compute() {
      const p = params();
      problem = ctx.mode === 2 && between(p) < 1 ? 'No step lies between the first two speakers (steps × (1 − skew) < 1). CDP writes “-nan” levels and newmix multichan refuses the mixfile. Lower skew or add steps.' : '';
      try { model = Number.isFinite(p.dur) && p.dur > 0 && p.names.length ? TANGENT_MODEL.model(p) : null; } catch { model = null; }
    }
    const geom = (w, h) => ({cx: w / 2, cy: h / 2, R: Math.min(w, h) / 2 - 30});
    const spkXY = (g, k, r = g.R) => [g.cx + r * Math.sin(spk(k)), g.cy - r * Math.cos(spk(k))];
    function place(g, e) {   // bead on the edge l → r at CDP's pan position
      const [x1, y1] = spkXY(g, e.l), [x2, y2] = spkXY(g, e.r), t = clamp((e.pos + 1) / 2, 0, 1);
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    }
    const level = e => Math.hypot(e.lg, e.rg) || 0;
    function current() { if (playT == null || !model) return -1; let k = -1; model.events.forEach((e, i) => { if (e.time <= playT) k = i; }); return k; }
    // Far end of the path (mode 1 handle): the path event furthest from the focus.
    function farEnd() { const ev = model?.events.filter(e => e.part === 'path' && !e.second) || []; return S.recede ? ev.at(-1) : ev[0]; }

    // Top view: speakers, path, events and the handles for the parameters.
    function drawRing() {
      const s = surface(ring); if (!s) return; const {ctx: c, w, h} = s, g = geom(w, h);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#4f6e70'; c.beginPath(); for (let k = 1; k <= N + 1; k++) { const [x, y] = spkXY(g, ((k - 1) % N) + 1); k === 1 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      const speakers = () => { for (let k = 1; k <= N; k++) {   // drawn again over the beads, as outlined labels
        const [x, y] = spkXY(g, k), focus = k === Math.round(S.foc); c.beginPath(); c.arc(x, y, 11, 0, TAU);
        c.fillStyle = focus ? '#c98a4bcc' : '#2f4a4ccc'; c.fill(); c.strokeStyle = focus ? '#ffd0a0' : '#6f8e8a'; c.stroke(); c.fillStyle = '#e8efe7'; c.fillText(String(k), x, y + 4);
      } };
      speakers();
      c.fillStyle = '#9db5b0'; c.beginPath(); c.arc(g.cx, g.cy, 4, 0, TAU); c.fill(); c.fillText('listener', g.cx, g.cy + 16);
      if (!model) { ring.dataset.geom = JSON.stringify(g); return; }
      const ev = model.events, cur = current();
      // the path in event order (first sound only), then the beads
      c.strokeStyle = '#a4c7c044'; c.beginPath(); ev.filter(e => !e.second).forEach((e, i) => { const [x, y] = place(g, e); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      ev.forEach((e, i) => {
        const [x, y] = place(g, e), r = 2 + 7 * Math.min(1, level(e)), dim = cur >= 0 && i > cur;
        c.globalAlpha = dim ? .25 : 1;
        if (e.second) { c.strokeStyle = TWO; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.stroke(); c.lineWidth = 1; }
        else { c.fillStyle = e.part === 'path' ? ONE : EXT; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
        if (i === hover || i === cur) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 6, 0, TAU); c.stroke(); c.lineWidth = 1; }
        c.globalAlpha = 1;
      });
      speakers();
      if (multi) { c.fillStyle = '#e8efe7'; c.textAlign = 'start'; ev.filter(e => e.part === 'path').forEach(e => { const [x, y] = place(g, e); c.fillText(String(e.index + 1), x + 8, y - 6); }); c.textAlign = 'center'; }
      // direction arrow at the end of the path, mirror mark at the centre, maxangle handle (mode 1)
      const path = ev.filter(e => !e.second), a = place(g, path.at(-2) || path[0]), b = place(g, path.at(-1));
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), arrow = [b[0] + 14 * Math.cos(ang), b[1] + 14 * Math.sin(ang)];
      c.fillStyle = '#e8efe7'; c.beginPath(); c.moveTo(arrow[0] + 8 * Math.cos(ang), arrow[1] + 8 * Math.sin(ang));
      c.lineTo(arrow[0] + 8 * Math.cos(ang + 2.5), arrow[1] + 8 * Math.sin(ang + 2.5)); c.lineTo(arrow[0] + 8 * Math.cos(ang - 2.5), arrow[1] + 8 * Math.sin(ang - 2.5)); c.fill();
      c.fillText(S.recede ? 'recede' : 'approach', arrow[0], arrow[1] - 12);
      const mirror = [g.cx, g.cy - 40]; c.strokeStyle = '#9db5b0'; c.strokeRect(mirror[0] - 22, mirror[1] - 10, 44, 18); c.fillStyle = '#9db5b0'; c.fillText(S.left ? '◀ left' : 'right ▶', mirror[0], mirror[1] + 3);
      let handle = null;
      if (ctx.mode === 1 && farEnd()) { handle = place(g, farEnd()); c.strokeStyle = '#ffd54f'; c.lineWidth = 2; c.beginPath(); c.arc(handle[0], handle[1], 12, 0, TAU); c.stroke(); c.lineWidth = 1; }
      ring.dataset.geom = JSON.stringify({...g, arrow, mirror, handle});
    }

    // Time strip: the level of each event.
    function drawStrip() {
      const s = surface(strip); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const L = 40, Rm = 12, bar = ctx.mode === 2 ? 26 : 0, H = h - 22 - bar, T = Math.max(1e-6, Number(S.dur) || 1), x = t => L + clamp(t / T, 0, 1) * (w - L - Rm);
      c.strokeStyle = '#2f4a4c'; c.beginPath(); c.moveTo(L, H + 4); c.lineTo(w - Rm, H + 4); c.stroke();
      c.fillStyle = '#9db5b0'; c.font = '11px ui-monospace,monospace'; c.textAlign = 'start'; c.fillText('level', 2, 14); c.fillText('0 s', L, H + 18); c.textAlign = 'end'; c.fillText(fmt(T, 2) + ' s', w - Rm, H + 18);
      const cur = current();
      model?.events.forEach((e, i) => {
        const X = x(e.time) + (e.second ? 3 : 0), y = H + 4 - Math.min(1.2, level(e)) / 1.2 * (H - 10);
        c.strokeStyle = e.second ? TWO : e.part === 'path' ? ONE : EXT; c.lineWidth = i === hover ? 3 : 2; c.globalAlpha = cur >= 0 && i > cur ? .3 : 1;
        c.beginPath(); c.moveTo(X, H + 4); c.lineTo(X, y); c.stroke(); c.globalAlpha = 1; c.lineWidth = 1;
      });
      if (playT != null) { c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x(playT), 4); c.lineTo(x(playT), H + 4); c.stroke(); }
      let divider = null;
      if (bar) {   // mode 2: steps between the first two speakers | the rest (skew)
        const n = multi ? names().length : Math.round(S.steps), k = Math.max(0, between(params())), y0 = h - bar - 2, x0 = L, x1 = w - Rm, xs = x0 + (x1 - x0) * (1 - Number(S.skew));
        c.fillStyle = k < 1 ? '#e07a6a' : '#3d6b5a'; c.fillRect(x0, y0, (x1 - x0) * k / Math.max(1, n), bar - 6);
        c.fillStyle = '#2f4a4c'; c.fillRect(x0 + (x1 - x0) * k / Math.max(1, n), y0, (x1 - x0) * (1 - k / Math.max(1, n)), bar - 6);
        c.fillStyle = '#e8efe7'; c.textAlign = 'start'; c.fillText(k + ' of ' + n + ' steps between the first two speakers · skew ' + fmt(Number(S.skew), 3), x0 + 4, y0 + 13);
        c.strokeStyle = '#ffd54f'; c.lineWidth = 3; c.beginPath(); c.moveTo(xs, y0 - 3); c.lineTo(xs, y0 + bar - 3); c.stroke(); c.lineWidth = 1;
        divider = {x0, x1, y0, y1: y0 + bar};
      }
      strip.dataset.geom = JSON.stringify({L, Rm, T, divider});
    }

    // Status text, and the details of the event under the pointer.
    function say() {
      const ev = model?.events || [], path = ev.filter(e => e.part === 'path' && !e.second);
      status.textContent = problem || (model ? path.length + ' events on the path + ' + model.extension + ' extension events at full level, every ' + fmt(model.timestep, 3) + ' s. ' +
        (two && !S.recede ? 'When approaching, CDP does not lower sound 1 by bal (only sound 2 follows bal).' : '') : 'Load a mono sound to see the path.');
      status.classList.toggle('bad', !!problem);
      if (hover >= 0 && ev[hover]) {
        const e = ev[hover], lab = labels()[names().indexOf(e.name)] || e.name;
        readout.textContent = (e.part === 'path' ? 'event ' + (e.index + 1) : e.part + '-extension ' + (e.index + 1)) + ' · ' + lab + ' · ' + fmt(e.time, 3) + ' s · speakers ' + e.l + '–' + e.r +
          ' · gains ' + fmt(e.lg, 3) + ' / ' + fmt(e.rg, 3);
      } else readout.textContent = '';
    }
    function redraw() { compute(); drawRing(); drawStrip(); say(); }
    const set = (id, v) => { S[id] = v; ctx.touch?.(id); ctx.sync(); redraw(); };

    function ringPoint(e) { const r = ring.getBoundingClientRect(), g = JSON.parse(ring.dataset.geom || '{}'); return {x: e.clientX - r.left, y: e.clientY - r.top, g}; }
    // Index of the event within 14 px of the pointer.
    function nearest(p) {
      if (!model) return -1; let best = -1, d = 14;
      model.events.forEach((ev, i) => { const [x, y] = place(p.g, ev), dd = Math.hypot(x - p.x, y - p.y); if (dd < d) { d = dd; best = i; } });
      return best;
    }
    // Click on a speaker, the arrow or the side box changes a parameter; the yellow handle starts a drag.
    function ringDown(e) {
      const p = ringPoint(e), g = p.g; if (!g.R) return;
      const near = (q, r) => q && Math.hypot(q[0] - p.x, q[1] - p.y) < r;
      if (near(g.handle, 14)) { drag = 'maxangle'; ring.setPointerCapture(e.pointerId); return; }
      if (near(g.arrow, 16)) return set('recede', !S.recede);
      if (g.mirror && Math.abs(p.x - g.mirror[0]) < 24 && Math.abs(p.y - g.mirror[1]) < 12) return set('left', !S.left);
      for (let k = 1; k <= N; k++) if (near(spkXY(g, k), 13)) return set('foc', k);
    }
    // Drags the maximum angle, or marks the event under the pointer.
    function ringMove(e) {
      const p = ringPoint(e);
      if (drag === 'maxangle') {
        // angle at the listener between the focus speaker and the pointer, on the path's side (speaker 3 from the focus = 90°)
        const a = Math.atan2(p.x - p.g.cx, -(p.y - p.g.cy)), f = spk(Math.round(S.foc));
        let d = ((a - f) / TAU * 360 + 720) % 360; if (S.left) d = 360 - d;
        S.maxangle = clamp(Math.round(d), 90, 135); ctx.touch?.('maxangle'); ctx.sync(); redraw(); return;
      }
      const k = nearest(p); if (k !== hover) { hover = k; drawRing(); drawStrip(); say(); }
    }
    // Grabs the skew divider.
    function stripDown(e) {
      const r = strip.getBoundingClientRect(), g = JSON.parse(strip.dataset.geom || '{}'), y = e.clientY - r.top;
      if (g.divider && y >= g.divider.y0 - 4 && y <= g.divider.y1) { drag = 'skew'; strip.setPointerCapture(e.pointerId); stripMove(e); }
    }
    // Drags the skew, or marks the nearest event in time.
    function stripMove(e) {
      const r = strip.getBoundingClientRect(), g = JSON.parse(strip.dataset.geom || '{}'), x = e.clientX - r.left;
      if (drag === 'skew' && g.divider) { S.skew = Math.round(clamp(1 - (x - g.divider.x0) / (g.divider.x1 - g.divider.x0), 0, 1) * 1000) / 1000; ctx.touch?.('skew'); ctx.sync(); redraw(); return; }
      if (!model) return; const T = g.T, t = (x - g.L) / Math.max(1, r.width - g.L - g.Rm) * T;
      let best = -1, d = T * 0.02; model.events.forEach((ev, i) => { const dd = Math.abs(ev.time - t); if (dd < d) { d = dd; best = i; } });
      if (best !== hover) { hover = best; drawRing(); drawStrip(); say(); }
    }
    // Follows playback of the result.
    function wirePlay() {
      const out = document.getElementById('outAudio'); if (!out || out.dataset.tangent) return; out.dataset.tangent = '1';
      let last = 0;
      // One animation step, limited to about 30 redraws a second.
      const tick = ts => {
        if (out.paused) { playT = null; drawRing(); drawStrip(); playRaf = 0; return; }
        if (ts - last > 33) { playT = out.currentTime; drawRing(); drawStrip(); last = ts; }
        playRaf = requestAnimationFrame(tick);
      };
      out.addEventListener('play', () => { if (!playRaf) playRaf = requestAnimationFrame(tick); });
    }

    return {
      mount(holder) {
        ring = el('canvas', {id: 'tanRing', class: 'canvas lane', style: 'height: clamp(300px, 46vh, 440px)', role: 'img', 'aria-label': 'Top view of the eight speakers with the tangent path and its events'});
        strip = el('canvas', {id: 'tanStrip', class: 'canvas lane', style: 'height: 120px', role: 'img', 'aria-label': 'Events over time, height = level'});
        readout = el('output', {id: 'tanReadout'}); status = el('div', {id: 'tanStatus', class: 'subtle', role: 'status'});
        holder.append(el('h3', {text: 'Fly-by'}), ring, strip, readout, status,
          el('p', {class: 'subtle', text: 'Exact before the render: the beads are the events of CDP’s mixfile (tangent ' + opts.process + ', computed with CDP’s own steps and jitter). ' +
            'Each bead sits between the two speakers CDP pans it between; size = level. Orange: ' + (two ? 'sound 1, blue ring: sound 2 (bal)' : 'the sound') + '; grey: the extension CDP adds at full level. ' +
            'Click a speaker for the focus (-f), the arrow for approach / recede (-r), the box in the middle for the side (-l). ' +
            'Mode 1: drag the yellow ring at the far end for maxangle (CDP uses 91–134°). Mode 2: drag the yellow divider under the time strip for skew.'}));
        new ResizeObserver(redraw).observe(ring);
        ring.onpointerdown = ringDown; ring.onpointermove = ringMove; ring.onpointerup = ring.onpointercancel = () => { drag = null; };
        ring.onpointerleave = () => { if (!drag && hover >= 0) { hover = -1; drawRing(); drawStrip(); say(); } };
        strip.onpointerdown = stripDown; strip.onpointermove = stripMove; strip.onpointerup = strip.onpointercancel = () => { drag = null; };
      },
      sourceLoaded() { redraw(); },
      update() { redraw(); },
      rendered() { wirePlay(); },
      get model() { compute(); return model; }, problem: () => { compute(); return problem; }
    };
  };
})();
