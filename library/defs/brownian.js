// BROWNIAN MOTION · definition for cdp-lib
// CDP: brownian motion 1 fi fo chans dur att dec plo phi pstart sstart step sstep tick seed [-aarange] [-mminamp] [-saslope] [-ddslope] [-l]
//      brownian motion 2 fi fo chans dur plo phi pstart sstart step sstep tick seed [-aarange] [-mminamp] [-l]
// Source: CDP8 dev/science/brownian.c. Design: archive/working-papers/design-notes/brownian-design.md.
// Facts used by the editor (brownian.c, do_brownian and the get_* functions):
//   One event at time 0, then after each event: pitch step (get_next_pitch), level step if arange > 0 (get_gain),
//   position step if chans > 1 (get_position), time step (get_timestep). Each step draws one random number,
//   drand48() = rand()/RAND_MAX in CDP's own sfsys (osbind.c), seeded by srand(seed) at the start of both passes.
//   Every time-varying value is read at the event's time, before the event is written.
//   Pitch: step = r·step, quantised to 1/8 semitone; the SAME r picks the direction, weighted by the place in the range
//   (BROWNIAN-002); a step that leaves plo..phi is reflected. Space: step = (2r−1)·sstep quantised to 1/32; wraps
//   round the circle, reflects at the ends of a line. Level: (2r−1)·arange dB quantised to 0.5 dB, bounced below 0 dB,
//   off −minamp, or the stream stops at −96 dB. Time: r·2·tick quantised to 10 ms, at least 10 ms.
//   Mode 1 reads the whole input as ONE waveform cycle at the event's pitch (att + dec long); mode 2 plays the whole
//   input transposed by (pitch − pstart).
// The interface module `brownian` (process-specific) computes the walk exactly (the engine's rand() is musl's 64-bit
// LCG) and shows it in three linked views: the speaker ring, the pitch corridor and the level lane, plus a seed
// gallery. Mode 1 can take a region of a longer file as the cycle through CDP's `sfedit zcut 1` (CDP.cyclePicker).
(() => {
  const {el, clamp, fmt, surface} = CDP.util;
  const TAU = 2 * Math.PI;
  const lround = x => x >= 0 ? Math.floor(x + .5) : -Math.floor(-x + .5);
  // CDP's drand48 (osbind.c) = rand() / RAND_MAX; rand() of the engine's C library (musl): 64-bit LCG, srand(s) sets s − 1.
  function rng(seed) {
    let s = BigInt.asUintN(64, BigInt(seed) - 1n);
    return () => { s = BigInt.asUintN(64, 6364136223846793005n * s + 1n); return Number(s >> 33n) / 2147483647; };
  }
  // The walk, as do_brownian writes it. V(id, t): value of a parameter at time t. Returns the events and why it ended.
  function walk(o, V, limit = 50000) {
    const r = rng(o.seed), ev = [], N = o.chans, line = o.linear || N < 3;
    let t = 0, p = o.pstart, g = 1, pos = N > 1 ? o.sstart - 1 : 0, end = {why: 'dur'};
    while (t < o.dur) {
      if (ev.length >= limit) { end = {why: 'limit'}; break; }
      const lo = V('plo', t), hi = V('phi', t), step = V('step', t);
      ev.push({t, p, g, pos, len: o.mode === 1 ? lround(V('att', t) * o.rate) + lround(V('dec', t) * o.rate) : Math.ceil(o.insams / Math.pow(2, (p - o.pstart) / 12))});
      const range = hi - lo;
      if (range <= step) { end = {why: 'range', t, lo, hi, step}; break; }
      const rp = (p - lo) / range;
      let bot, rr; if (rp <= .5) { bot = -2 * rp; rr = -bot + 1; } else { bot = -1; rr = 1 + 2 * (1 - rp); }
      const rv = r(), dir = rv * rr + bot < 0 ? -1 : 1;
      let ps = lround(rv * step / .125) * .125 * dir, np = p + ps;
      if (np < lo || np > hi) { ps = -ps; np = p + ps; }
      p = np;
      const arange = V('arange', t);
      if (arange > 0) {
        const a = lround((r() * 2 - 1) * arange / .5) * .5, od = -20 * Math.log10(1 / g), minamp = V('minamp', t);
        let db = od + a; if (db >= 0) db = od - a;
        if (minamp <= 0) { if (db <= -96) { end = {why: 'silent', t}; break; } }
        else if (db <= -minamp) { db = od - a; if (db >= 0) db = null; }
        g = db === null ? 1 : 1 / Math.pow(10, -db / 20);
      }
      if (N > 1) {
        const s = lround((r() * 2 - 1) * V('sstep', t) / .03125) * .03125; pos += s;
        if (line) { if (pos < 0) pos += 2 * s; else if (pos >= N - 1) pos -= 2 * s; }
        else { if (pos < 0) pos += N; else if (pos >= N) pos -= N; }
      }
      t += Math.max(1, lround(r() * 2 * V('tick', t) / .01)) * .01;
    }
    return {events: ev, end};
  }
  window.BROWNIAN_MODEL = walk;
  const midiHue = (m, lo, hi) => 250 - 250 * clamp((m - lo) / Math.max(1e-9, hi - lo), 0, 1);   // low blue → high red
  const posHue = (pos, N) => (pos / Math.max(1, N)) * 360;
  // BROWNIAN-006: in a line the walk can leave the low end (negative position). CDP then writes into the channels of
  // the previous frames: the event is heard at the position modulo N, as on a circle (N–1 pairs speakers N and 1).
  const heard = (pos, N) => ((pos % N) + N) % N;

  // MODULE: Brownian editor. Predicts every event of the walk for the current seed, draws speaker ring, pitch
  // corridor and level, and writes drags back to the parameters.
  CDP.modules.brownian = function (ctx) {
    const S = ctx.state, P = 'br', q = id => document.getElementById(P + id);
    let src = 0, display = 'Time', model = {events: [], end: {why: 'dur'}}, sig = '', playT = null, playRaf = 0, drag = null, hover = -1;
    let galleryTimer = 0, gallerySig = '';
    const pick = CDP.cyclePicker(ctx, {prefix: 'brc'});
    // Value of a parameter at time t: from its lane when there is one, otherwise from the fixed field or CDP's
    // fallback.
    const V = (id, t) => {
      if (id === 'att' || id === 'dec' || id === 'arange' || id === 'minamp') { if (!ctx.curves?.lane(id)) return id === 'att' ? .02 : id === 'dec' ? .5 : 0; }
      return ctx.curves.valueAt(id, t);
    };
    const N = () => clamp(Math.round(S.chans || 8), 1, 16);
    const linear = () => !!S.linear || N() < 3;
    const dur = () => ctx.duration || 20;
    const opts = (seed = S.seed) => ({mode: ctx.mode, chans: N(), linear: linear(), dur: dur(), seed: Math.round(seed ?? 1), pstart: Number(S.pstart ?? 60), sstart: Number(S.sstart ?? 1),
      rate: ctx.source?.rate || 48000, insams: ctx.mode === 2 ? Math.round((ctx.source?.d || 1) * (ctx.source?.rate || 48000)) : 0});
    // Recomputes the walk only when an option or a curve has changed; sig is the signature of the last inputs.
    function compute() {
      if (!ctx.curves) return;
      const o = opts(), s = JSON.stringify([o, ctx.curves.snapshot().parameters]);
      if (s === sig) return; sig = s; model = walk(o, V);
    }
    // Vertical range of the pitch view: the corridor limits sampled over the duration, plus all events, with one
    // semitone of margin.
    const pitchBounds = () => {
      let lo = Infinity, hi = -Infinity, T = dur();
      for (let i = 0; i <= 100; i++) { const t = T * i / 100; lo = Math.min(lo, V('plo', t)); hi = Math.max(hi, V('phi', t)); }
      for (const e of model.events) { lo = Math.min(lo, e.p); hi = Math.max(hi, e.p); }
      return [Math.floor(lo - 1), Math.ceil(hi + 1)];
    };
    const evEnd = e => e.t + e.len / (ctx.source?.rate || 48000);
    const current = () => { if (playT === null) return -1; let k = -1; for (let i = 0; i < model.events.length && model.events[i].t <= playT; i++) k = i; return k; };

    // ---- A. space view: the speaker ring (line with -l), time running inward
    // A line: speakers 1…N from the left; the strip right of speaker N is where events off the line are heard (BROWNIAN-006).
    const lineX = (p, n, w) => 30 + (n > 1 ? p / (n - .5) : .5) * (w - 60);
    function ringGeom(w, h) { return {cx: w / 2, cy: h / 2, R: Math.min(w, h) / 2 - 24}; }
    const spk = (k, n) => (k - 1) / n * TAU;   // speaker k (1…N): 1 at the top, clockwise (as MCHANPAN and TRANSIT)
    function placeOf(e, i, travelled, g, w, h) {
      const n = N(), T = dur();
      if (linear()) { const x = lineX(heard(e.pos, n), n, w), y = 34 + (e.t / T) * (h - 50); return [x, y]; }
      const r = display === 'Flat' ? g.R : display === 'Spiral' ? g.R * Math.max(.3, 1 - .08 * travelled[i] / n) : g.R * (1 - .7 * e.t / T);
      const a = e.pos / n * TAU; return [g.cx + r * Math.sin(a), g.cy - r * Math.cos(a)];
    }
    // Speaker ring: the walk between the output channels. In a linear layout the ring becomes a row. Hidden with one
    // channel.
    function drawRing() {
      const box = q('ringBox'); box.hidden = N() < 2; if (box.hidden) return;
      const s = surface(q('ring')); if (!s) return; const {ctx: c, w, h} = s, n = N(), g = ringGeom(w, h), ev = model.events, [lo, hi] = pitchBounds();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      const travelled = []; let acc = 0; ev.forEach((e, i) => { if (i) { let d = Math.abs(e.pos - ev[i - 1].pos); if (!linear()) d = Math.min(d, n - d); acc += d; } travelled.push(acc); });
      if (linear()) {
        c.strokeStyle = '#4f6e70'; c.beginPath(); c.moveTo(30, 20); c.lineTo(w - 30, 20); c.stroke();
        for (let k = 1; k <= n; k++) { const x = lineX(k - 1, n, w); c.beginPath(); c.arc(x, 20, 10, 0, TAU); c.fillStyle = '#2f4a4c'; c.fill(); c.fillStyle = '#9db5b0'; c.fillText(String(k), x, 24); }
        c.textAlign = 'start'; c.fillStyle = '#9db5b0'; c.fillText('time ↓', 4, h - 6);
        if (ev.some(e => e.pos < 0)) { const x = lineX(n - 1, n, w); c.fillStyle = '#e07a6a22'; c.fillRect(x + 11, 32, w - x - 11, h - 32); c.fillStyle = '#e07a6a'; c.fillText('→ 1', x + 14, 24); }
      } else {
        c.strokeStyle = '#4f6e70'; c.beginPath(); c.arc(g.cx, g.cy, g.R, 0, TAU); c.stroke();
        if (display !== 'Flat') { c.setLineDash([3, 4]); c.strokeStyle = '#2f4a4c'; c.beginPath(); c.arc(g.cx, g.cy, g.R * .3, 0, TAU); c.stroke(); c.setLineDash([]); }
        for (let k = 1; k <= n; k++) { const a = spk(k, n), x = g.cx + g.R * Math.sin(a), y = g.cy - g.R * Math.cos(a); c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fillStyle = '#2f4a4c'; c.fill(); c.fillStyle = '#9db5b0'; c.fillText(String(k), x, y + 4); }
        c.textAlign = 'start';
        // SSTART marker and the SSTEP arc (largest first step either way)
        const a0 = (Number(S.sstart) - 1) / n * TAU, sw = V('sstep', 0) / n * TAU;
        c.strokeStyle = '#ffb17888'; c.lineWidth = 6; c.beginPath(); c.arc(g.cx, g.cy, g.R + 14, a0 - sw - Math.PI / 2, a0 + sw - Math.PI / 2); c.stroke(); c.lineWidth = 1;
        for (const [a, col, r] of [[a0, '#ffb178', 7], [a0 + sw, '#ffb178aa', 5]]) { c.beginPath(); c.arc(g.cx + (g.R + 14) * Math.sin(a), g.cy - (g.R + 14) * Math.cos(a), r, 0, TAU); c.fillStyle = col; c.fill(); }
      }
      const cur = current(), shown = cur >= 0 ? cur + 1 : ev.length, pts = ev.slice(0, shown).map((e, i) => placeOf(e, i, travelled, g, w, h));
      c.strokeStyle = '#a4c7c033'; c.beginPath();
      pts.forEach((p, i) => { const jump = i && Math.abs(heard(ev[i].pos, n) - heard(ev[i - 1].pos, n)) > n / 2; i && !jump ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke();
      pts.forEach((p, i) => { const e = ev[i]; c.beginPath(); c.arc(p[0], p[1], 1.5 + 3.5 * e.g, 0, TAU); c.fillStyle = 'hsla(' + midiHue(e.p, lo, hi) + ',75%,60%,' + (i === hover ? 1 : .8) + ')'; c.fill(); if (e.pos < 0) { c.strokeStyle = '#e07a6a'; c.stroke(); } });
      const k = cur >= 0 ? cur : hover; if (k >= 0 && pts[k]) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(pts[k][0], pts[k][1], 9, 0, TAU); c.stroke(); c.lineWidth = 1; }
      q('ring').dataset.geom = JSON.stringify(g);
    }
    // Pointer on the ring: drag the start marker to set the first position, or its step handle to set the step size.
    function wireRing(cv) {
      const at = e => { const r = cv.getBoundingClientRect(), g = JSON.parse(cv.dataset.geom || '{}'); return {x: e.clientX - r.left - g.cx, y: e.clientY - r.top - g.cy, g}; };
      const angle = p => ((Math.atan2(p.x, -p.y) / TAU) % 1 + 1) % 1 * N();   // position 0…N in speaker steps
      cv.onpointerdown = e => {
        if (linear() || !cv.dataset.geom) return; const p = at(e), n = N(), rr = Math.hypot(p.x, p.y);
        if (Math.abs(rr - (p.g.R + 14)) > 12) return;
        const a0 = Number(S.sstart) - 1, sw = V('sstep', 0), pos = angle(p);
        const d = (a, b) => { const x = Math.abs(a - b) % n; return Math.min(x, n - x); };
        drag = d(pos, a0 + sw) < d(pos, a0) && d(pos, a0 + sw) < .4 ? 'sstep' : 'sstart';
        if (drag === 'sstep' && ctx.curves.lane('sstep').curve) { drag = null; return; }
        cv.setPointerCapture(e.pointerId); cv.onpointermove(e);
      };
      // Hover shows the nearest event. A drag writes the start position or the spatial step.
      cv.onpointermove = e => {
        if (!drag) { hover = nearestOnRing(cv, e); drawRing(); readout(hover); return; }
        const pos = angle(at(e)), n = N();
        if (drag === 'sstart') { S.sstart = Math.round(clamp(pos + 1, 1, n + .999) * 100) / 100; if (S.sstart >= n + 1) S.sstart = n; ctx.sync(); }
        else { const lane = ctx.curves.lane('sstep'); let d = (pos - (Number(S.sstart) - 1) + n) % n; if (d > n / 2) d = 0; lane.value = Math.round(clamp(d, 0, 1) * 1000) / 1000; ctx.curves.sync(); ctx.curves.redraw(); }
        ctx.markChanged(); ctx.update();
      };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; };
      cv.onpointerleave = () => { if (!drag) { hover = -1; drawRing(); drawPitch(); } };
    }
    // Index of the event drawn within 8 px of the pointer, or -1.
    function nearestOnRing(cv, e) {
      const s = cv.getBoundingClientRect(), w = cv.clientWidth, h = cv.clientHeight, g = ringGeom(w, h), ev = model.events, n = N();
      const travelled = []; let acc = 0; ev.forEach((x, i) => { if (i) { let d = Math.abs(x.pos - ev[i - 1].pos); if (!linear()) d = Math.min(d, n - d); acc += d; } travelled.push(acc); });
      let best = -1, bd = 8; ev.forEach((x, i) => { const [px, py] = placeOf(x, i, travelled, g, w, h), d = Math.hypot(px - (e.clientX - s.left), py - (e.clientY - s.top)); if (d < bd) { bd = d; best = i; } });
      return best;
    }

    // ---- B. pitch view: the corridor (plo, phi), the events, pstart; C. level lane
    function pitchGeom(w, h) { const [lo, hi] = pitchBounds(); return {L: 34, W: w - 40, T: dur(), lo, hi, H: h - 22}; }
    const PX = (g, t) => g.L + t / g.T * g.W, PY = (g, m) => 6 + (g.hi - m) / (g.hi - g.lo) * (g.H - 6);
    // Pitch view: the corridor between the two pitch limits, the grid in semitones and the predicted events.
    function drawPitch() {
      const s = surface(q('pitch')); if (!s) return; const {ctx: c, w, h} = s, g = pitchGeom(w, h), ev = model.events, n = N();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      const stepM = g.hi - g.lo > 30 ? 12 : g.hi - g.lo > 12 ? 6 : 2;
      for (let m = Math.ceil(g.lo / stepM) * stepM; m <= g.hi; m += stepM) { c.strokeStyle = '#2f4a4c'; c.beginPath(); c.moveTo(g.L, PY(g, m)); c.lineTo(w, PY(g, m)); c.stroke(); c.fillText(String(m), 4, PY(g, m) + 3); }
      // corridor
      const top = [], bot = []; for (let x = 0; x <= g.W; x += 3) { const t = x / g.W * g.T; top.push([g.L + x, PY(g, V('phi', t))]); bot.push([g.L + x, PY(g, V('plo', t))]); }
      c.fillStyle = '#7fd1c714'; c.beginPath(); top.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); bot.slice().reverse().forEach(([x, y]) => c.lineTo(x, y)); c.fill();
      for (const [list, id] of [[top, 'phi'], [bot, 'plo']]) {
        c.strokeStyle = drag?.id === id ? '#ffffff' : '#7fd1c7'; c.lineWidth = 2; c.beginPath(); list.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.lineWidth = 1;
        const lane = ctx.curves.lane(id); if (lane.curve) for (const p of lane.points) { c.beginPath(); c.arc(PX(g, p.t), PY(g, p.v), 4, 0, TAU); c.fillStyle = '#7fd1c7'; c.fill(); }
        c.fillStyle = '#7fd1c7'; c.fillText(id, w - 26, list.at(-1)[1] + (id === 'phi' ? -4 : 12));
      }
      // events: bar = event length, colour = position among the speakers
      const cur = current(), R = ctx.source?.rate || 48000;
      ev.forEach((e, i) => {
        const x = PX(g, e.t), y = PY(g, e.p), wd = Math.max(1.5, PX(g, e.t + e.len / R) - x);
        c.fillStyle = n > 1 ? 'hsla(' + posHue(heard(e.pos, n), n) + ',70%,62%,' + (.35 + .6 * e.g) + ')' : 'rgba(193,212,181,' + (.35 + .6 * e.g) + ')';
        c.fillRect(x, y - 1.5, wd, 3);
        if (i === cur || i === hover) { c.strokeStyle = '#ffffff'; c.strokeRect(x - 1, y - 3, wd + 2, 6); }
      });
      // mean pitch (shows the upward drift, BROWNIAN-002) and pstart
      if (ev.length > 1) { const mean = ev.reduce((a, e) => a + e.p, 0) / ev.length; c.setLineDash([5, 4]); c.strokeStyle = '#f2d89a99'; c.beginPath(); c.moveTo(g.L, PY(g, mean)); c.lineTo(w, PY(g, mean)); c.stroke(); c.setLineDash([]); c.fillStyle = '#f2d89a'; c.fillText('mean ' + fmt(mean, 1), g.L + 4, PY(g, mean) - 3); }
      c.beginPath(); c.arc(g.L, PY(g, Number(S.pstart)), 6, 0, TAU); c.fillStyle = '#ffb178'; c.fill();
      if (model.end.why === 'range' || model.end.why === 'silent') { const x = PX(g, model.end.t); c.strokeStyle = '#e07a6a'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, g.H); c.stroke(); c.fillStyle = '#e07a6a'; c.fillText(model.end.why === 'range' ? 'stops: range too narrow' : 'stops: −96 dB', Math.min(x + 3, w - 130), 12); }
      if (playT !== null) { const x = PX(g, playT); c.strokeStyle = '#d8ffff'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      c.fillStyle = '#9db5b0'; c.fillText('0 s', g.L, h - 4); const r = fmt(g.T, 2) + ' s'; c.fillText(r, w - c.measureText(r).width - 3, h - 4);
      q('pitch').dataset.geom = JSON.stringify(g);
      drawLevel(g);
    }
    // Pointer on the pitch view: drag the start pitch, a fixed limit or a timepoint of a curved limit.
    function wirePitch(cv) {
      const at = e => { const r = cv.getBoundingClientRect(), g = JSON.parse(cv.dataset.geom); return {x: e.clientX - r.left, y: e.clientY - r.top, g}; };
      const valueAtY = (g, y) => g.hi - (y - 6) / (g.H - 6) * (g.hi - g.lo);
      // What the pointer is over: the start pitch, a timepoint of a limit, or a whole limit line.
      function grab(p) {
        const t = clamp((p.x - p.g.L) / p.g.W * p.g.T, 0, p.g.T);
        if (Math.hypot(p.x - p.g.L, p.y - PY(p.g, Number(S.pstart))) < 9) return {id: 'pstart'};
        for (const id of ['phi', 'plo']) {
          const lane = ctx.curves.lane(id);
          if (lane.curve && lane.points.length) { const k = lane.points.findIndex(n => Math.hypot(PX(p.g, n.t) - p.x, PY(p.g, n.v) - p.y) < 9); if (k >= 0) return {id, node: lane.points[k]}; continue; }
          if (Math.abs(PY(p.g, V(id, t)) - p.y) < 7) return {id};
        }
        return null;
      }
      cv.onpointerdown = e => { const p = at(e); drag = grab(p); if (drag) { cv.setPointerCapture(e.pointerId); drawPitch(); } };
      // Hover shows the nearest event; a drag moves the grabbed item to the pitch under the pointer.
      cv.onpointermove = e => {
        const p = at(e);
        if (!drag) {
          cv.style.cursor = grab(p) ? 'ns-resize' : 'default';
          const t = (p.x - p.g.L) / p.g.W * p.g.T; let best = -1, bd = 7;
          model.events.forEach((x, i) => { const d = Math.hypot(PX(p.g, x.t) - p.x, PY(p.g, x.p) - p.y); if (d < bd) { bd = d; best = i; } });
          if (best !== hover) { hover = best; drawRing(); drawPitch(); }
          readout(hover, t);
          return;
        }
        let v = Math.round(valueAtY(p.g, p.y) * 8) / 8; v = clamp(v, 0, 127);
        if (e.shiftKey) v = Math.round(v);
        if (drag.id === 'pstart') { S.pstart = v; ctx.sync(); }
        else { if (drag.node) drag.node.v = v; else ctx.curves.lane(drag.id).value = v; ctx.curves.sync(); ctx.curves.redraw(); }
        ctx.markChanged(); ctx.update();
      };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; drawPitch(); };
      cv.onpointerleave = () => { if (!drag && hover >= 0) { hover = -1; drawRing(); drawPitch(); } };
    }
    // Level view: the level walk in dB. Shown only when the level can change.
    function drawLevel(g) {
      const box = q('levelBox'), on = model.events.some(e => e.g < 1) || V('arange', 0) > 0; box.hidden = !on; if (!on) return;
      const s = surface(q('level')); if (!s) return; const {ctx: c, w, h} = s, ev = model.events, low = -Math.max(24, ...[0, .5, 1].map(f => V('minamp', g.T * f)), ...ev.map(e => -20 * Math.log10(Math.max(e.g, 1e-5))));
      const Y = db => 4 + db / low * (h - 14);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9db5b0'; c.fillText('0 dB', 2, 12); c.fillText(fmt(low, 0) + ' dB', 2, h - 6);
      const fl = []; for (let x = 0; x <= g.W; x += 4) { const m = V('minamp', x / g.W * g.T); if (m > 0) fl.push([g.L + x, Y(-m)]); }
      if (fl.length) { c.setLineDash([4, 3]); c.strokeStyle = '#ffb178'; c.beginPath(); fl.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffb178'; c.fillText('−minamp', w - 52, fl.at(-1)[1] - 3); }
      c.strokeStyle = '#c1d4b5'; c.beginPath(); ev.forEach((e, i) => { const x = PX(g, e.t), y = Y(20 * Math.log10(Math.max(e.g, 1e-5))); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      if (model.end.why === 'silent') { const x = PX(g, model.end.t); c.fillStyle = '#e07a6a'; c.fillRect(x - 1, 0, 2, h); }
      if (playT !== null) { const x = PX(g, playT); c.strokeStyle = '#d8ffff'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    }
    function readout(i, t) {
      const e = model.events[i], n = N();
      q('read').textContent = e ? 'Event ' + (i + 1) + ' · ' + fmt(e.t, 2) + ' s · MIDI ' + fmt(e.p, 3) + ' · ' + (n > 1 ? 'position ' + fmt(e.pos + 1, 3) + ' (between speakers ' + (Math.floor(heard(e.pos, n)) + 1) + ' and ' + ((Math.floor(heard(e.pos, n)) + 1) % n + 1) + (e.pos < 0 ? ': off the line' : '') + ')' : 'mono') + ' · level ' + fmt(20 * Math.log10(e.g), 1) + ' dB'
        : t !== undefined && t >= 0 ? fmt(t, 2) + ' s · plo ' + fmt(V('plo', t), 2) + ' · phi ' + fmt(V('phi', t), 2) + ' · step ' + fmt(V('step', t), 3) + ' · tick ' + fmt(V('tick', t), 3) + ' s' : '';
    }

    // ---- event envelope (mode 1): att, dec and their slopes at 0 s
    function drawEnv() {
      const box = q('envBox'); box.hidden = ctx.mode !== 1; if (box.hidden) return;
      const s = surface(q('env')); if (!s) return; const {ctx: c, w, h} = s, a = V('att', 0), d = V('dec', 0), as = V('aslope', 0), ds = V('dslope', 0), T = a + d;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const X = t => 8 + t / T * (w - 16), Y = v => h - 8 - v * (h - 20);
      c.strokeStyle = '#7fd1c7'; c.beginPath();
      for (let i = 0; i <= 200; i++) { const t = i / 200 * T, v = t < a ? Math.pow(t / a, as) : Math.pow(Math.max(0, 1 - (t - a) / d), ds); i ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v)); }
      c.stroke();
      c.fillStyle = '#9db5b0'; c.font = '10px ui-monospace,monospace'; c.fillText('att ' + fmt(a, 3) + ' s · slope ' + fmt(as, 2), 10, 12); const r = 'dec ' + fmt(d, 3) + ' s · slope ' + fmt(ds, 2); c.fillText(r, w - c.measureText(r).width - 8, 12);
    }

    // ---- seed gallery: the walks of nearby seeds, computed in idle time, only while the gallery is open
    function scheduleGallery() {
      const box = q('gallery'); if (!box || !box.open) return;
      const seed = Math.round(S.seed ?? 1), key = sig + '|' + seed; if (key === gallerySig) return;
      clearTimeout(galleryTimer);
      galleryTimer = setTimeout(() => { gallerySig = key; buildGallery(seed); }, 400);
    }
    // Gallery of twelve neighbouring seeds. Each thumbnail runs the prediction with that seed.
    function buildGallery(seed) {
      const holder = q('thumbs'); holder.replaceChildren();
      const first = clamp(seed - 5, 0, 255 - 11), seeds = Array.from({length: 12}, (_, i) => first + i), [lo, hi] = pitchBounds(), n = N();
      let i = 0;
      // Draws one thumbnail and schedules the next one, so that the page stays responsive while the gallery fills.
      const next = () => {
        if (i >= seeds.length || !q('gallery').open) return;
        const s = seeds[i++], m = walk(opts(s), V, 4000);
        const cv = el('canvas', {class: 'canvas', style: 'height:56px;cursor:pointer' + (s === seed ? ';outline:2px solid #ffb178' : ''), title: 'Seed ' + s + ': click to use it', 'aria-label': 'Walk for seed ' + s});
        const b = el('button', {class: 'brthumb', 'aria-label': 'Use seed ' + s}, cv, el('span', {class: 'mono', text: 'seed ' + s + (m.end.why === 'silent' ? ' · stops' : '')}));
        b.onclick = () => { S.seed = s; ctx.sync(); ctx.markChanged(); ctx.update(); };
        holder.append(b);
        const sf = surface(cv); if (sf) {
          const {ctx: c, w, h} = sf, T = dur(); c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
          for (const e of m.events) { c.fillStyle = n > 1 ? 'hsl(' + posHue(heard(e.pos, n), n) + ',70%,62%)' : '#c1d4b5'; c.fillRect(2 + e.t / T * (w - 4), 3 + (hi - e.p) / (hi - lo) * (h - 6) - 1, 2, 2); }
        }
        setTimeout(next, 0);
      };
      next();
    }

    // ---- playback cursor: only while the result plays, at most 30 frames a second
    function wirePlay() {
      const out = document.getElementById('outAudio'); if (!out || out.dataset.brownian) return; out.dataset.brownian = '1';
      let last = 0;
      // Playback cursor: redraws the views about 30 times a second while the result plays.
      const tick = ts => {
        if (out.paused) { playT = null; drawRing(); drawPitch(); playRaf = 0; return; }
        if (ts - last > 33) { playT = out.currentTime; drawRing(); drawPitch(); last = ts; }
        playRaf = requestAnimationFrame(tick);
      };
      out.addEventListener('play', () => { if (!playRaf) playRaf = requestAnimationFrame(tick); });
    }

    // Text under the views: number of events, length, mean pitch and why the walk ends.
    function summary() {
      const ev = model.events, n = ev.length; if (!n) return '';
      const mean = ev.reduce((a, e) => a + e.p, 0) / n, len = Math.max(...ev.map(evEnd)), up = ev.slice(1).filter((e, i) => e.p > ev[i].p).length, down = ev.slice(1).filter((e, i) => e.p < ev[i].p).length;
      const e = model.end, why = e.why === 'limit' ? ' · the preview stops at ' + n + ' events' : e.why === 'silent' ? ' · the level reaches −96 dB at ' + fmt(e.t, 2) + ' s and the stream stops' : e.why === 'range' ? ' · CDP stops at ' + fmt(e.t, 2) + ' s (range too narrow)' : '';
      const off = ev.filter(x => x.pos < 0).length;
      return n + ' events · output about ' + fmt(len, 2) + ' s · mean pitch ' + fmt(mean, 2) + ' (start ' + fmt(Number(S.pstart), 2) + ') · ' + up + ' steps up, ' + down + ' down' + (off ? ' · ' + off + ' events off the line' : '') + why;
    }
    function redraw() { compute(); drawRing(); drawPitch(); drawEnv(); if (ctx.mode === 1 && src === 1) pick.draw(); q('summary').textContent = summary(); scheduleGallery(); }

    function mount(holder) {
      holder.append(el('style', {text: '.brownian .br-grid{display:grid;grid-template-columns:minmax(260px,1fr) 2fr;gap:10px}@media(max-width:800px){.brownian .br-grid{grid-template-columns:1fr}}.brownian #brring{height:340px}.brownian #brpitch{height:300px}.brownian #brlevel{height:90px}.brownian #brenv{height:90px}.brownian .brthumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.brownian .brthumb{display:flex;flex-direction:column;gap:2px;padding:3px;text-align:left}'}),
        el('div', {class: 'filterbank brownian', html:
          '<div id="' + P + 'srcBox"><h3>Source cycle (mode 1)</h3>' +
          '<div class="controls"><label>Source (fi, read as one waveform cycle) <select id="' + P + 'src"><option value="0">The whole file is the cycle</option><option value="1">A region of the file is the cycle (sfedit zcut)</option></select></label></div>' +
          '<p class="subtle">In mode 1 CDP reads the whole input file as ONE cycle of a waveform and plays it at each event’s pitch. The file should start and end at zero. A short file (one cycle) gives a clear tone; a long file is scanned very fast and sounds noisy.</p>' + pick.html() + '</div>' +
          '<p class="subtle" id="' + P + 'src2">Mode 2 plays the whole source, transposed by (pitch − pstart): pstart is the pitch of the source as it is. Events below pstart last longer, events above are shorter.</p>' +
          '<h3>The walk</h3><p class="subtle">Every event CDP will write, computed before rendering with the program’s own random numbers (same seed, same walk). Hover an event for its values.</p>' +
          '<div class="br-grid"><div id="' + P + 'ringBox"><div class="lanehead"><strong>Space</strong><small>colour = pitch (blue low, red high) · size = level · ring: drag the orange dot (sstart) or the small dot (sstep) · line: red strip = off the line</small></div>' +
          '<canvas id="' + P + 'ring" class="canvas" aria-label="Speaker ring with the walk"></canvas>' +
          '<div class="controls"><label>Display <select id="' + P + 'display"><option value="Time">Time inward</option><option value="Spiral">Spiral (per turn, as MCHANPAN)</option><option value="Flat">Flat</option></select></label></div></div>' +
          '<div><div class="lanehead"><strong>Pitch corridor</strong><small>bars = events, colour = speaker position · drag plo, phi (or their points) and pstart (orange) · Shift: whole semitones · dashed: mean pitch</small></div>' +
          '<canvas id="' + P + 'pitch" class="canvas" aria-label="Pitch corridor with the events"></canvas>' +
          '<div id="' + P + 'levelBox"><div class="lanehead"><strong>Level</strong><small>the level walk (arange); dashed: −minamp; red: the stream stops at −96 dB</small></div><canvas id="' + P + 'level" class="canvas" aria-label="Level walk"></canvas></div></div></div>' +
          '<div class="mono readout" id="' + P + 'read" role="status"></div><div class="mono readout" id="' + P + 'summary"></div>' +
          '<div id="' + P + 'envBox"><div class="lanehead"><strong>Event envelope (mode 1)</strong><small>att, dec, aslope and dslope at 0 s; edit them in their lanes</small></div><canvas id="' + P + 'env" class="canvas" aria-label="Event envelope"></canvas></div>' +
          '<details id="' + P + 'gallery"><summary><b>Seed gallery</b> <span class="subtle">· the walks of 12 nearby seeds (pitch over time, colour = position); click one to use it</span></summary><div class="brthumbs" id="' + P + 'thumbs"></div></details>'}));
      pick.wire();
      q('src').onchange = e => { src = Number(e.target.value); showSrc(); ctx.markChanged(); ctx.update(); };
      q('display').onchange = e => { display = e.target.value; drawRing(); };
      q('gallery').ontoggle = () => { gallerySig = ''; scheduleGallery(); };
      wireRing(q('ring')); wirePitch(q('pitch'));
      showSrc();
      new ResizeObserver(() => redraw()).observe(q('pitch'));
    }
    // Shows the controls that belong to the chosen cycle source (whole file or picked region).
    function showSrc() {
      if (!q('src')) return;
      q('srcBox').hidden = ctx.mode !== 1; q('src2').hidden = ctx.mode !== 2;
      q('src').value = String(src); document.getElementById('brcbox').hidden = src !== 1;
    }
    function update() { if (!q('ring')) return; wirePlay(); showSrc(); redraw(); }

    function problem() {
      compute();
      const t0 = 0, lo = V('plo', t0), hi = V('phi', t0), ps = Number(S.pstart);
      if (ps < lo || ps > hi) return 'pstart (' + fmt(ps, 3) + ') must lie between plo and phi at 0 s (' + fmt(lo, 3) + ' to ' + fmt(hi, 3) + ').';
      if (model.end.why === 'range') return 'At ' + fmt(model.end.t, 2) + ' s the pitch range phi − plo (' + fmt(model.end.hi - model.end.lo, 3) + ') is not larger than step (' + fmt(model.end.step, 3) + '): CDP stops there with “range too narrow”.';
      if (N() > 1 && (Number(S.sstart) < 1 || Number(S.sstart) > N())) return 'sstart must be a speaker position from 1 to ' + N() + '.';
      if (ctx.source && dur() < ctx.source.d) return 'dur must be at least the length of the source (' + fmt(ctx.source.d, 3) + ' s).';
      if (ctx.mode === 2 && ctx.curves.lane('plo').curve) {
        const first = V('plo', 0), low = Math.min(...ctx.curves.rows('plo').map(r => r.v));
        if (low < first) return 'In mode 2 plo must not go below its value at 0 s (' + fmt(first, 2) + '): CDP sizes its event buffer from that value.';
      }
      if (ctx.mode === 1 && src === 1) return pick.problem();
      return '';
    }
    function inputFiles() { return {[ctx.mode === 1 && src === 1 ? '/cycle.wav' : '/in.wav']: ctx.source?.bytes}; }
    // The render job. With a picked region, SFEDIT ZCUT cuts the cycle first and BROWNIAN reads the cut file.
    function renderJob() {
      const {argv, tables} = ctx.command(), cut = ctx.mode === 1 && src === 1 ? pick.zcut('/cycle.wav') : null;
      const text = (cut ? 'sfedit ' + cut.join(' ') + '\n' : '') + 'brownian ' + argv.join(' ');
      return {message: {custom: 'brownian', argv, tables, inputs: {'/in.wav': ctx.source.bytes}, zcut: cut}, commandText: text, tables};
    }
    // After a render: reports when CDP's file ended in a partial frame that the page trimmed.
    function rendered(data) {
      if (q('trimRead')) q('trimRead').remove();
      if (data?.trimmed) q('summary').after(el('div', {class: 'mono readout', id: P + 'trimRead', text: 'CDP’s file ended in a partial frame; ' + data.trimmed + ' sample' + (data.trimmed > 1 ? 's' : '') + ' trimmed.'}));
    }
    const save = () => ({brownian: {src, region: pick.region, display}});
    function restore(p) {
      const b = p.brownian; if (!b) return;
      if (Number.isInteger(b.src)) src = clamp(b.src, 0, 1);
      if (Array.isArray(b.region)) pick.region = b.region;
      if (['Time', 'Spiral', 'Flat'].includes(b.display)) display = b.display;
      if (q('display')) { q('display').value = display; showSrc(); }
    }
    return {mount, update, problem, inputFiles, renderJob, rendered, save, restore,
      get model() { compute(); return model; }, get picker() { return pick; }};
  };

  const MODES = ['Source read as one waveform cycle', 'Whole source transposed'];
  CDP.process({
    key: 'brownian', processId: 'cdp.multichannel.brownian', title: 'BROWNIAN', program: 'brownian', argv0: 'motion', engine: ['brownian', 'sfedit'],
    paths: {cdp: 'Time domain › MULTICHANNEL › BROWNIAN', command: 'brownian motion'}, manual: 'brownian', mono: true, commonBeforeModules: true,
    intro: 'A stream of short events whose pitch, position among the speakers and level each take a random step after every event: a random walk in pitch, space and level. The page computes the walk before rendering.',
    modes: MODES.map(label => ({label})),
    timeline: {native: 'dur', desc: 'Maximum output duration', unit: 's', range: [.1, 7200], rangeText: 'source length to 7200 s', init: 20},
    params: [
      {id: 'chans', native: 'chans', type: 'integer', desc: 'Output channels', range: [1, 16], rangeText: '1–16 (below 3: speakers in a line)', init: 8, common: 'channels'},
      {id: 'att', native: 'att', type: 'curve', desc: 'Event rise time', unit: 's', range: [.002, 8], rangeText: '0.002–8 s', init: .02, view: [.002, 1], modes: [1]},
      {id: 'dec', native: 'dec', type: 'curve', desc: 'Event decay time', unit: 's', range: [.002, 8], rangeText: '0.002–8 s', init: .5, view: [.002, 2], modes: [1]},
      {id: 'plo', native: 'plo', type: 'curve', desc: 'Bottom of the pitch range', unit: 'MIDI', range: [0, 127], rangeText: '0–127', init: 48},
      {id: 'phi', native: 'phi', type: 'curve', desc: 'Top of the pitch range', unit: 'MIDI', range: [0, 127], rangeText: '0–127, phi − plo above step', init: 72},
      {id: 'pstart', native: 'pstart', type: 'number', desc: 'Start pitch (mode 2: pitch of the source)', unit: 'MIDI', range: [0, 127], rangeText: '0–127, between plo and phi', init: 60},
      {id: 'sstart', native: 'sstart', type: 'number', desc: 'Start position (speaker number)', range: [1, 16], rangeText: '1 to chans, ignored for mono', init: 1},
      {id: 'step', native: 'step', type: 'curve', desc: 'Largest pitch step', unit: 'semitones', range: [.125, 24], rangeText: '0.125–24, quantised to 1/8', init: .5, view: [.125, 6]},
      {id: 'sstep', native: 'sstep', type: 'curve', desc: 'Largest spatial step', unit: 'speakers', range: [0, 1], rangeText: '0–1 of the distance between speakers, quantised to 1/32', init: .0625},
      {id: 'tick', native: 'tick', type: 'curve', desc: 'Average time between events', unit: 's', range: [.002, 4], rangeText: '0.002–4 s; gaps 0–2× tick, in 10 ms steps, at least 10 ms', init: .04, view: [.002, .5]},
      {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 255], rangeText: '0–255, same seed = same walk', init: 1, common: 'seed'},
      {id: 'arange', native: 'arange', flag: '-a', type: 'curve', desc: 'Largest level step', unit: 'dB', range: [0, 96], rangeText: '0–96 dB, 0 = constant level', init: 0, view: [0, 12]},
      {id: 'minamp', native: 'minamp', flag: '-m', type: 'curve', desc: 'Lowest level (levels bounce off it)', unit: 'dB', range: [0, 96], rangeText: '0–96 dB below full; 0 = none: at −96 dB the stream stops', init: 0, view: [0, 48]},
      {id: 'aslope', native: 'aslope', flag: '-s', type: 'curve', desc: 'Attack slope (1 linear, above 1 rises slow then faster)', range: [.1, 10], rangeText: '0.1–10', init: 1, view: [.1, 4], modes: [1]},
      {id: 'dslope', native: 'dslope', flag: '-d', type: 'curve', desc: 'Decay slope (1 linear, above 1 falls fast then slower)', range: [.1, 10], rangeText: '0.1–10', init: 1, view: [.1, 4], modes: [1]},
      {id: 'linear', flag: '-l', type: 'switch', desc: 'Speakers in a line (default: in a circle; forced below 3 channels)'}
    ],
    groups: {musical: {'Pitch corridor': ['plo', 'phi', 'step'], 'Space': ['sstep'], 'Time': ['tick'], 'Event shape': ['att', 'dec', 'aslope', 'dslope'], 'Level': ['arange', 'minamp']}},
    modules: [{use: 'brownian'}, {use: 'multichannelMonitor'}],
    argv: ['chans', '@duration', 'att', 'dec', 'plo', 'phi', 'pstart', 'sstart', 'step', 'sstep', 'tick', 'seed', 'arange', 'minamp', 'aslope', 'dslope', 'linear'],
    workerCode: function (CUSTOM) {
      // brownian: optional sfedit zcut (region of the source → cycle file), then brownian motion, then the BROWNIAN-003
      // fault layer: trim the partial frame at the end of CDP's data chunk. Each step loads only its own side module.
      CUSTOM.brownian = async (data, run, stdout) => {
        const step = (prog, argv, inputs, tables, out) => cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, stdout, stdout, out);
        const inputs = {};
        if (data.zcut) { const [o] = await step('sfedit', data.zcut, {'/in.wav': data.inputs['/in.wav']}, {}, /^cycle\.wav$/); inputs['/cycle.wav'] = o.bytes; }
        else inputs['/in.wav'] = data.inputs['/in.wav'];
        const outs = await step('brownian', data.argv, inputs, data.tables, /^out\.wav$/);
        // BROWNIAN-003 fault layer (removable): CDP's last write includes the channel offset of the last event, so the
        // data chunk often ends in part of a frame. Cut it back to whole frames and correct the chunk and RIFF sizes.
        let trimmed = 0;
        for (const o of outs) {
          const b = o.bytes, dv = new DataView(b.buffer, b.byteOffset, b.byteLength), tag = p => String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
          let align = 0, width = 0;
          for (let p = 12; p + 8 <= b.length;) {
            const id = tag(p), size = dv.getUint32(p + 4, true);
            if (id === 'fmt ') { align = dv.getUint16(p + 20, true); width = dv.getUint16(p + 22, true) / 8; }
            if (id === 'data' && align) {
              const extra = size % align; if (!extra) break;
              const kept = size - extra, rest = b.subarray(Math.min(b.length, p + 8 + size + (size & 1)));
              const out = new Uint8Array(p + 8 + kept + (kept & 1) + rest.length);
              out.set(b.subarray(0, p + 8 + kept)); out.set(rest, p + 8 + kept + (kept & 1));
              const ov = new DataView(out.buffer); ov.setUint32(p + 4, kept, true); ov.setUint32(4, out.length - 8, true);
              o.bytes = out; trimmed += extra / (width || 1); break;
            }
            p += 8 + size + (size & 1);
          }
        }
        return {outs, trimmed};
      };
    },
    notes: [
      {id: 'BROWNIAN-001', text: 'Engine fault (verified by render). The check at the start compares step with phi + plo instead of phi − plo, so a pitch range narrower than step passes it; the program then stops at its first event with “RANGE TOO NARROW FOR PITCH-STEPS”. The page computes the walk and refuses the render where phi − plo is not larger than step at an event.'},
      {id: 'BROWNIAN-002', text: 'Behaviour (verified with the computed walk, which matches CDP’s output). One random number sets both the direction and the size of a pitch step: in the middle of the range a step down is always smaller than step/2 and a step up always larger. The walk therefore drifts upward and stays mostly in the upper part of the range (plo 48, phi 72, step 1, 600 s: mean pitch 66.8; 31 000 steps down of 0.39 on average, 14 000 up of 0.85). This is how CDP sounds; the pitch view shows the mean pitch as a dashed line.'},
      {id: 'BROWNIAN-003', text: 'Engine fault (verified by render). The final write of the output includes the channel offset of the last event, so the data chunk often ends in part of a sample frame (8 channels: 2 008 138 samples, 2 more than whole frames). MODIFIED STEP: the page trims the partial frame and corrects the sizes; the status line says how many samples were cut.'},
      {id: 'BROWNIAN-004', text: 'Engine fault (from the source, not reproduced). In mode 2 the event buffer is sized from the value of plo at the start. If a plo curve later goes lower, an event transposed further down can run past that buffer. The page refuses, in mode 2, a plo curve that goes below its first value.'},
      {id: 'BROWNIAN-006', text: 'Engine fault (speakers in a line, -l or fewer than 3 channels; verified by render). At the low end the reflection goes the wrong way: get_position adds twice the step where it should subtract it, so a step below speaker 1 is carried further out instead of back. From then on the position stays below 1 and keeps drifting. CDP writes such an event into the channels of the frame before, so it is heard at the far end of the line, as if the speakers were in a circle (between speakers N and 1). With sstep 1 most events of a long run end up there. The space view shows these events in red at the place where they are heard.'},
      {id: 'BROWNIAN-005', text: 'Behaviour. The seed works: CDP’s drand48 is its own rand()/RAND_MAX (sfsys osbind.c), and both passes (level check and output) restart it from the seed. Gaps shorter than 10 ms do not occur: tick below 0.005 s always gives 10 ms.'}
    ]
  });
})();
