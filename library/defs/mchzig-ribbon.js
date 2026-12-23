// MCHZIG+ · Zigzag ribbon (process-specific interface module, CDP.modules.mchzigRibbon).
// A. Ribbon: output time across, source time up. Mode 1: the zone START–END that CDP zigzags in (legs MINZIG–MAXZIG
//    long, reading forwards and backwards; it starts at the file start and ends at the file end). CDP rolls its own
//    zigzag at render time, so the page cannot show it in advance; "Draw a zigzag" rolls one by the same rules for you to
//    keep, and "Use it in mode 2" moves to mode 2 with that zigzag as the time file (the same program reads it exactly).
//    Mode 2: the time file's zigzag, exact: each leg reads from one listed time to the next, output time = the sum of the
//    leg lengths. Drag a corner up or down to change that time; the time file follows.
// B. After the render: the level of every output channel over time, so each leg shows the channel it went to.
// MCHZIG-003 (standalone/mchzig.c): mode 1 reads the seed only when vflag 0 is set, and vflag 0 is the -a switch. Without
// -a a seed has no effect and every run differs; the page warns when a seed is set without -a.
(() => {
  const {el, surface, clamp, fmt, parseWave} = CDP.util;
  const TAU = 2 * Math.PI;

  // MODULE: Zigzag ribbon. Draws the reading path through the source; in mode 2 its corners can be dragged.
  CDP.modules.mchzigRibbon = function (ctx) {
    const S = ctx.state;
    let ribbon, out, status, drawBtn, useBtn, draft = null, measured = null, drag = null;
    const d = () => ctx.source?.d || 0;
    const times = () => (ctx.module('timefile')?.text() ?? '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);
    function setTimes(list) { ctx.module('timefile').setText(list.map(t => String(Math.round(t * 1000) / 1000)).join('\n') + '\n'); }
    const path = () => ctx.mode === 2 ? times().map(t => Math.min(t, d())) : draft;
    const outLen = pts => pts ? pts.reduce((a, t, i) => i ? a + Math.abs(t - pts[i - 1]) : 0, 0) : 0;

    // A zigzag by mode 1's rules: from the file start into START–END, legs MINZIG–MAXZIG, until the output is near DUR,
    // then to the file end.
    function roll() {
      const D = d(), a = Number(S.start), b = Number(S.end), lo = Number(S.minzig), hi = Math.max(lo, Number(S.maxzig)), dur = Number(S.dur);
      const pts = [0]; let t = clamp(a + Math.random() * (b - a), a, b), total = t, up = Math.random() < .5;
      pts.push(t);
      for (let k = 0; k < 2000 && total + (D - t) < dur; k++) {
        const room = up ? b - t : t - a; if (room < lo) { up = !up; continue; }
        const leg = lo + Math.random() * (Math.min(hi, room) - lo), next = up ? t + leg : t - leg;
        total += Math.abs(next - t); t = next; pts.push(Math.round(t * 1000) / 1000); up = !up;
      }
      const gap = 3 * Number(S.splicelen) / 1000 + .002;   // mode 2 needs every leg longer than three splices
      if (pts[1] < gap) pts[1] = Math.min(D, gap + lo);
      while (pts.length > 2 && D - pts.at(-1) < gap) pts.pop();
      pts.push(D);
      return pts.filter((t, i) => !i || Math.abs(t - pts[i - 1]) >= gap || i === pts.length - 1);
    }

    function draw() {
      const s = surface(ribbon); if (!s) return; const {ctx: c, w, h} = s, D = d();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
      if (!D) { ribbon.dataset.geom = '{}'; return; }
      const pts = path(), total = Math.max(outLen(pts), ctx.mode === 1 ? Number(S.dur) : 0, .01), L = 44, B = 18, x = t => L + t / total * (w - L - 10), y = v => h - B - v / D * (h - B - 10);
      if (ctx.mode === 1) {
        c.fillStyle = '#ffd54f1c'; c.fillRect(L, y(Number(S.end)), w - L - 10, y(Number(S.start)) - y(Number(S.end)));
        c.fillStyle = '#ffd54f'; c.fillText('END', 4, y(Number(S.end)) + 4); c.fillText('START', 4, y(Number(S.start)) + 4);
      }
      c.strokeStyle = '#2f4a4c'; c.beginPath(); c.moveTo(L, y(0)); c.lineTo(w - 10, y(0)); c.moveTo(L, y(D)); c.lineTo(w - 10, y(D)); c.stroke();
      c.fillStyle = '#9db5b0'; c.textAlign = 'end'; c.fillText('0 s', L - 4, y(0) + 4); c.fillText(fmt(D, 2) + ' s', L - 4, y(D) + 8); c.textAlign = 'start';
      const corners = [];
      if (pts?.length > 1) {
        let o = 0; c.strokeStyle = ctx.mode === 2 ? '#ffb178' : '#ffb178aa'; c.lineWidth = 2; c.setLineDash(ctx.mode === 2 ? [] : [6, 4]); c.beginPath();
        pts.forEach((t, i) => { if (i) o += Math.abs(t - pts[i - 1]); const X = x(o), Y = y(t); corners.push([X, Y]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
        c.stroke(); c.setLineDash([]); c.lineWidth = 1;
        if (ctx.mode === 2) corners.forEach(([X, Y]) => { c.fillStyle = '#e8efe7'; c.beginPath(); c.arc(X, Y, 5, 0, TAU); c.fill(); });
      }
      c.fillStyle = '#9db5b0'; c.fillText('source time ↑ · output time → ' + fmt(total, 2) + ' s' + (ctx.mode === 1 ? (draft ? ' · dashed: a zigzag drawn by the page (CDP rolls its own at render)' : ' · CDP rolls the zigzag at render time') : ''), L, h - 4);
      ribbon.dataset.geom = JSON.stringify({L, B, total, D, corners});
    }
    // Level per speaker over time, measured from the rendered file.
    function drawOut() {
      const s = surface(out); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace'; c.fillStyle = '#9db5b0';
      if (!measured) { c.fillText('Render to see which channel each leg went to.', 8, 18); return; }
      const {rms} = measured, n = rms.length, L = 44, rowH = (h - 6) / n, peak = Math.max(...rms.flat(), 1e-9);
      rms.forEach((row, ch) => {
        c.fillStyle = '#9db5b0'; c.textAlign = 'end'; c.fillText(String(ch + 1), L - 6, 4 + ch * rowH + rowH / 2 + 4);
        row.forEach((v, k) => { if (v <= 0) return; c.globalAlpha = clamp(v / peak * 1.4, 0, 1); c.fillStyle = `hsl(${Math.round(ch / n * 360)} 60% 62%)`;
          c.fillRect(L + k * (w - L - 10) / row.length, 3 + ch * rowH, Math.ceil((w - L - 10) / row.length), rowH - 2); });
        c.globalAlpha = 1;
      });
    }
    // Status line and buttons for the current mode.
    function say() {
      const warn = ctx.mode === 1 && Number(S.seed) > 0 && !S.avoid;
      status.replaceChildren(...(warn ? [el('p', {style: 'color:#ffb4a8', text: 'CDP reads the seed only when -a (avoid adjacent channels) is on. Without -a this seed is ignored and every render differs. Turn on -a, or use “Draw a zigzag” and mode 2 for a repeatable result.'})] : []));
      drawBtn.hidden = useBtn.hidden = ctx.mode !== 1; useBtn.disabled = !draft;
    }
    function redraw() { draw(); drawOut(); say(); }

    // Mode 2: grabs a corner of the path.
    function down(e) {
      if (ctx.mode !== 2) return;
      const r = ribbon.getBoundingClientRect(), g = JSON.parse(ribbon.dataset.geom || '{}'), px = e.clientX - r.left, py = e.clientY - r.top;
      const k = (g.corners || []).findIndex(([X, Y]) => Math.hypot(X - px, Y - py) < 9);
      if (k >= 0) { drag = k; ribbon.setPointerCapture(e.pointerId); }
    }
    // Moves the corner to the source time under the pointer.
    function move(e) {
      if (drag === null) return;
      const r = ribbon.getBoundingClientRect(), g = JSON.parse(ribbon.dataset.geom || '{}'), py = e.clientY - r.top;
      const v = clamp((r.height - g.B - py) / (r.height - g.B - 10) * g.D, 0, g.D), list = times(); list[drag] = Math.round(v * 1000) / 1000; setTimes(list);
    }

    return {
      mount(holder) {
        ribbon = el('canvas', {id: 'zigRibbon', class: 'canvas lane', style: 'height: 220px; touch-action: none', role: 'img', 'aria-label': 'Zigzag read path: output time across, source time up'});
        out = el('canvas', {id: 'zigOut', class: 'canvas lane', style: 'height: 150px', role: 'img', 'aria-label': 'Measured level of each output channel over time'});
        drawBtn = el('button', {type: 'button', id: 'zigDraw', text: 'Draw a zigzag', onclick: () => { draft = roll(); redraw(); }});
        useBtn = el('button', {type: 'button', id: 'zigUse', text: 'Use it in mode 2', disabled: true, onclick: () => {
          const p = CDP.page.preset(); p.mode = 2; p.timefile = draft.join('\n') + '\n'; CDP.page.restore(p); draft = null; redraw();
        }});
        status = el('div', {id: 'zigStatus', role: 'status'});
        holder.append(el('h3', {text: 'Zigzag ribbon'}), ribbon, el('div', {class: 'controls'}, drawBtn, useBtn), status, el('h3', {text: 'Channels (measured after the render)'}), out,
          el('p', {class: 'subtle', text: 'Mode 1: CDP rolls the zigzag inside START–END when it renders, so it cannot be shown before. “Draw a zigzag” rolls one by the same rules; “Use it in mode 2” renders exactly that zigzag with MCHZIG mode 2 (time file). ' +
            'Mode 2: the line is the time file’s zigzag; drag a corner up or down to change its time.'}));
        new ResizeObserver(redraw).observe(ribbon);
        ribbon.onpointerdown = down; ribbon.onpointermove = move; ribbon.onpointerup = ribbon.onpointercancel = () => { drag = null; };
      },
      sourceLoaded() { measured = null; draft = null; redraw(); },
      update() { redraw(); },
      // After a render: RMS level per channel in 300 columns.
      rendered(data) {
        if (!data?.out) return;
        const wav = parseWave(data.out, false, true), cols = 300, frames = wav.pcm[0].length, per = Math.max(1, Math.floor(frames / cols));
        measured = {T: frames / wav.rate, rms: wav.pcm.map(ch => Array.from({length: cols}, (_, k) => { let a = 0, m = 0; for (let i = k * per; i < Math.min(frames, (k + 1) * per); i++, m++) a += ch[i] * ch[i]; return m ? Math.sqrt(a / m) : 0; }))};
        drawOut();
      },
      get draft() { return draft; }, roll, path, get measured() { return measured; }
    };
  };
})();
