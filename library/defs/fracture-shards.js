// FRACTURE+ · Envelope shards view (process-specific interface module, CDP.modules.fractureShards).
// A. Envelope cards: the ETAB file (one line per time: the time, then 7 time–level pairs inside a fragment). Each line is
//    a small card on a time ruler. Click a card to edit it in the large editor; drag a card along the ruler for its time
//    (the first stays at 0, the order is kept); double-click empty ruler space to add a card there (a copy of the one
//    before it); "Delete card" removes the selected one (not the first). In the large editor the first and last points
//    stay at (0, 0) and (1, 0), times stay increasing, levels stay in 0–1, and at least one point stays at 1 (CDP's
//    rules). The ETAB text panel stays in sync both ways.
// B. Streams: the output speakers with the STRMS stream positions as spokes, as new/fracture.c assigns them (ring:
//    stream n at chns × n / strms; linear array (-l) or 2 channels: (chns − 1) × n / (strms − 1)), panned between the two
//    speakers on either side. After the render each speaker shows the level that came out of it.
//    Mode 2: CNTRE and the front line at the time shown (FRNT: 1 = at CNTRE, 0 = across the middle, −1 = at the opposite
//    speaker, 2 = infinitely far beyond CNTRE), with the DEPTH band behind it, and ZPOINT / LOPNT marked on the CNTRE
//    axis outside the ring (0 = ring edge, 1 = infinity).
// Options: none.
(() => {
  const {el, surface, clamp, fmt, parseWave} = CDP.util;
  const TAU = 2 * Math.PI;
  const parse = text => text.split(/\r?\n/).map(r => r.trim()).filter(r => r && !r.startsWith(';')).map(r => r.split(/\s+/).map(Number));
  const valid = rows => rows.length && rows.every(r => r.length === 15 && r.every(Number.isFinite));
  const num = v => String(Math.round(v * 10000) / 10000);
  const serialise = rows => rows.map(r => r.map(num).join(' ')).join('\n') + '\n';

  // MODULE: Fracture shards. Draws each row of the ETAB data as an envelope card and writes edits back to that text.
  CDP.modules.fractureShards = function (ctx) {
    const S = ctx.state;
    let cards, editor, ring, info, delBtn, rows = null, sel = 0, last = '', drag = null, viewT = 0, measured = null;
    const etab = () => ctx.module('etab');
    // Reads the ETAB text again when it has changed.
    function read() {
      const text = etab()?.text() ?? ''; if (text === last && rows) return;
      const r = parse(text); rows = valid(r) ? r : null; last = text; if (rows) sel = Math.min(sel, rows.length - 1);
    }
    function write() { last = serialise(rows); etab().setText(last); }
    const T = () => Math.max(ctx.curves?.duration || 0, ctx.source?.d || 0, rows ? rows.at(-1)[0] * 1.1 : 0, .1);
    const pts = r => Array.from({length: 7}, (_, i) => [r[1 + 2 * i], r[2 + 2 * i]]);

    // Draws one fragment envelope.
    function drawEnv(c, x0, y0, w, h, r, big) {
      const p = pts(r), X = t => x0 + t * w, Y = v => y0 + h - v * h;
      c.strokeStyle = '#2f4a4c'; c.strokeRect(x0, y0, w, h);
      c.beginPath(); p.forEach(([t, v], i) => i ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v))); c.lineTo(X(1), Y(0)); c.lineTo(X(0), Y(0));
      c.fillStyle = '#ffb17833'; c.fill();
      c.beginPath(); p.forEach(([t, v], i) => i ? c.lineTo(X(t), Y(v)) : c.moveTo(X(t), Y(v))); c.strokeStyle = '#ffb178'; c.lineWidth = big ? 2 : 1.5; c.stroke(); c.lineWidth = 1;
      if (big) p.forEach(([t, v], i) => { const fixed = i === 0 || i === 6; c.fillStyle = fixed ? '#6f8e8a' : v === 1 ? '#ffd54f' : '#e8efe7'; c.beginPath(); c.arc(X(t), Y(v), fixed ? 4 : 6, 0, TAU); c.fill(); });
    }
    // Card strip: one envelope per row, placed at the row's time.
    function drawCards() {
      const s = surface(cards); if (!s) return; const {ctx: c, w, h} = s, L = 12, Rm = 70, x = t => L + clamp(t / T(), 0, 1) * (w - L - Rm);
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      if (!rows) { c.fillText('The ETAB text is not valid: fix it in the panel to edit the cards.', 8, 20); cards.dataset.geom = '{}'; return; }
      const cw = 56, ch = h - 36, boxes = rows.map((r, i) => ({x: x(r[0]), y: 6, w: cw, h: ch, i}));
      c.strokeStyle = '#4f6e70'; c.beginPath(); c.moveTo(L, h - 22); c.lineTo(w - Rm + cw, h - 22); c.stroke();
      boxes.forEach(b => {
        c.fillStyle = b.i === sel ? '#29484b' : '#1f3a3d'; c.fillRect(b.x, b.y, b.w, b.h);
        drawEnv(c, b.x + 3, b.y + 3, b.w - 6, b.h - 6, rows[b.i], false);
        if (b.i === sel) { c.strokeStyle = '#ffd54f'; c.lineWidth = 2; c.strokeRect(b.x, b.y, b.w, b.h); c.lineWidth = 1; }
        c.strokeStyle = '#ffd54f'; c.beginPath(); c.moveTo(b.x, b.y + b.h); c.lineTo(b.x, h - 18); c.stroke();
        c.fillStyle = '#e8efe7'; c.textAlign = 'start'; c.fillText(fmt(rows[b.i][0], 3) + ' s', b.x + 2, h - 6);
      });
      c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x(viewT), h - 26); c.lineTo(x(viewT), h - 16); c.stroke();
      cards.dataset.geom = JSON.stringify({L, Rm, T: T(), boxes});
    }
    // Large view of the selected envelope with its editable points.
    function drawEditor() {
      const s = surface(editor); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (!rows) { editor.dataset.geom = '{}'; return; }
      const g = {x0: 40, y0: 14, w: w - 60, h: h - 40};
      drawEnv(c, g.x0, g.y0, g.w, g.h, rows[sel], true);
      c.fillStyle = '#9db5b0'; c.font = '11px ui-monospace,monospace'; c.textAlign = 'end'; c.fillText('1', g.x0 - 6, g.y0 + 4); c.fillText('0', g.x0 - 6, g.y0 + g.h);
      c.textAlign = 'start'; c.fillText('fragment start', g.x0, h - 8); c.textAlign = 'end'; c.fillText('fragment end', g.x0 + g.w, h - 8);
      c.textAlign = 'center'; c.fillStyle = '#e8efe7'; c.fillText('card ' + (sel + 1) + ' of ' + rows.length + ' · from ' + fmt(rows[sel][0], 3) + ' s', g.x0 + g.w / 2, h - 8);
      editor.dataset.geom = JSON.stringify(g);
    }

    // Stream positions (new/fracture.c): speaker index (0-based, fractional) of each stream.
    function streams() {
      const n = Math.round(S.chns), m = Math.round(S.strms), linear = (ctx.mode === 1 && S.linear) || n === 2;
      if (m === n) return Array.from({length: m}, (_, k) => k);
      return Array.from({length: m}, (_, k) => linear ? (n - 1) * k / (m - 1) : n * k / m);
    }
    // Speaker view: the possible positions of the fragments and, after a render, the measured level per channel.
    function drawRing() {
      const s = surface(ring); if (!s) return; const {ctx: c, w, h} = s, n = Math.round(S.chns), cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 52;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      const linear = (ctx.mode === 1 && S.linear) || n === 2;
      const spk = k => linear ? [cx - R + 2 * R * k / Math.max(1, n - 1), cy] : [cx + R * Math.sin(k / n * TAU), cy - R * Math.cos(k / n * TAU)];
      const at = p => { const a = Math.floor(p), f = p - a, [x1, y1] = spk(a % n), [x2, y2] = spk((a + 1) % n); return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]; };
      if (ctx.mode === 2) {   // front line, depth band, ZPOINT and LOPNT on the CNTRE axis
        const cn = clamp(Math.round(S.cntre) || 1, 1, n), a = (cn - 1) / n * TAU, ux = Math.sin(a), uy = -Math.cos(a);
        const f = ctx.curves?.lane('frnt') ? ctx.curves.valueAt('frnt', viewT) : Number(S.frnt) || 0;
        const out = d => R * (1 + 1.4 * d);   // distance beyond the ring, 0 = edge … 1 = infinity (drawn compressed)
        const dist = f > 1 ? out(Math.min(.98, f - 1)) : f * R, back = Number(S.depth) * 2 * R;
        const line = (d, colour, width, label, along = 0) => {   // along: label offset along the line (keeps labels apart)
          const px = cx + ux * d, py = cy + uy * d, L = R * 1.3;
          c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(px - uy * L, py + ux * L); c.lineTo(px + uy * L, py - ux * L); c.stroke(); c.lineWidth = 1;
          if (label) { c.fillStyle = colour; c.fillText(label, px + ux * 14 - uy * along, py + uy * 14 + ux * along); }
        };
        c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
        const dEnd = dist - back; c.fillStyle = '#ffd54f22';
        c.beginPath(); const L = R * 1.3;
        [[dist, -1], [dist, 1], [dEnd, 1], [dEnd, -1]].forEach(([d, sg], i) => { const px = cx + ux * d + sg * -uy * L, py = cy + uy * d + sg * ux * L; i ? c.lineTo(px, py) : c.moveTo(px, py); });
        c.fill(); c.restore();
        line(out(Number(S.zpoint)), '#7fb8ffaa', 1, 'ZPOINT', R * .5); line(out(Number(S.lopnt)), '#c49cffaa', 1, 'LOPNT', -R * .5);
        line(dist, '#ffd54f', 3, 'front ' + fmt(f, 2));
        c.fillStyle = '#9db5b0'; c.textAlign = 'start'; c.fillText('mode 2 at ' + fmt(viewT, 2) + ' s (move over the card ruler) · band = DEPTH behind the front', 8, h - 8); c.textAlign = 'center';
      }
      if (!linear) { c.strokeStyle = '#4f6e70'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); }
      streams().forEach(p => { const [x, y] = at(p); c.strokeStyle = '#ffb17899'; c.beginPath(); c.moveTo(linear ? x : cx, linear ? cy + 40 : cy); c.lineTo(x, y); c.stroke();
        c.fillStyle = '#ffb178'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); });
      const peak = measured ? Math.max(...measured, 1e-9) : 0;
      for (let k = 0; k < n; k++) {
        const [x, y] = spk(k), centre = ctx.mode === 2 && k + 1 === Math.round(S.cntre);
        c.fillStyle = centre ? '#c98a4b' : '#2f4a4c'; c.strokeStyle = centre ? '#ffd0a0' : '#6f8e8a'; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#e8efe7'; c.fillText(String(k + 1), x, y + 4);
        if (measured) { const v = measured[k] / peak, bx = linear ? x - 4 : x + (x - cx) / R * 18 - 4, by = linear ? y - 16 : y + (y - cy) / R * 18; c.fillStyle = '#8fe39f'; c.fillRect(bx, by - 26 * v, 8, 26 * v); }
      }
      c.textAlign = 'start'; c.fillStyle = '#e8efe7'; c.fillText(Math.round(S.strms) + ' streams on ' + n + ' channels' + (measured ? ' · green: measured level per speaker' : ''), 8, 16);
      ring.dataset.geom = JSON.stringify({cx, cy, R});
    }
    // Status line: the active card and the envelope depth and stack at the viewed time.
    function say() {
      if (!rows) { info.textContent = ''; return; }
      const e = ctx.curves?.lane('edpth') ? ctx.curves.valueAt('edpth', viewT) : Number(S.edpth);
      const k = ctx.curves?.lane('stkint') ? ctx.curves.valueAt('stkint', viewT) : Number(S.stkint);
      info.textContent = 'At ' + fmt(viewT, 2) + ' s: card ' + (rows.reduce((m, r, i) => r[0] <= viewT ? i : m, 0) + 1) + ' · EDPTH ' + fmt(e, 2) +
        (e < 1 ? ' (the envelope cuts down to ' + fmt(1 - e, 2) + ' of full level between fragments)' : e > 1 ? ' (stack: up to ' + fmt(e - 1, 2) + ' transposed copies at ' + fmt(k || 12, 2) + ' semitones)' : ' (full envelope, no stack)');
      delBtn.disabled = sel === 0;
    }
    function redraw() { read(); drawCards(); drawEditor(); drawRing(); say(); }

    const pointer = (cv, e) => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, g: JSON.parse(cv.dataset.geom || '{}')}; };
    const timeAt = p => clamp((p.x - p.g.L) / Math.max(1, p.w - p.g.L - p.g.Rm), 0, 1) * p.g.T;
    // Selects a card; every card except the first can then be dragged in time.
    function cardsDown(e) {
      const p = pointer(cards, e); if (!p.g.boxes) return;
      const hit = p.g.boxes.slice().reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (hit) { sel = hit.i; if (hit.i > 0) { drag = {card: hit.i, dx: p.x - hit.x}; cards.setPointerCapture(e.pointerId); } redraw(); }
    }
    // A dragged card stays between its neighbours. Without a card the pointer moves the viewed time.
    function cardsMove(e) {
      const p = pointer(cards, e); if (!p.g.boxes) return;
      if (drag?.card) {
        const i = drag.card, lo = rows[i - 1][0] + .001, hi = rows[i + 1] ? rows[i + 1][0] - .001 : Infinity;
        rows[i][0] = Math.round(clamp(timeAt({...p, x: p.x - drag.dx}), lo, hi) * 1000) / 1000; write(); return;
      }
      viewT = timeAt(p); drawCards(); drawRing(); say();
    }
    // Double-click adds a copy of the previous card at that time.
    function cardsDouble(e) {
      const p = pointer(cards, e); if (!rows || p.g.boxes?.some(b => p.x >= b.x && p.x <= b.x + b.w)) return;
      const t = Math.round(timeAt(p) * 1000) / 1000; if (rows.some(r => Math.abs(r[0] - t) < .001)) return;
      const k = rows.reduce((m, r, i) => r[0] < t ? i : m, 0), copy = rows[k].slice(); copy[0] = t;
      rows.splice(k + 1, 0, copy); sel = k + 1; write();
    }
    // Grabs an envelope point; the first and last points are fixed.
    function editorDown(e) {
      const p = pointer(editor, e), g = p.g; if (!g.w) return;
      const ps = pts(rows[sel]); let best = -1, d = 14;
      ps.forEach(([t, v], i) => { if (i === 0 || i === 6) return; const dd = Math.hypot(g.x0 + t * g.w - p.x, g.y0 + g.h - v * g.h - p.y); if (dd < d) { d = dd; best = i; } });
      if (best > 0) { drag = {point: best}; editor.setPointerCapture(e.pointerId); }
    }
    // Moves the point between its neighbours. CDP needs one point at full level.
    function editorMove(e) {
      if (!drag?.point) return;
      const p = pointer(editor, e), g = p.g, i = drag.point, r = rows[sel], ps = pts(r);
      const t = clamp((p.x - g.x0) / g.w, ps[i - 1][0] + .001, ps[i + 1][0] - .001);
      let v = clamp((g.y0 + g.h - p.y) / g.h, 0, 1); if (v > .98) v = 1;
      const otherPeak = ps.some(([, lv], k) => k !== i && lv === 1);
      if (!otherPeak) v = 1;   // CDP: the envelope must reach 1; the only peak moves in time only
      r[1 + 2 * i] = Math.round(t * 1000) / 1000; r[2 + 2 * i] = Math.round(v * 1000) / 1000; write();
    }
    const stop = () => { drag = null; };

    return {
      mount(holder) {
        cards = el('canvas', {id: 'frCards', class: 'canvas lane', style: 'height: 96px; touch-action: none', role: 'img', 'aria-label': 'Envelope cards of the ETAB file on a time ruler'});
        editor = el('canvas', {id: 'frEnv', class: 'canvas lane', style: 'height: 200px; touch-action: none', role: 'img', 'aria-label': 'The selected envelope card, editable'});
        ring = el('canvas', {id: 'frRing', class: 'canvas lane', style: 'height: clamp(260px, 36vh, 360px)', role: 'img', 'aria-label': 'Output speakers with the stream positions'});
        delBtn = el('button', {type: 'button', id: 'frDelete', text: 'Delete card', onclick: () => { if (rows && sel > 0) { rows.splice(sel, 1); sel--; write(); } }});
        info = el('output', {id: 'frInfo'});
        holder.append(el('h3', {text: 'Envelope cards (ETAB)'}), cards, editor, el('div', {class: 'controls'}, delBtn), info, el('h3', {text: 'Streams'}), ring,
          el('p', {class: 'subtle', text: 'Each card is one ETAB line: the envelope given to fragments from its time on. Click a card to edit it below; drag a card along the ruler to change its time; double-click empty ruler space to add a card. ' +
            'In the editor drag the middle points; the ends stay at 0 and the last point at 1 cannot leave level 1 (CDP requires a peak of 1). The ETAB panel follows. ' +
            'Streams: the spokes are where new/fracture.c places the STRMS streams among the channels; after the render, green bars show the level each speaker received.'}));
        new ResizeObserver(redraw).observe(cards);
        cards.onpointerdown = cardsDown; cards.onpointermove = cardsMove; cards.onpointerup = cards.onpointercancel = stop; cards.ondblclick = cardsDouble;
        editor.onpointerdown = editorDown; editor.onpointermove = editorMove; editor.onpointerup = editor.onpointercancel = stop;
      },
      sourceLoaded() { measured = null; redraw(); },
      update() { redraw(); },
      // After a render: the level of each output channel.
      rendered(data) {
        if (!data?.out) return;
        const pcm = parseWave(data.out, false, true).pcm; measured = pcm.map(ch => { let a = 0; for (let i = 0; i < ch.length; i++) a += ch[i] * ch[i]; return Math.sqrt(a / Math.max(1, ch.length)); });
        drawRing();
      },
      streams, get rows() { read(); return rows; }, get measured() { return measured; }, select(i) { sel = i; redraw(); }
    };
  };
})();
