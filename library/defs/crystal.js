// CRYSTAL ROTATE · definition for cdp-lib
// CDP: crystal rotate 1-10 fi [fi2 fi3 …] fo vdat rota rotb twidth tstep dur plo phi
//      [-ppass -sstop] [-afatt] [-Pfpresc] [-Ffslope] [-Ssslope]
// Source: CDP8 dev/science/crystal.c, dev/include/science.h. Design: archive/working-papers/design-notes/crystal-design.md.
// Facts used by the editor (crystal.c):
//   vdat: lines of X Y Z (each −1..1, length ≤ 1) first, then time–value pairs of the event envelope
//         (first time 0, increasing, values 0..1, first and last value 0; last time = event length).
//   Group k starts at k·tstep. It uses the vertices turned by the sum of rota·tstep·2π (XY plane) and
//   rotb·tstep·2π (XZ plane) of the groups before it (rotate_vertex). Onset = start + twidth/2·(1+X);
//   MIDI = plo + (phi−plo)/2·(1+Y); Z < 0 filtered, Z > 0 octaves stacked. Stereo pan from X (pancalc).
//   rota rotb twidth tstep plo phi are read at the group start (breakpoint files); dur and options are fixed.
//   The whole source is read as ONE wavetable cycle at the event pitch, after a 2 ms dovetail at each end.
//   Modes 3–9: a pair of an 8-channel ring, 1–3 (3–6) or 1–2 (7–9); 4/7 step clockwise, 5/8 anticlockwise,
//   6/9 random (drand48, no seed). Mode 10: one stereo file per group, out0.wav, out1.wav …
// The interface module `crystal` (process-specific) holds the vertex editor (3-D view, front view, table,
// presets), the event envelope, the event score, the speaker pair view and the source-cycle choice. A region of a
// longer file becomes the cycle through CDP's own `sfedit zcut 1` before `crystal rotate` (custom worker job).
(() => {
  const {el, clamp, fmt, cdpNumber, surface, parseWave, download} = CDP.util;
  const TAU = 2 * Math.PI;
  const HUES = [200, 30, 120, 290, 55, 340, 170, 260, 90, 10, 230, 150];
  const hue = i => HUES[i % HUES.length];
  const r3 = v => Math.round(v * 1000) / 1000;
  const len = v => Math.hypot(v[0], v[1], v[2]);
  // Colour of vertex i at depth z: its hue, darker and greyer when far (z < 0), lighter when close (z > 0).
  const ink = (i, z = 0, a = 1) => 'hsla(' + hue(i) + ',' + Math.round(z < 0 ? 70 + 50 * z : 70) + '%,' + Math.round(z < 0 ? 58 + 30 * z : 58 + 30 * z) + '%,' + a + ')';
  const SRC = ['The whole file is the cycle', 'A region of the file is the cycle (sfedit zcut)', 'One file per vertex', 'One region per vertex (sfedit zcut each)'];
  const NOTE = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11};
  // MIDI value of a word: a number, or a note name such as C#4 (C4 = 60).
  function midiOf(word) {
    if (/^-?\d+(\.\d+)?$/.test(word)) return Number(word);
    const m = /^([a-gA-G])([#b]?)(-?\d)$/.exec(word); if (!m) return NaN;
    return 12 * (Number(m[3]) + 1) + NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  // CDP rotate_vertex(): XY plane first, then XZ; each coordinate clamped to ±1; rescaled if longer than 1.
  function rotate([x, y, z], a, b) {
    const xx = clamp(Math.cos(a) * x + Math.sin(a) * y, -1, 1), yy = clamp(-Math.sin(a) * x + Math.cos(a) * y, -1, 1);
    let X = clamp(Math.cos(b) * xx + Math.sin(b) * z, -1, 1), Z = clamp(-Math.sin(b) * xx + Math.cos(b) * z, -1, 1), Y = yy;
    const l = Math.hypot(X, Y, Z); if (l > 1) { X /= l; Y /= l; Z /= l; }
    return [X, Y, Z];
  }
  function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const unit = v => { const l = len(v) || 1; return v.map(c => c / l); };
  const PHI = (1 + Math.sqrt(5)) / 2;
  const SOLIDS = {
    Tetrahedron: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(unit),
    Cube: () => [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => unit([x, y, z])))),
    Octahedron: () => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
    Icosahedron: () => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]])).map(unit)
  };

  // MODULE: Crystal editor. Holds the vertices, the event envelope and the source regions, predicts every event, and
  // links the 3-D view, front view, score, speaker ring and table.
  CDP.modules.crystal = function (ctx) {
    let verts = [[.5, .5, 0], [-.5, .2, .4], [.1, -.5, -.4], [-.2, -.1, .7]];
    let env = [[0, 0], [.01, 1], [.25, .3], [.5, 0]];
    let src = 0, region = [0, .05], regions = [], files = [], filesNote = '';
    let zoom = null, snapMode = 'rising';
    let sel = 0, cursor = 0, view = {yaw: -.5, pitch: .35}, drag = null, spin = null, undo = [], msg = '';
    const S = ctx.state, P = 'cry';
    const q = id => document.getElementById(P + id);
    const V = (id, t) => ctx.curves.valueAt(id, t);
    const evLen = () => env.at(-1)[0];
    const dur = () => ctx.duration || 20;
    const regionFor = i => src === 3 ? (regions[i] || region) : region;
    function remember() { undo.push(JSON.stringify({verts, env, regions})); if (undo.length > 50) undo.shift(); }
    function changed(structure) { if (structure) table(); else syncTable(); ctx.markChanged(); ctx.update(); }

    // ---- the score: every event CDP will write, computed with the formulas of crystal.c
    function schedule() {
      const out = [], groups = [], end = dur(); let t = 0, A = 0, B = 0, k = 0;
      while (t < end && k < 5000) {
        const ts = V('tstep', t), tw = V('twidth', t), lo = V('plo', t), hi = V('phi', t), uA = A, uB = B;
        A += V('rota', t) * ts * TAU; B += V('rotb', t) * ts * TAU;
        groups.push({k, t, a: uA, b: uB, tw});
        verts.forEach((v, i) => {
          const p = k ? rotate(v, uA, uB) : v;
          out.push({k, i, on: t + tw / 2 * (1 + p[0]), midi: lo + (hi - lo) / 2 * (1 + p[1]), p});
        });
        t += ts; k++;
        if (!(ts > 0)) break;
      }
      return {events: out, groups};
    }
    // CRYSTAL-005: CDP steps the pair in its level-check pass too and does not reset it, so the written file
    // starts as many steps on as there are groups.
    function pairOf(k, groups = schedule().groups.length) {
      const m = ctx.mode; if (m < 3 || m > 9) return null;
      const gap = m <= 6 ? 2 : 1, step = [4, 7].includes(m) ? 1 : [5, 8].includes(m) ? -1 : 0;
      if (m === 6 || m === 9) return {random: true};
      const r = ((step * (groups + k)) % 8 + 8) % 8;
      return {a: r + 1, b: (r + gap) % 8 + 1};
    }
    const groupAt = (gs, t) => { let g = 0; for (let i = 0; i < gs.length; i++) if (gs[i].t <= t + 1e-9) g = i; return g; };
    // Vertices as shown at the cursor: the group's rotation (between groups during Spin).
    function shownVerts(sch) {
      if (!cursor) return verts;
      const gs = sch.groups, g = groupAt(gs, cursor), G = gs[g], N = gs[g + 1];
      let a = G.a, b = G.b;
      if (spin && N) { const f = (cursor - G.t) / (N.t - G.t); a += (N.a - G.a) * f; b += (N.b - G.b) * f; }
      return verts.map(v => rotate(v, a, b));
    }

    // ---- 3-D view: orthographic; the view turns, the data only through vertex drags
    function viewMatrix() {
      const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
      // yaw about Y, then pitch about X; rows map world → screen (x right, y up, z toward the viewer)
      return [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
    }
    const apply = (M, v) => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
    // Edges of the drawn solid: each vertex is joined to its nearest vertices (within 8 %). Drawing aid only; CDP has
    // no edges.
    function edges(list) {
      const out = []; if (list.length < 2) return out;
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      list.forEach((a, i) => {
        const ds = list.map((b, j) => j === i ? Infinity : d(a, b)), m = Math.min(...ds);
        ds.forEach((x, j) => { if (j > i && x <= m * 1.08 + 1e-9) out.push([i, j]); });
      });
      return out;
    }
    // 3-D view: sphere outline, edges and vertices at the cursor's rotation. Nearer vertices are drawn larger.
    function draw3d(sch) {
      const s = surface(q('3d')); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const M = viewMatrix(), R = Math.min(w, h) / 2 - 26, cx = w / 2, cy = h / 2;
      const pt = v => { const p = apply(M, v); return [cx + p[0] * R, cy - p[1] * R, p[2]]; };
      c.strokeStyle = '#4f6e70'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
      for (const plane of [0, 1, 2]) {   // great circles in the three coordinate planes
        c.beginPath();
        for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, v = plane === 0 ? [Math.cos(a), Math.sin(a), 0] : plane === 1 ? [Math.cos(a), 0, Math.sin(a)] : [0, Math.cos(a), Math.sin(a)]; const p = pt(v); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
        c.strokeStyle = '#2f4a4c'; c.stroke();
      }
      c.font = '11px ui-monospace,monospace';
      for (const [v, label, col] of [[[1, 0, 0], 'X late', '#ffb178'], [[0, 1, 0], 'Y high', '#9fe0a8'], [[0, 0, 1], 'Z close', '#9cc5d6']]) {
        const a = pt(v.map(x => -x)), b = pt(v); line(c, a, b, col + '88');
        c.fillStyle = col; c.fillText(label, b[0] + 4, b[1] - 3);
      }
      const shown = shownVerts(sch), P2 = shown.map(pt);
      for (const [i, j] of edges(verts)) line(c, P2[i], P2[j], '#a4c7c088');
      const order = P2.map((p, i) => [p[2], i]).sort((a, b) => a[0] - b[0]);
      for (const [, i] of order) dot(c, P2[i][0], P2[i][1], i, shown[i][2], i === sel, len(shown[i]) > 1 + 1e-9);
      c.fillStyle = '#9db5b0'; c.fillText(cursor ? 'group ' + (groupAt(sch.groups, cursor) + 1) + ' (turned) · editing shows group 1' : 'group 1 (as written in vdat)', 8, h - 8);
    }
    function line(c, a, b, col) { c.strokeStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    // One vertex with its number. A vertex outside the sphere is red.
    function dot(c, x, y, i, z, on, bad) {
      const r = 6 + 3 * z;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = bad ? '#e07a6a' : ink(i, z); c.fill();
      if (on) { c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke(); c.lineWidth = 1; }
      c.fillStyle = '#0d1b1d'; c.font = '600 10px system-ui'; c.textAlign = 'center'; c.fillText(String(i + 1), x, y + 3.5); c.textAlign = 'start';
    }
    // Index of the item within 14 px of the pointer, with the pointer position.
    function pickScreen(canvas, e, list) {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = -1, bd = 14; list.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
      return {x, y, i: best};
    }
    // Pointer on the 3-D view: drag a vertex to move it, drag the background to turn the view.
    function wire3d(canvas) {
      // Vertices can be dragged only at time 0. Later the display is rotated, so a drag turns the view.
      canvas.onpointerdown = e => {
        const M = viewMatrix(), s = canvas.getBoundingClientRect(), R = Math.min(s.width, s.height) / 2 - 26;
        const list = verts.map(v => { const p = apply(M, v); return [s.width / 2 + p[0] * R, s.height / 2 - p[1] * R]; });
        const hit = cursor ? {i: -1, x: e.clientX - s.left, y: e.clientY - s.top} : pickScreen(canvas, e, list);
        canvas.setPointerCapture(e.pointerId);
        if (hit.i >= 0) { sel = hit.i; remember(); drag = {kind: 'vertex', x: hit.x, y: hit.y, R, v: verts[sel].slice()}; }
        else drag = {kind: 'view', x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch};
        redraw();
      };
      // Turns the view, or moves the vertex in the screen plane and converts the movement back to X, Y, Z.
      canvas.onpointermove = e => {
        if (!drag) return;
        if (drag.kind === 'view') {
          view.yaw = drag.yaw + (e.clientX - drag.x) * .01; view.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .01, -Math.PI / 2, Math.PI / 2); draw3d(schedule()); return;
        }
        const s = canvas.getBoundingClientRect(), dx = (e.clientX - s.left - drag.x) / drag.R, dy = -(e.clientY - s.top - drag.y) / drag.R;
        const M = viewMatrix(), d = [0, 1, 2].map(k => M[0][k] * dx + M[1][k] * dy);   // screen-plane move in world terms (Mᵀ)
        setVertex(sel, drag.v.map((c, k) => c + d[k]), e.shiftKey ? 0.05 : 0);
      };
      canvas.onpointerup = canvas.onpointercancel = () => { drag = null; changed(false); };
    }
    // Keep a vertex inside the unit sphere (CDP refuses a length above 1); snap: grid step (Shift-drag).
    function setVertex(i, v, snap) {
      let p = v.map(c => clamp(snap ? Math.round(c / snap) * snap : c, -1, 1));
      const l = len(p); if (l > 1) p = p.map(c => c / l);
      verts[i] = p.map(r3); changed(false);
    }

    // ---- front view (X time, Y pitch), the exact two-axis editor; Z on the slider
    function drawFront(sch) {
      const s = surface(q('front')); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const R = Math.min(w - 50, h - 40) / 2, cx = 30 + R + (w - 50 - 2 * R) / 2, cy = 10 + R + (h - 40 - 2 * R) / 2;
      c.strokeStyle = '#2f4a4c'; for (let g = -1; g <= 1.001; g += .5) { line(c, [cx + g * R, cy - R], [cx + g * R, cy + R], '#2f4a4c'); line(c, [cx - R, cy - g * R], [cx + R, cy - g * R], '#2f4a4c'); }
      c.strokeStyle = '#4f6e70'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
      const z = verts[sel]?.[2] || 0, rz = Math.sqrt(Math.max(0, 1 - z * z));
      c.setLineDash([4, 4]); c.strokeStyle = '#ffffff55'; c.beginPath(); c.arc(cx, cy, rz * R, 0, TAU); c.stroke(); c.setLineDash([]);
      c.font = '11px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      c.fillText('X · onset: early ← → late', cx - R, cy + R + 16);
      c.save(); c.translate(14, cy + R); c.rotate(-Math.PI / 2); c.fillText('Y · pitch: plo → phi', 0, 0); c.restore();
      verts.map((v, i) => [v[2], i]).sort((a, b) => a[0] - b[0]).forEach(([, i]) => dot(c, cx + verts[i][0] * R, cy - verts[i][1] * R, i, verts[i][2], i === sel, len(verts[i]) > 1 + 1e-9));
      q('front').dataset.geom = JSON.stringify([cx, cy, R]);
    }
    // Pointer on the front view (X = onset, Y = pitch). Z stays unchanged.
    function wireFront(canvas) {
      const at = e => { const [cx, cy, R] = JSON.parse(canvas.dataset.geom), r = canvas.getBoundingClientRect(); return {x: (e.clientX - r.left - cx) / R, y: -(e.clientY - r.top - cy) / R, px: e.clientX - r.left, py: e.clientY - r.top, cx, cy, R}; };
      // Selects the vertex under the pointer and returns the cursor to time 0.
      canvas.onpointerdown = e => {
        const p = at(e), hit = pickScreen(canvas, e, verts.map(v => [p.cx + v[0] * p.R, p.cy - v[1] * p.R]));
        if (hit.i < 0) return;
        sel = hit.i; cursor = 0; remember(); drag = {kind: 'front'}; canvas.setPointerCapture(e.pointerId); redraw();
      };
      // Hover reads X and Y as onset and pitch. A drag moves the vertex, limited to the sphere; Shift snaps to 0.05.
      canvas.onpointermove = e => {
        const p = at(e);
        if (!drag || drag.kind !== 'front') { q('read').textContent = Math.hypot(p.x, p.y) <= 1 ? 'X ' + fmt(p.x, 3) + ' · onset ' + fmt(V('twidth', 0) / 2 * (1 + p.x), 3) + ' s into the group · Y ' + fmt(p.y, 3) + ' · MIDI ' + fmt(V('plo', 0) + (V('phi', 0) - V('plo', 0)) / 2 * (1 + p.y), 2) : ''; return; }
        const z = verts[sel][2], m = Math.sqrt(Math.max(0, 1 - z * z));
        let x = p.x, y = p.y; if (e.shiftKey) { x = Math.round(x * 20) / 20; y = Math.round(y * 20) / 20; }
        const l = Math.hypot(x, y); if (l > m) { x *= m / l; y *= m / l; }
        verts[sel] = [r3(x), r3(y), z]; changed(false);
      };
      canvas.onpointerup = canvas.onpointercancel = () => { if (drag) { drag = null; changed(false); } };
      // Arrow keys move the selected vertex by 0.01, with Shift by 0.1.
      canvas.onkeydown = e => {
        const k = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key]; if (!k || !verts[sel]) return;
        e.preventDefault(); remember(); const st = e.shiftKey ? .1 : .01, v = verts[sel];
        setVertex(sel, [v[0] + k[0] * st, v[1] + k[1] * st, v[2]]);
      };
    }

    // ---- event score: time × MIDI, colour = vertex, shade = depth
    function drawScore(sch) {
      const s = surface(q('score')); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const T = dur(), L = 34, B = 18, X = t => L + t / T * (w - L - 6);
      const mids = sch.events.map(e => e.midi), lo = Math.floor(Math.min(...mids, V('plo', 0)) - 1), hi = Math.ceil(Math.max(...mids, V('phi', 0)) + 1);
      const Y = m => 6 + (hi - m) / (hi - lo) * (h - B - 12);
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      for (let m = Math.ceil(lo / 12) * 12; m <= hi; m += 12) { line(c, [L, Y(m)], [w, Y(m)], '#2f4a4c'); c.fillText(String(m), 4, Y(m) + 3); }
      const g = groupAt(sch.groups, cursor);
      sch.groups.forEach((G, k) => {
        c.fillStyle = k === g ? '#ffffff14' : '#ffffff07'; c.fillRect(X(G.t), 0, Math.max(1, X(G.t + G.tw) - X(G.t)), h - B);
        const pr = pairOf(k, sch.groups.length); if (pr && X(G.t) - (k ? X(sch.groups[k - 1].t) : -99) > 26) { c.fillStyle = '#9db5b0'; c.fillText(pr.random ? '?' : pr.a + '–' + pr.b, X(G.t) + 2, h - 5); }
      });
      const L2 = evLen();
      for (const e of sch.events) {
        const x = X(e.on), y = Y(e.midi), wd = Math.max(2, X(e.on + L2) - x);
        c.fillStyle = ink(e.i, e.p[2], e.i === sel ? 1 : .85); c.fillRect(x, y - 2.5, wd, 5);
        if (e.i === sel) { c.strokeStyle = '#ffffff'; c.strokeRect(x - .5, y - 3, wd + 1, 6); }
        if (wd > 14 && sch.events.length < 400) { c.fillStyle = '#0d1b1d'; c.fillText(String(e.i + 1), x + 2, y + 3); }
      }
      line(c, [X(cursor), 0], [X(cursor), h], '#d8ffff');
      q('score').dataset.geom = JSON.stringify([L, w - L - 6, T, lo, hi, h - B - 12]);
    }
    // Pointer on the score: a click selects an event's vertex and moves the cursor to its group.
    function wireScore(canvas) {
      // Time and event under the pointer.
      const pick = e => {
        const [L, W, T, lo, hi, H] = JSON.parse(canvas.dataset.geom), r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        const t = clamp((x - L) / W * T, 0, T), m = hi - (y - 6) / H * (hi - lo), sch = schedule();
        const hit = sch.events.find(ev => t >= ev.on - T * 4 / W && t <= ev.on + evLen() && Math.abs(ev.midi - m) < (hi - lo) * 6 / H);
        return {t, hit, sch};
      };
      // Click or drag on the score sets the cursor time.
      canvas.onpointerdown = e => {
        stopSpin(); const {t, hit, sch} = pick(e);
        if (hit) { sel = hit.i; cursor = sch.groups[hit.k].t; } else cursor = t;
        canvas.setPointerCapture(e.pointerId); drag = {kind: 'score'}; redraw();
      };
      // Dragging scrubs the cursor; hovering describes the event.
      canvas.onpointermove = e => {
        const {t, hit} = pick(e);
        if (drag?.kind === 'score') { cursor = t; redraw(); return; }
        q('scoreRead').textContent = hit ? 'Vertex ' + (hit.i + 1) + ' · group ' + (hit.k + 1) + ' · onset ' + fmt(hit.on, 3) + ' s · MIDI ' + fmt(hit.midi, 2) + ' · depth Z ' + fmt(hit.p[2], 2) + (hit.p[2] < 0 ? ' (filtered)' : hit.p[2] > 0 ? ' (octaves added)' : '') : '';
      };
      canvas.onpointerup = canvas.onpointercancel = () => { if (drag?.kind === 'score') drag = null; };
    }
    // Speaker ring for the 8-channel modes: the pair of speakers used by the group at the cursor.
    function drawRing(sch) {
      const box = q('ringBox'); box.hidden = !(ctx.mode >= 3 && ctx.mode <= 9); if (box.hidden) return;
      const s = surface(q('ring')); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const R = Math.min(w, h) / 2 - 22, cx = w / 2, cy = h / 2, g = groupAt(sch.groups, cursor), pr = pairOf(g, sch.groups.length);
      c.strokeStyle = '#4f6e70'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      for (let k = 1; k <= 8; k++) {
        const a = (k - 1) * TAU / 8, x = cx + R * Math.sin(a), y = cy - R * Math.cos(a), on = pr && !pr.random && (k === pr.a || k === pr.b);
        c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fillStyle = on ? (k === pr.a ? '#7fd1c7' : '#f0a868') : '#2f4a4c'; c.fill();
        c.fillStyle = on ? '#0d1b1d' : '#9db5b0'; c.fillText(String(k), x, y + 4);
      }
      c.fillStyle = '#9db5b0'; c.fillText(pr?.random ? 'random pair' : 'L ' + pr.a + ' · R ' + pr.b, cx, cy + 4); c.textAlign = 'start';
    }

    // ---- event envelope (time in seconds; the last time is the event length)
    function drawEnv() {
      const s = surface(q('env')); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const T = evLen(), X = t => 8 + t / T * (w - 16), Y = v => h - 8 - v * (h - 16);
      c.strokeStyle = '#7fd1c7'; c.beginPath(); env.forEach(([t, v], i) => i ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v))); c.stroke();
      env.forEach(([t, v], i) => { c.beginPath(); c.arc(X(t), Y(v), i === drag?.env ? 6 : 4, 0, TAU); c.fillStyle = i === 0 || i === env.length - 1 ? '#9db5b0' : '#ffb178'; c.fill(); });
      q('env').dataset.geom = JSON.stringify([T, w, h]);
    }
    // Pointer on the event envelope: drag a point. The first and last points keep value 0, the first keeps time 0.
    function wireEnv(canvas) {
      const at = e => { const [T, w, h] = JSON.parse(canvas.dataset.geom), r = canvas.getBoundingClientRect(); return {t: (e.clientX - r.left - 8) / (w - 16) * T, v: (h - 8 - (e.clientY - r.top)) / (h - 16), T, w, h, px: e.clientX - r.left, py: e.clientY - r.top}; };
      const near = p => env.findIndex(([t, v]) => Math.hypot(8 + t / p.T * (p.w - 16) - p.px, p.h - 8 - v * (p.h - 16) - p.py) < 9);
      canvas.onpointerdown = e => { const p = at(e), i = near(p); if (i < 0) return; remember(); drag = {env: i}; canvas.setPointerCapture(e.pointerId); canvas.focus(); };
      // A moved point stays between its neighbours. The last point sets the event length.
      canvas.onpointermove = e => {
        if (drag?.env === undefined) return; const p = at(e), i = drag.env, last = env.length - 1;
        const t = i === 0 ? 0 : i === last ? Math.max(env[i - 1][0] + .001, p.t) : clamp(p.t, env[i - 1][0] + .001, env[i + 1][0] - .001);
        env[i] = [r3(t), i === 0 || i === last ? 0 : r3(clamp(p.v, 0, 1))]; q('evLen').value = fmt(evLen(), 4); changed(false);
      };
      canvas.onpointerup = canvas.onpointercancel = () => { drag = null; drawEnv(); };
      canvas.ondblclick = e => { const p = at(e); if (near(p) >= 0 || p.t <= 0 || p.t >= evLen()) return; remember(); env.push([r3(p.t), r3(clamp(p.v, 0, 1))]); env.sort((a, b) => a[0] - b[0]); changed(false); };
      // Delete removes the point before the last one; three points must remain.
      canvas.onkeydown = e => {
        if (!['Delete', 'Backspace'].includes(e.key) || drag?.env !== undefined) return;
        if (env.length > 3) { remember(); env.splice(env.length - 2, 1); changed(false); }
      };
    }

    // ---- source region(s) for sfedit zcut: overview + zoomed sub-waveform with zero-crossing snap
    // sfedit zcut (CDP8 dev/editsf/cut.c find_zero) moves each end to the nearest sample where the sign changes: the
    // first sample of a new positive or negative run. Those samples are fixed points of find_zero, so a region snapped
    // here is cut exactly as shown. Times are written a quarter sample after the crossing, which rounds or truncates
    // to the same sample.
    const SNAP = [['rising', 'Rising zero crossings (− to +)'], ['any', 'Any zero crossing'], ['off', 'No snap (zcut still moves the ends)']];
    const samplesOf = () => ctx.source?.samples || new Float32Array(1);
    const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
    // Crossing sample indexes in [a, b): i where sample i starts a new sign run (rising: from negative to ≥ 0).
    function crossings(a, b, mode = snapMode) {
      const x = samplesOf(), out = [], lo = Math.max(1, a | 0), hi = Math.min(x.length, Math.ceil(b));
      let prev = 0; for (let k = lo - 1; k >= 0 && !prev; k--) prev = sign(x[k]);
      for (let i = lo; i < hi; i++) {
        const sg = sign(x[i]); if (!sg) continue;
        if (prev && sg !== prev && (mode !== 'rising' || sg > 0)) out.push(i);
        prev = sg;
      }
      return out;
    }
    const rate = () => ctx.source?.rate || 48000;
    const toTime = i => (i + .25) / rate();
    // Moves a time to the nearest zero crossing within 50 ms, unless snapping is off.
    function snapTime(t, mode = snapMode) {
      if (mode === 'off' || !ctx.source) return t;
      const c = t * rate(), span = rate() * .05, list = crossings(c - span, c + span, mode);
      if (!list.length) return t;
      return toTime(list.reduce((b, i) => Math.abs(i - c) < Math.abs(b - c) ? i : b));
    }
    const target = () => src === 1 ? region : regionFor(sel);
    function fitZoom() { const [a, b] = target(), d = ctx.source?.d || 1, m = Math.max((b - a) * .25, 128 / rate()); zoom = [Math.max(0, a - m), Math.min(d, b + m)]; }
    // Source view: waveform with the region of the cycle, or one region per vertex.
    function drawRegion() {
      const box = q('regionBox'); box.hidden = !(src === 1 || src === 3); if (box.hidden || !ctx.source) return;
      const s = surface(q('region')); if (!s) return; const {ctx: c, w, h} = s, a = ctx.source, d = a.d;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); CDP.util.waveform(s, a);
      const band = ([st, en], i, on, cc, W, H, t0, t1) => { const X = t => (t - t0) / (t1 - t0) * W; cc.fillStyle = src === 3 ? ink(i, 0, on ? .45 : .22) : '#aacbbe55'; cc.fillRect(X(st), 0, Math.max(1, X(en) - X(st)), H); if (src === 3) { cc.fillStyle = '#ffffff'; cc.font = '10px system-ui'; cc.fillText(String(i + 1), X(st) + 2, 11); } };
      const all = (cc, W, H, t0, t1) => { if (src === 1) band(region, 0, true, cc, W, H, t0, t1); else verts.forEach((_, i) => band(regionFor(i), i, i === sel, cc, W, H, t0, t1)); };
      all(c, w, h, 0, d);
      if (!zoom) fitZoom();
      c.strokeStyle = '#ffb178'; c.strokeRect(zoom[0] / d * w, 1, Math.max(2, (zoom[1] - zoom[0]) / d * w), h - 2);
      drawZoom(all);
      const [st, en] = target();
      if (document.activeElement !== q('regStart')) q('regStart').value = fmt(st, 6);
      if (document.activeElement !== q('regEnd')) q('regEnd').value = fmt(en, 6);
      const ms = (en - st) * 1000, cyc = crossings(st * rate() + 1, en * rate(), 'rising').length;
      q('regRead').textContent = (src === 3 ? 'Vertex ' + (sel + 1) + ': ' : '') + fmt(ms, 3) + ' ms · ' + Math.round((en - st) * rate()) + ' samples · ' +
        (snapMode === 'rising' ? (cyc + 1) + ' cycle' + (cyc ? 's' : '') + ' (rising to rising) · ≈ ' + fmt((cyc + 1) / (en - st), 1) + ' Hz' : cyc + ' rising crossing' + (cyc === 1 ? '' : 's') + ' inside');
    }
    // Zoomed source view: samples, zero crossings and region edges, scaled so that the loudest sample fills the
    // height.
    function drawZoom(all) {
      const s = surface(q('zoom')); if (!s) return; const {ctx: c, w, h} = s, x = samplesOf(), R = rate(), [t0, t1] = zoom;
      const a = Math.floor(t0 * R), b = Math.min(x.length, Math.ceil(t1 * R)), X = i => (i / R - t0) / (t1 - t0) * w;
      let peak = 1e-6; for (let i = a; i < b; i++) peak = Math.max(peak, Math.abs(x[i]));   // display gain: the window's peak fills the height
      const gain = Math.min(1 / peak, 1000), Y = v => h / 2 - v * gain * (h / 2 - 16);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      all(c, w, h, t0, t1);
      line(c, [0, h / 2], [w, h / 2], '#4f6e70');
      for (const i of crossings(a, b, 'any')) { const up = x[i] > 0; line(c, [X(i), up ? h / 2 - 14 : h / 2], [X(i), up ? h / 2 : h / 2 + 14], up ? '#9fe0a8' : '#5d7573'); }
      c.strokeStyle = '#c1d4b5'; c.beginPath();
      if (b - a <= w * 2) { for (let i = a; i < b; i++) i === a ? c.moveTo(X(i), Y(x[i])) : c.lineTo(X(i), Y(x[i])); c.stroke(); if (b - a <= w / 4) { c.fillStyle = '#c1d4b5'; for (let i = a; i < b; i++) c.fillRect(X(i) - 1.5, Y(x[i]) - 1.5, 3, 3); } }
      else { for (let px = 0; px < w; px++) { const i0 = a + Math.floor(px / w * (b - a)), i1 = a + Math.floor((px + 1) / w * (b - a)); let lo = 1, hi = -1; for (let i = i0; i <= i1 && i < b; i++) { lo = Math.min(lo, x[i]); hi = Math.max(hi, x[i]); } c.moveTo(px, Y(hi)); c.lineTo(px, Y(lo) + .6); } c.stroke(); }
      const [st, en] = target();
      for (const [t, lab] of [[st, 'start'], [en, 'end']]) { const px = (t - t0) / (t1 - t0) * w; line(c, [px, 0], [px, h], '#ffb178'); c.fillStyle = '#ffb178'; c.font = '11px system-ui'; c.fillText(lab, Math.min(px + 3, w - 30), 12); }
      c.fillStyle = '#9db5b0'; c.font = '10px ui-monospace,monospace'; c.fillText(fmt(t0, 4) + ' s · display ×' + fmt(gain, 1), 3, h - 4); const r = fmt(t1, 4) + ' s'; c.fillText(r, w - c.measureText(r).width - 3, h - 4);
    }
    // Sets the region of the cycle or of the selected vertex, in order and inside the source.
    function setRegion(st, en, snap = true) {
      const d = ctx.source?.d || 1;
      if (snap) { st = snapTime(st); en = snapTime(en); }
      st = clamp(st, 0, d); en = clamp(en, 0, d); if (en < st) [st, en] = [en, st];
      const r = [Math.round(st * 1e6) / 1e6, Math.round(en * 1e6) / 1e6];
      if (src === 1) region = r; else { while (regions.length < verts.length) regions.push(region.slice()); regions[sel] = r; }
      ctx.markChanged(); ctx.update();
    }
    // Makes the region one cycle longer or shorter, by rising zero crossings.
    function stepCycle(dir) {
      const [st, en] = target(), R = rate(), c = en * R;
      const list = dir > 0 ? crossings(c + 1, c + R * .2, 'rising') : crossings(Math.max(st * R + 1, c - R * .2), c - .5, 'rising');
      const i = dir > 0 ? list[0] : list.at(-1); if (i === undefined) return;
      setRegion(st, toTime(i), false); if (toTime(i) > zoom[1]) fitZoom();
    }
    // Dragging on the source view selects a new region.
    function wireRegion(canvas) {
      const t = e => { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * (ctx.source?.d || 1); };
      canvas.onpointerdown = e => { if (!ctx.source) return; drag = {region: t(e)}; canvas.setPointerCapture(e.pointerId); };
      canvas.onpointermove = e => { if (drag?.region !== undefined) { setRegion(drag.region, t(e)); fitZoom(); } };
      canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
    }
    // Pointer on the zoomed view: drag a region edge or select a new region.
    function wireZoom(canvas) {
      const t = e => { const r = canvas.getBoundingClientRect(); return zoom[0] + (e.clientX - r.left) / r.width * (zoom[1] - zoom[0]); };
      const px = (e, tt) => { const r = canvas.getBoundingClientRect(); return Math.abs((tt - zoom[0]) / (zoom[1] - zoom[0]) * r.width - (e.clientX - r.left)); };
      // Grabs an edge within 8 px, otherwise starts a new region.
      canvas.onpointerdown = e => {
        if (!ctx.source) return; const [st, en] = target(); canvas.setPointerCapture(e.pointerId);
        drag = px(e, st) < 8 ? {zoomEnd: 'start'} : px(e, en) < 8 ? {zoomEnd: 'end'} : {zoomNew: snapTime(t(e))};
      };
      // Moves the grabbed edge to the nearest zero crossing.
      canvas.onpointermove = e => {
        if (!drag || (!drag.zoomEnd && drag.zoomNew === undefined)) { const [st, en] = target(); canvas.style.cursor = px(e, st) < 8 || px(e, en) < 8 ? 'ew-resize' : 'crosshair'; return; }
        const [st, en] = target(), now = t(e);
        if (drag.zoomEnd === 'start') setRegion(snapTime(now), en, false);
        else if (drag.zoomEnd === 'end') setRegion(st, snapTime(now), false);
        else setRegion(drag.zoomNew, snapTime(now), false);
      };
      canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
      // The wheel zooms around the pointer; the window is at least 32 samples wide.
      canvas.onwheel = e => {
        e.preventDefault(); const d = ctx.source?.d || 1, at = t(e), k = e.deltaY > 0 ? 1.25 : 0.8, minW = 32 / rate();
        let w = clamp((zoom[1] - zoom[0]) * k, minW, d), a = at - (at - zoom[0]) * w / (zoom[1] - zoom[0]);
        a = clamp(a, 0, d - w); zoom = [a, a + w]; drawRegion();
      };
    }

    // ---- vertex table
    function table() {
      const body = q('rows'); if (!body) return; body.replaceChildren();
      const reg = src === 3;
      q('regHead').hidden = q('regHead2').hidden = !reg;
      verts.forEach((v, i) => {
        const num = (k) => el('input', {type: 'number', step: '0.01', min: -1, max: 1, value: v[k], 'aria-label': 'XYZ'[k] + ', vertex ' + (i + 1),
          onfocus: () => { sel = i; redraw(); },
          onchange: e => { const n = Number(e.target.value); if (!Number.isFinite(n)) return; remember(); const p = verts[i].slice(); p[k] = clamp(n, -1, 1); verts[i] = p.map(r3); changed(false); }});
        const tr = el('tr', {class: i === sel ? 'on' : ''},
          el('td', {class: 'mono', text: String(i + 1)}), el('td', {}, el('span', {style: 'display:inline-block;width:14px;height:14px;border-radius:7px;background:' + ink(i)})),
          el('td', {}, num(0)), el('td', {}, num(1)), el('td', {}, num(2)), el('td', {class: 'mono'}),
          ...(reg ? [el('td', {class: 'mono', text: fmt(regionFor(i)[0], 4)}), el('td', {class: 'mono', text: fmt(regionFor(i)[1], 4)})] : []),
          el('td', {}, el('button', {text: 'Remove', 'aria-label': 'Remove vertex ' + (i + 1), disabled: verts.length < 2, onclick: () => { remember(); verts.splice(i, 1); regions.splice(i, 1); sel = Math.min(sel, verts.length - 1); changed(true); }})));
        tr.onclick = () => { if (sel !== i) { sel = i; if (src === 3) zoom = null; redraw(); } };
        body.append(tr);
      });
      syncTable();
    }
    // Updates the vertex table without replacing the field that is being typed in.
    function syncTable() {
      const rows = q('rows')?.children || [];
      verts.forEach((v, i) => {
        const tr = rows[i]; if (!tr) return; tr.className = i === sel ? 'on' : '';
        tr.querySelectorAll('input').forEach((inp, k) => { if (document.activeElement !== inp) inp.value = v[k]; });
        const l = len(v); tr.children[5].textContent = fmt(l, 3) + (l > 1 + 1e-9 ? ' outside' : '');
        tr.children[5].className = 'mono' + (l > 1 + 1e-9 ? ' msg' : '');
        if (src === 3 && tr.children[6]) { tr.children[6].textContent = fmt(regionFor(i)[0], 4); tr.children[7].textContent = fmt(regionFor(i)[1], 4); }
      });
      if (q('z') && verts[sel]) { q('z').value = verts[sel][2]; q('zRead').textContent = 'Z of vertex ' + (sel + 1) + ': ' + fmt(verts[sel][2], 3); }
    }

    // ---- presets (they write vdat only)
    function applyPreset() {
      const kind = q('preset').value, size = clamp(Number(q('size').value) || .8, .05, 1), n = clamp(Math.round(Number(q('count').value) || 8), 1, 64);
      let list;
      if (SOLIDS[kind]) list = SOLIDS[kind]().map(v => v.map(c => c * size));
      else if (kind === 'Ring') list = Array.from({length: n}, (_, i) => [Math.cos(i / n * TAU) * size, Math.sin(i / n * TAU) * size, 0]);
      else if (kind === 'Helix') list = Array.from({length: n}, (_, i) => { const u = n > 1 ? i / (n - 1) : .5, a = u * 2 * TAU; return [(2 * u - 1) * .8 * size, Math.sin(a) * .55 * size, Math.cos(a) * .55 * size]; });
      else if (kind === 'Cloud') {
        const rnd = mulberry(Math.round(Number(q('seed').value) || 1)); list = [];
        while (list.length < n) { const v = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; if (len(v) <= 1) list.push(v.map(c => c * size)); }
      } else if (kind === 'Chord') {
        const words = q('chord').value.trim().split(/[\s,]+/).filter(Boolean), ms = words.map(midiOf), lo = V('plo', 0), hi = V('phi', 0);
        if (!ms.length || ms.some(m => !Number.isFinite(m))) { q('presetMsg').textContent = 'Type MIDI numbers or note names (C4 = 60), e.g. 60 64 67 or C4 E4 G4.'; return; }
        if (ms.some(m => m < Math.min(lo, hi) || m > Math.max(lo, hi))) { q('presetMsg').textContent = 'Every pitch must lie between plo and phi at 0 s (' + fmt(lo, 2) + ' to ' + fmt(hi, 2) + ').'; return; }
        list = ms.map((m, i) => {
          const y = clamp(2 * (m - lo) / (hi - lo) - 1, -.99, .99), u = ms.length > 1 ? i / (ms.length - 1) * 2 - 1 : 0;
          return [u * .9 * Math.sqrt(1 - y * y), y, 0];
        });
      }
      remember(); verts = list.map(v => v.map(r3)); regions = regions.slice(0, verts.length); sel = 0; cursor = 0;
      q('presetMsg').textContent = kind === 'Chord' ? 'Chord applied to the vertices. It is the starting state only: rotation changes the pitches. A pitch at plo or phi is placed 1% inside, because a vertex at Y = ±1 leaves no room for X.' : '';
      changed(true);
    }

    // ---- Spin: real-time cursor; follows the result player while it plays
    function stopSpin() { if (spin) { cancelAnimationFrame(spin.raf); spin = null; q('spin').textContent = 'Spin'; } }
    // Spin: plays the rotation in real time, or follows the rendered sound while it plays.
    function startSpin() {
      if (spin) { stopSpin(); redraw(); return; }
      const out = document.getElementById('outAudio'), t0 = performance.now(), c0 = cursor >= dur() ? 0 : cursor;
      spin = {}; q('spin').textContent = 'Stop';
      // One animation step of Spin.
      const tick = () => {
        cursor = out && !out.paused ? out.currentTime : c0 + (performance.now() - t0) / 1000;
        if (cursor >= dur()) { cursor = 0; stopSpin(); redraw(); return; }
        redraw(); spin.raf = requestAnimationFrame(tick);
      };
      tick();
    }
    function redraw() { const sch = schedule(); draw3d(sch); drawFront(sch); drawScore(sch); drawRing(sch); drawEnv(); drawRegion(); syncTable(); q('summary').textContent = summary(sch); }
    // Text summary: vertices, groups, events and event length.
    function summary(sch) {
      const n = verts.length, g = sch.groups.length;
      return n + ' vertices · ' + g + ' groups · ' + n * g + ' events · event length ' + fmt(evLen(), 4) + ' s' + (ctx.mode === 10 ? ' · mode 10 writes ' + g + ' files' : '');
    }

    function mount(holder) {
      const css = el('style', {text: '.crystal canvas{background:#172e31}.crystal .cry-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}.crystal table input[type=number]{width:6em}.crystal .cry3d,.crystal .cryfront{height:320px}.crystal .cryscore{height:220px}.crystal .cryenv{height:110px}.crystal .cryring{height:170px;max-width:220px}.crystal .cryregion{height:70px}.crystal .cryzoom{height:170px;cursor:crosshair}'});
      holder.append(css, el('div', {class: 'filterbank crystal', html:
        '<h3>Source cycle</h3>' +
        '<div class="controls"><label>Source (infile, read as one wavetable cycle) <select id="' + P + 'src">' + SRC.map((t, i) => '<option value="' + i + '">' + t + '</option>').join('') + '</select></label></div>' +
        '<p class="subtle">CDP reads the whole source file as ONE cycle of a wavetable and repeats it at each event’s pitch. A short file (one or a few waveform cycles) gives a clear tone; a long file is scanned very fast and sounds noisy. CDP first fades 2 ms in and out at the ends of the file, so the file must be at least 4 ms long.</p>' +
        '<div id="' + P + 'regionBox"><div class="lanehead"><strong>Region used as the cycle</strong><small id="' + P + 'regHint">drag on the waveform</small></div><canvas id="' + P + 'region" class="canvas cryregion" aria-label="Source region used as the cycle"></canvas>' +
        '<div class="lanehead"><strong>Zoom</strong><small>drag the start or end line, or drag a new region · wheel zooms · green ticks: rising zero crossings</small></div><canvas id="' + P + 'zoom" class="canvas cryzoom" aria-label="Zoomed source around the cycle region"></canvas>' +
        '<div class="controls"><label>Snap to <select id="' + P + 'snap">' + SNAP.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select></label><button id="' + P + 'fit">Zoom to region</button><button id="' + P + 'less">− 1 cycle</button><button id="' + P + 'more">+ 1 cycle</button></div>' +
        '<div class="controls"><label>Start <input type="number" id="' + P + 'regStart" step="0.0001" min="0" style="width:8em"> s</label><label>End <input type="number" id="' + P + 'regEnd" step="0.0001" min="0" style="width:8em"> s</label><span class="mono" id="' + P + 'regRead"></span></div>' +
        '<p class="subtle">The page runs <code>sfedit zcut 1 in.wav cycle.wav start end</code> first: zcut moves both ends to the nearest zero crossing (sign change), so the loop point of the cycle does not click. With snap on, the ends shown here are exactly where zcut cuts. Rising-to-rising gives whole cycles of a periodic sound. The command panel shows both steps.</p></div>' +
        '<div id="' + P + 'filesBox"><div class="controls"><label class="button">Load one mono file per vertex<input type="file" id="' + P + 'files" accept=".wav,audio/wav" multiple></label><span class="subtle" id="' + P + 'filesRead"></span></div>' +
        '<p class="subtle">Files are given to vertices in name order (vertex 1 = first name). CDP needs exactly one file per vertex.</p></div>' +
        '<h3>Crystal (vdat vertices)</h3>' +
        '<div class="controls"><label>Preset <select id="' + P + 'preset">' + ['Tetrahedron', 'Cube', 'Octahedron', 'Icosahedron', 'Ring', 'Helix', 'Cloud', 'Chord'].map(t => '<option>' + t + '</option>').join('') + '</select></label>' +
        '<label id="' + P + 'sizeBox">Size <input type="number" id="' + P + 'size" value="0.8" min="0.05" max="1" step="0.05"></label><label id="' + P + 'countBox">Vertices <input type="number" id="' + P + 'count" value="8" min="1" max="64" step="1"></label>' +
        '<label id="' + P + 'seedBox">Seed <input type="number" id="' + P + 'seed" value="1" min="1" step="1"></label><label id="' + P + 'chordBox">Chord (MIDI or note names) <input type="text" id="' + P + 'chord" value="C4 E4 G4 B4" style="width:11em"></label>' +
        '<button id="' + P + 'apply" title="Replace the vertices with the chosen preset. Nothing is saved or rendered.">Apply preset</button><button id="' + P + 'add">Add vertex</button><button id="' + P + 'undo">Undo</button><span class="subtle" id="' + P + 'presetMsg" role="status"></span></div>' +
        '<div class="cry-grid"><div><div class="lanehead"><strong>3-D view</strong><small>drag a dot: moves it in the screen plane · drag elsewhere: turns the view</small></div>' +
        '<canvas id="' + P + '3d" class="canvas cry3d" aria-label="Crystal in the unit sphere"></canvas>' +
        '<div class="controls"><button id="' + P + 'vFront">Front (X–Y)</button><button id="' + P + 'vTop">Top (X–Z)</button><button id="' + P + 'vSide">Side (Z–Y)</button><button id="' + P + 'vTurn">Turned</button><button id="' + P + 'spin" class="primary">Spin</button></div></div>' +
        '<div><div class="lanehead"><strong>Front view: time × pitch</strong><small>exact editor · Shift snaps to 0.05 · arrow keys 0.01 (Shift 0.1)</small></div>' +
        '<canvas id="' + P + 'front" class="canvas cryfront" tabindex="0" aria-label="Front view: X onset, Y pitch"></canvas>' +
        '<div class="controls"><label>Depth Z (far, filtered −1 … +1 close, octaves) <input type="range" id="' + P + 'z" min="-1" max="1" step="0.01" style="width:12em"></label><span class="mono" id="' + P + 'zRead"></span></div></div></div>' +
        '<div class="mono readout" id="' + P + 'read" role="status"></div>' +
        '<details open><summary><b>Vertices</b> <span class="subtle">· exact values, length must be ≤ 1</span></summary><div class="tablewrap"><table class="banktable"><thead><tr><th>#</th><th></th><th>X (onset, −1..1)</th><th>Y (pitch, −1..1)</th><th>Z (depth, −1..1)</th><th>Length</th><th id="' + P + 'regHead">Cycle start (s)</th><th id="' + P + 'regHead2">Cycle end (s)</th><th></th></tr></thead><tbody id="' + P + 'rows"></tbody></table></div></details>' +
        '<h3>Event score</h3><p class="subtle">Every event CDP will write, computed before rendering from the vertices, the rotation and the curves (crystal.c formulas). Colour = vertex, darker = far (filtered), lighter = close (octaves added). Shaded bands: each group’s twidth. Click an event to select its vertex; click or drag elsewhere to move the cursor; the 3-D view shows the crystal turned to that group.</p>' +
        '<div class="cry-grid" style="grid-template-columns:1fr auto"><canvas id="' + P + 'score" class="canvas cryscore" aria-label="Event score: time and MIDI pitch"></canvas>' +
        '<div id="' + P + 'ringBox"><canvas id="' + P + 'ring" class="canvas cryring" style="width:200px" aria-label="Output pair on the 8-channel ring"></canvas><div class="subtle">Pair at the cursor (modes 3–9)</div></div></div>' +
        '<div class="mono readout" id="' + P + 'scoreRead" role="status"></div><div class="mono readout" id="' + P + 'summary"></div>' +
        '<h3>Event envelope (vdat time–value pairs)</h3><div class="controls"><label>Event length (last time) <input type="number" id="' + P + 'evLen" min="0.001" step="0.01"> s</label><span class="subtle">Drag points · double-click adds one · Delete removes the point before the end · first and last value stay 0</span></div>' +
        '<canvas id="' + P + 'env" class="canvas cryenv" tabindex="0" aria-label="Event envelope"></canvas>' +
        '<div class="controls"><button id="' + P + 'save">Save vdat</button><label class="button">Load vdat<input type="file" id="' + P + 'load" accept=".txt,text/plain"></label><span class="subtle" id="' + P + 'fileMsg" role="status"></span></div>'}));
      q('src').onchange = e => { src = Number(e.target.value); zoom = null; showSrc(); table(); ctx.markChanged(); ctx.update(); };
      q('apply').onclick = applyPreset;
      // show only the fields the chosen preset uses
      const presetFields = () => {
        const k = q('preset').value;
        q('sizeBox').hidden = k === 'Chord';
        q('countBox').hidden = !['Ring', 'Helix', 'Cloud'].includes(k);
        q('seedBox').hidden = k !== 'Cloud';
        q('chordBox').hidden = k !== 'Chord';
      };
      q('preset').onchange = presetFields; presetFields();
      q('add').onclick = () => { remember(); verts.push([0, 0, 0]); sel = verts.length - 1; changed(true); };
      q('undo').onclick = () => { const u = undo.pop(); if (!u) return; ({verts, env, regions} = JSON.parse(u)); sel = Math.min(sel, verts.length - 1); q('evLen').value = fmt(evLen(), 4); changed(true); };
      q('z').oninput = e => { if (!verts[sel]) return; if (!drag?.z) { remember(); drag = {z: true}; } setVertex(sel, [verts[sel][0], verts[sel][1], Number(e.target.value)]); };
      q('z').onchange = () => { drag = null; };
      const views = {vFront: [0, 0], vTop: [0, Math.PI / 2], vSide: [-Math.PI / 2, 0], vTurn: [-.5, .35]};
      for (const [id, [yaw, pitch]] of Object.entries(views)) q(id).onclick = () => { view = {yaw, pitch}; redraw(); };
      q('spin').onclick = startSpin;
      q('evLen').onchange = e => { const n = Number(e.target.value), T = evLen(); if (!(n > 0)) return; remember(); env = env.map(([t, v]) => [r3(t * n / T * 1000) / 1000, v]); env[env.length - 1][0] = n; changed(false); };
      q('regStart').onchange = () => setRegion(Number(q('regStart').value), Number(q('regEnd').value));
      q('regEnd').onchange = () => setRegion(Number(q('regStart').value), Number(q('regEnd').value));
      // Loads one WAV per vertex, sorted by file name with numbers in numeric order.
      q('files').onchange = async e => {
        const list = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
        files = []; filesNote = '';
        for (const f of list) { try { const bytes = new Uint8Array(await f.arrayBuffer()), w = parseWave(bytes); files.push({name: f.name, bytes, channels: w.channels, d: w.d}); } catch (err) { filesNote = f.name + ': ' + err.message; } }
        e.target.value = ''; ctx.markChanged(); ctx.update();
      };
      q('save').onclick = () => download('vdat.txt', vdat(), 'text/plain');
      q('load').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { q('fileMsg').textContent = loadText('/vdat.txt', await f.text()); } catch (err) { q('fileMsg').textContent = err.message; } e.target.value = ''; };
      wire3d(q('3d')); wireFront(q('front')); wireScore(q('score')); wireEnv(q('env')); wireRegion(q('region')); wireZoom(q('zoom'));
      q('snap').onchange = e => { snapMode = e.target.value; drawRegion(); };
      q('fit').onclick = () => { fitZoom(); drawRegion(); };
      q('more').onclick = () => stepCycle(1); q('less').onclick = () => stepCycle(-1);
      q('evLen').value = fmt(evLen(), 4);
      showSrc(); table();
      new ResizeObserver(() => redraw()).observe(q('3d'));
    }
    function showSrc() { q('src').value = String(src); q('filesBox').hidden = src !== 2; q('regionBox').hidden = !(src === 1 || src === 3); }
    function update() {
      if (!q('rows')) return;
      if (q('rows').children.length !== verts.length) table();
      q('filesRead').textContent = files.length ? files.length + ' file' + (files.length > 1 ? 's' : '') + ' for ' + verts.length + ' vertices: ' + files.map((f, i) => (i + 1) + ' ' + f.name).join(', ') + (filesNote ? ' · ' + filesNote : '') : 'No files loaded.' + (filesNote ? ' ' + filesNote : '');
      redraw();
    }
    // ---- vdat text, as CDP reads it
    function vdat() { return verts.map(v => v.map(cdpNumber).join(' ')).join('\n') + '\n' + env.map(([t, v]) => cdpNumber(t) + ' ' + cdpNumber(v)).join('\n') + '\n'; }
    // Reads a vertex and envelope file made for CDP.
    function parse(text) {
      const vs = [], ev = [];
      text.split(/\r?\n/).forEach((raw, i) => {
        const row = raw.trim(); if (!row || row.startsWith(';')) return;
        const n = row.split(/\s+/).map(Number);
        if (n.some(x => !Number.isFinite(x))) throw Error('Row ' + (i + 1) + ' is not numbers.');
        if (n.length === 3 && !ev.length) vs.push(n);
        else { if (!vs.length) throw Error('Row ' + (i + 1) + ': vertex triples (X Y Z) must come first.'); for (let k = 0; k < n.length; k += 2) ev.push([n[k], n[k + 1]]); }
      });
      if (!vs.length) throw Error('No vertex triples found.');
      if (ev.length < 2 || ev.some(p => p[1] === undefined)) throw Error('The envelope needs time–value pairs after the vertices.');
      return {vs, ev};
    }
    function loadText(name, text) {
      if (name !== '/vdat.txt') return undefined;
      const {vs, ev} = parse(text); remember(); verts = vs; env = ev; sel = 0; cursor = 0; regions = regions.slice(0, vs.length);
      if (q('evLen')) q('evLen').value = fmt(evLen(), 4);
      table(); return vs.length + ' vertices, ' + ev.length + ' envelope points';
    }
    function problem() {
      const bad = verts.findIndex(v => v.some(c => c < -1 || c > 1) || len(v) > 1 + 1e-9);
      if (bad >= 0) return 'Vertex ' + (bad + 1) + ' lies outside the unit sphere (X² + Y² + Z² must be at most 1).';
      if (env[0][0] !== 0) return 'The envelope must start at time 0.';
      if (env.some((p, i) => i && p[0] <= env[i - 1][0])) return 'Envelope times must increase.';
      if (env[0][1] !== 0 || env.at(-1)[1] !== 0) return 'The first and last envelope values must be 0.';
      if (env.some(p => p[1] < 0 || p[1] > 1)) return 'Envelope values must be 0 to 1.';
      if (ctx.source && ctx.source.d < .004 && src === 0) return 'The source must be at least 4 ms long.';
      if (src === 2) {
        if (files.length !== verts.length) return 'Load one mono file per vertex: ' + verts.length + ' needed, ' + files.length + ' loaded.';
        const f = files.find(x => x.channels !== 1 || x.d < .004); if (f) return f.name + ' must be mono and at least 4 ms long.';
      }
      if (src === 1 || src === 3) {
        const d = ctx.source?.d ?? Infinity, list = src === 1 ? [region] : verts.map((_, i) => regionFor(i));
        const k = list.findIndex(([a, b]) => b - a < .005 || b > d + 1e-9);
        if (k >= 0) return (src === 3 ? 'Vertex ' + (k + 1) + ': the' : 'The') + ' cycle region must be at least 5 ms long and inside the source.';
      }
      const lo = S.pass ?? 400, hi = S.stop ?? 800;
      if (Math.abs(hi - lo) < 50) return 'Pass and stop bands must be at least 50 Hz apart.';
      if (!ctx.curves.lane('plo')?.curve && !ctx.curves.lane('phi')?.curve && V('plo', 0) === V('phi', 0)) return 'plo and phi must differ (zero pitch range).';
      if (dur() < V('tstep', 0)) return 'dur must be at least the first tstep.';
      if (dur() < V('twidth', 0)) return 'dur must be at least the first twidth.';
      return '';
    }
    // ---- the render: optional sfedit zcut steps, then crystal rotate
    function inputNames() {
      if (src === 0) return ['/in.wav'];
      if (src === 1) return ['/cycle.wav'];
      return verts.map((_, i) => (src === 2 ? '/v' : '/cycle') + (i + 1) + '.wav');
    }
    function inputFiles() {
      const names = inputNames(), main = ctx.source?.bytes;
      return Object.fromEntries(names.map((n, i) => [n, src === 2 ? files[i]?.bytes || main : main]));
    }
    // The SFEDIT ZCUT commands that cut the picked regions out of the source before CRYSTAL runs.
    function zcuts() {
      if (src === 1) return [{out: '/cycle.wav', argv: ['zcut', '1', '/in.wav', '/cycle.wav', cdpNumber(region[0]), cdpNumber(region[1])]}];
      if (src === 3) return verts.map((_, i) => ({out: '/cycle' + (i + 1) + '.wav', argv: ['zcut', '1', '/in.wav', '/cycle' + (i + 1) + '.wav', cdpNumber(regionFor(i)[0]), cdpNumber(regionFor(i)[1])]}));
      return [];
    }
    // The render job: the zero-crossing cuts, then CRYSTAL with the inputs that match the chosen source type.
    function renderJob() {
      const {argv, tables} = ctx.command(), cuts = zcuts();
      const inputs = src === 0 ? {'/in.wav': ctx.source.bytes} : src === 2 ? inputFiles() : {'/in.wav': ctx.source.bytes};
      const text = cuts.map(z => 'sfedit ' + z.argv.join(' ')).concat('crystal ' + argv.join(' ')).join('\n');
      return {message: {custom: 'crystal', argv, tables, inputs, zcuts: cuts}, commandText: text, tables};
    }
    const save = () => ({crystal: {verts, env, src, region, regions}});
    function restore(p) {
      const c = p.crystal; if (!c) return;
      if (Array.isArray(c.verts) && c.verts.length) verts = c.verts.map(v => v.map(Number));
      if (Array.isArray(c.env) && c.env.length > 1) env = c.env.map(v => v.map(Number));
      if (Number.isInteger(c.src)) src = clamp(c.src, 0, 3);
      if (Array.isArray(c.region)) region = c.region.map(Number);
      if (Array.isArray(c.regions)) regions = c.regions.map(r => r.map(Number));
      sel = 0; cursor = 0; if (q('src')) { showSrc(); q('evLen').value = fmt(evLen(), 4); table(); }
    }
    return {mount, update, problem, argument: tables => { tables['/vdat.txt'] = vdat(); return '/vdat.txt'; }, loadText, inputFiles, renderJob, save, restore,
      get schedule() { return schedule(); }, get vertices() { return verts; }, pair: k => pairOf(k)};
  };

  const MODES = ['Mono', 'Stereo (X pans left to right)', '8 channels: pair 1–3', '8 channels: pair steps clockwise', '8 channels: pair steps anticlockwise',
    '8 channels: pair steps at random', '8 channels: adjacent pair steps clockwise', '8 channels: adjacent pair steps anticlockwise', '8 channels: adjacent pair steps at random', 'Stereo: one file per group'];
  const opt = (id, flag, desc, range, dflt, unit) => ({id, native: id, flag, type: 'number', desc, unit, range, optional: true, init: null, note: 'blank uses CDP default ' + dflt, value: s => cdpNumber(s[id])});
  CDP.process({
    key: 'crystal', processId: 'cdp.multichannel.crystal', title: 'CRYSTAL', program: 'crystal', argv0: 'rotate', engine: ['crystal', 'sfedit'],
    paths: {cdp: 'Time domain › MULTICHANNEL › CRYSTAL', command: 'crystal rotate'}, manual: 'crystal', mono: true, dataPanel: 'editor', commonBeforeModules: true,
    intro: 'Each vertex of a crystal in the unit sphere makes one sound event: X sets when it starts within the group, Y its pitch, Z its depth (far = filtered, close = octaves added). Every tstep the crystal turns and plays again.',
    modes: MODES.map(label => ({label})),
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [.1, 7200], rangeText: '0.1–7200 s, at least the first tstep and twidth', init: 20},
    params: [
      {id: 'rota', native: 'rota', type: 'curve', desc: 'Rotation in the XY plane', unit: 'rev/s', range: [-10, 10], rangeText: '−10 to 10 rev/s', init: .1},
      {id: 'rotb', native: 'rotb', type: 'curve', desc: 'Rotation in the XZ plane', unit: 'rev/s', range: [-10, 10], rangeText: '−10 to 10 rev/s', init: .1},
      {id: 'twidth', native: 'twidth', type: 'curve', desc: 'Onset spread of a group', unit: 's', range: [.01, 3600], rangeText: '0.01–3600 s', init: 1, view: [.01, 4]},
      {id: 'tstep', native: 'tstep', type: 'curve', desc: 'Time between groups', unit: 's', range: [.01, 3600], rangeText: '0.01–3600 s', init: 1, view: [.01, 4]},
      {id: 'plo', native: 'plo', type: 'curve', desc: 'Lowest pitch', unit: 'MIDI', range: [0, 127], rangeText: '0–127', init: 36},
      {id: 'phi', native: 'phi', type: 'curve', desc: 'Highest pitch', unit: 'MIDI', range: [0, 127], rangeText: '0–127', init: 72},
      opt('pass', '-p', 'Low-pass pass band (far events)', [16, 4000], 400, 'Hz'),
      opt('stop', '-s', 'Low-pass stop band (far events)', [50, 8000], 800, 'Hz'),
      opt('fatt', '-a', 'Filter attenuation at the stop band', [-96, 0], -60, 'dB'),
      opt('fpresc', '-P', 'Gain before the filter', [0, 1], .9),
      opt('fslope', '-F', 'Slope of the filtered mix (depth)', [.1, 10], .7),
      opt('sslope', '-S', 'Slope of the octave stack (closeness)', [.1, 10], .7)
    ],
    modules: [{use: 'crystal'}, {use: 'multichannelMonitor'}, {use: 'numberedWavs', modes: [10], label: 'Group file'}],
    argv: ['@module:crystal', 'rota', 'rotb', 'twidth', 'tstep', '@duration', 'plo', 'phi', 'pass', 'stop', 'fatt', 'fpresc', 'fslope', 'sslope'],
    outPattern: '^out\\d*\\.wav$',
    workerCode: function (CUSTOM) {
      // crystal: optional sfedit zcut steps (region of the source → cycle file), then crystal rotate.
      // Each step loads only its own side module.
      CUSTOM.crystal = async (data, run, stdout) => {
        const step = (prog, argv, inputs, tables, out) => cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, stdout, stdout, out);
        const inputs = {...data.inputs};
        for (const z of data.zcuts) {
          const [o] = await step('sfedit', z.argv, {'/in.wav': data.inputs['/in.wav']}, {}, new RegExp('^' + z.out.slice(1).replace('.', '\\.') + '$'));
          inputs[z.out] = o.bytes;
        }
        if (data.zcuts.length) delete inputs['/in.wav'];
        const outs = await step('crystal', data.argv, inputs, data.tables, /^out\d*\.wav$/);
        return {outs};
      };
    },
    notes: [
      {id: 'CRYSTAL-001', text: 'Behaviour. CDP fades 2 ms in and out at both ends of every source file (dovetail in crystal.c) before it reads the file as one wavetable cycle, and refuses a file shorter than 4 ms. With a short cycle the fades change the waveform noticeably; a region of a few cycles keeps more of the original shape.'},
      {id: 'CRYSTAL-002', text: 'Documentation. The usage text lists FOG (generic name for output files) and OUTCNT (number of rotated sets); neither is a command-line argument. In mode 10 CDP names the files after the output name with 0, 1, 2 … added (out0.wav, out1.wav …), one per group; the count follows from dur and tstep.'},
      {id: 'CRYSTAL-003', text: 'Documentation. The usage text says X² + Y² + Z² < 1; the file reader accepts a vertex of length exactly 1 and refuses only a longer one. The editor follows the reader.'},
      {id: 'CRYSTAL-005', text: 'Engine fault. In modes 4, 5, 7 and 8 CDP steps the channel pair during its first pass (level check) as well as during the output pass, and does not reset it in between. The written file therefore starts as many steps on as there are groups: with 4 groups, mode 4 starts on 5–7, not 1–3 (6 groups: 7–1). The event score and the ring show the pairs CDP actually uses. Modes 6 and 9 continue their random sequence in the same way.'},
      {id: 'CRYSTAL-004', text: 'Behaviour. Modes 6 and 9 choose the channel pair with drand48 without setting a seed, so the random order is the same on every run. The event score marks these pairs “?”.'}
    ]
  });
})();
