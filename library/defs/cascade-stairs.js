// CASCADE+ · Echo staircase view (process-specific interface module, CDP.modules.cascadeStairs).
// The echo sets of science/cascade.c, drawn before the render:
// A. Source waveform with the clips marked (modes 1–5: CLIPSIZE read at each clip's source time; modes 6–10: the cut
//    times). Modes 6–10: click the waveform to add a cut, drag a cut to move it, Alt-click (Option-click) a cut to remove
//    it; this writes the cuts file.
// B. One lane per output channel (the mode sets the count: 1 and 6 keep the source's channels, 2, 3, 7, 8 are stereo,
//    4, 5, 9, 10 are 8 channels). Each clip is followed by ECHOS copies, each quieter, down to −40 dB (0.01) at the last
//    (log, or -l linear); the set starts at the clip's own time; the next set starts one clip later.
//    Stereo modes pan each set (2/7: left to right; 3/8: centre to right, then centre to left, alternating; CDP's pan curve
//    pan^0.4). 8-channel modes put each echo one channel further on (4/9: always clockwise from channel 1; 5/10: the
//    direction alternates per set). Block shade = level. With RAND, CLIPMAX or ECHOSMAX the times or counts are random
//    (seeded): the blocks show the unrandomised plan, marked as approximate.
// C. After the render, a white line over each lane shows the channel's measured output level.
(() => {
  const {el, surface, clamp, fmt, parseWave, waveform} = CDP.util;
  const SPLICE = .005, MINECHO = .01, PANCURVE = .4;
  const outChans = (mode, src) => [1, 6].includes(mode) ? src : [2, 3, 7, 8].includes(mode) ? 2 : 8;
  // CDP's stereo pan law: left and right gain for a position from −1 to 1.
  function pancalc(position) {
    const ROOT2 = 1.4142136, rel = Math.abs(position);
    const d = ROOT2 / Math.sqrt(1 + rel * rel), t = (position + 1) / 2; return [(1 - t) * d, t * d];
  }

  // MODULE: Cascade stairs. Shows the source clips and the echo set each clip produces, on one lane per output
  // channel.
  CDP.modules.cascadeStairs = function (ctx) {
    const S = ctx.state;
    let src, lanes, info, plan = null, measured = null, drag = null;
    const cutMode = () => ctx.mode >= 6, kind = () => (ctx.mode - 1) % 5;   // 0 keep, 1 spread, 2 alternate stereo, 3 clockwise, 4 alternate 8-ch
    const val = (id, t) => ctx.curves?.lane(id) ? ctx.curves.valueAt(id, t) : Number(S[id]);
    // Cut times as numbers, read from the CUTS data file in the panel.
    function cuts() {
      const text = ctx.module('cuts')?.text() ?? '';
      return text.split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);
    }
    function setCuts(list) { ctx.module('cuts').setText(list.map(t => String(Math.round(t * 10000) / 10000)).join(' ') + '\n'); }
    // Clip boundaries in the source and the echo sets.
    function compute() {
      if (!ctx.source) { plan = null; return; }
      const d = ctx.source.d, clips = [];
      if (cutMode()) { let last = 0; for (const t of cuts()) { if (t > d) break; clips.push([last, t]); last = t; } if (d - last > .01) clips.push([last, d]); }
      else for (let t = 0, k = 0; t < d - 2 * SPLICE && k < 5000; k++) { const c = Math.max(.005, val('clipsize', t)); clips.push([t, Math.min(d, t + c)]); t += c; }
      const nOut = outChans(ctx.mode, ctx.source.channels), sets = [], linear = !!S.linear, multi = kind() >= 3;
      let start = 0, dir = 1;
      for (const [a, b] of clips) {
        const len = b - a, n = Math.max(1, Math.round(val('echos', a))), atten = linear ? (1 - MINECHO) / n : Math.pow(MINECHO, 1 / n), echoes = [];
        let level = 1, ch = 0;
        for (let e = 0; e <= n; e++) {
          const t = start + e * (multi ? len : len - SPLICE);
          echoes.push({t, len, level, ch: multi ? ((ch % 8) + 8) % 8 : null});
          if (multi) ch += dir;
          level = linear ? level - atten : level * atten;
        }
        sets.push({a, b, start, echoes, dir});
        if (kind() === 4 || kind() === 2) dir = -dir;
        start += len - SPLICE;
      }
      const end = Math.max(...sets.map(s => s.echoes.at(-1).t + s.echoes.at(-1).len), .01);
      plan = {clips, sets, nOut, end, random: val('rand', 0) > 0 || (!cutMode() && val('clipmax', 0) > 0) || val('echosmax', 0) > 0};
    }
    // Gain of an echo on each output lane at its middle.
    function gains(set, echo, setIndex) {
      const n = plan.nOut, k = kind(), g = new Array(n).fill(0);
      if (k === 0) return g.fill(1);
      if (k >= 3) { g[echo.ch] = 1; return g; }
      const total = set.echoes.at(-1).t + echo.len - set.start, mid = (echo.t + echo.len / 2 - set.start) / Math.max(1e-9, total);
      let pan = Math.pow(clamp(mid, 0, 1), PANCURVE);
      if (k === 1) pan = pan * 2 - 1; else if (set.dir < 0) pan = -pan;
      const [l, r] = pancalc(pan); g[0] = l; g[1] = r; return g;
    }

    // Source view: waveform, clip boundaries and, in the cut modes, the draggable cut times.
    function drawSource() {
      const s = surface(src); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (!ctx.source) { src.dataset.geom = '{}'; return; }
      waveform(s, ctx.source);
      const x = t => t / ctx.source.d * w;
      plan?.clips.forEach(([a], i) => { c.strokeStyle = cutMode() && i > 0 ? '#ffd54f' : '#ffd54f66'; c.lineWidth = cutMode() && i > 0 ? 2 : 1; c.beginPath(); c.moveTo(x(a), 0); c.lineTo(x(a), h); c.stroke(); c.lineWidth = 1; });
      c.fillStyle = '#e8efe7'; c.font = '11px ui-monospace,monospace'; c.fillText((plan?.clips.length || 0) + ' clips' + (cutMode() ? ' · click to add a cut, drag to move, Alt-click to remove' : ''), 6, 14);
      src.dataset.geom = JSON.stringify({w, d: ctx.source.d, cuts: cutMode() ? cuts() : []});
    }
    // Output view: every echo as a block on its channel. After a render, the measured level is drawn behind.
    function drawLanes() {
      const s = surface(lanes); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
      if (!plan) return;
      const n = plan.nOut, L = 30, T = Math.max(plan.end, measured?.T || 0), x = t => L + t / T * (w - L - 8), laneH = (h - 18) / n;
      for (let k = 0; k < n; k++) { c.fillStyle = '#9db5b0'; c.textAlign = 'end'; c.fillText(n === 1 && ctx.source.channels > 1 ? 'all' : String(k + 1), L - 4, 6 + k * laneH + laneH / 2 + 4);
        c.strokeStyle = '#2f4a4c'; c.beginPath(); c.moveTo(L, 4 + (k + 1) * laneH); c.lineTo(w - 8, 4 + (k + 1) * laneH); c.stroke(); }
      plan.sets.forEach((set, si) => set.echoes.forEach(echo => {
        const g = gains(set, echo, si);
        g.forEach((gv, k) => { if (gv <= 0) return; c.globalAlpha = clamp(.12 + .88 * echo.level * gv, 0, 1); c.fillStyle = si % 2 ? '#ffb178' : '#7fb8ff';
          c.fillRect(x(echo.t), 6 + k * laneH, Math.max(1, x(echo.t + echo.len) - x(echo.t) - 1), laneH - 4); });
      }));
      c.globalAlpha = 1;
      if (measured) measured.rms.forEach((row, k) => {
        if (k >= n) return; const top = 6 + k * laneH, peak = Math.max(...measured.rms.flat(), 1e-9);
        c.strokeStyle = '#ffffffcc'; c.beginPath(); row.forEach((v, i) => { const X = x((i + .5) / row.length * measured.T), Y = top + laneH - 4 - v / peak * (laneH - 6); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
      });
      c.fillStyle = '#9db5b0'; c.textAlign = 'start'; c.fillText('0 s', L, h - 2); c.textAlign = 'end'; c.fillText(fmt(T, 2) + ' s', w - 8, h - 2);
    }
    // Status line: channels, clips and echoes, and whether CDP adds random values the plan cannot show.
    function say() {
      if (!plan) { info.textContent = ''; return; }
      const echoes = plan.sets.reduce((a, s) => a + s.echoes.length - 1, 0);
      info.textContent = 'Mode ' + ctx.mode + ': ' + plan.nOut + ' output channel' + (plan.nOut > 1 ? 's' : '') + ' (set by the mode) · ' + plan.clips.length + ' clips, ' + echoes + ' echoes · about ' + fmt(plan.end, 2) + ' s' +
        (plan.random ? ' · RAND, CLIPMAX or ECHOSMAX is on: CDP randomises times or counts (seeded); the blocks show the plan without them.' : ' · exact plan (block times within CDP’s 5 ms splices).');
    }
    function redraw() { compute(); drawSource(); drawLanes(); say(); }

    function srcPoint(e) { const r = src.getBoundingClientRect(), g = JSON.parse(src.dataset.geom || '{}'); return {t: clamp((e.clientX - r.left) / r.width, 0, 1) * (g.d || 0), px: e.clientX - r.left, g, w: r.width}; }
    // Click adds a cut time, drag moves one, Option-click removes one.
    function srcDown(e) {
      if (!cutMode() || !ctx.source) return;
      const p = srcPoint(e), list = cuts(), near = list.findIndex(t => Math.abs(t / p.g.d * p.w - p.px) < 6);
      if (near >= 0 && e.altKey) { list.splice(near, 1); setCuts(list); return; }
      if (near >= 0) { drag = near; src.setPointerCapture(e.pointerId); return; }
      list.push(Math.round(p.t * 1000) / 1000); list.sort((a, b) => a - b); setCuts(list);
    }
    // A dragged cut time stays between its neighbours, at least 11 ms from each.
    function srcMove(e) {
      if (drag === null) return;
      const p = srcPoint(e), list = cuts(), lo = (list[drag - 1] ?? 0) + .011, hi = (list[drag + 1] ?? Infinity) - .011;
      list[drag] = Math.round(clamp(p.t, lo, hi) * 1000) / 1000; setCuts(list);
    }

    return {
      mount(holder) {
        src = el('canvas', {id: 'casSource', class: 'canvas lane', style: 'height: 90px; touch-action: none', role: 'img', 'aria-label': 'Source waveform with the clips'});
        lanes = el('canvas', {id: 'casLanes', class: 'canvas lane', style: 'height: clamp(160px, 30vh, 320px)', role: 'img', 'aria-label': 'Echo sets on the output channels'});
        info = el('output', {id: 'casInfo'});
        holder.append(el('h3', {text: 'Echo staircase'}), src, lanes, info,
          el('p', {class: 'subtle', text: 'Top: the source with its clips. Below: one lane per output channel; each clip and its echoes as blocks (shade = level, sets alternate blue and orange). ' +
            'The mode sets the number of output channels: 1 and 6 keep the source’s, 2, 3, 7 and 8 give stereo, 4, 5, 9 and 10 give 8 channels. After the render a white line shows each channel’s measured level.'}));
        new ResizeObserver(redraw).observe(lanes);
        src.onpointerdown = srcDown; src.onpointermove = srcMove; src.onpointerup = src.onpointercancel = () => { drag = null; };
      },
      sourceLoaded() { measured = null; redraw(); },
      update() { redraw(); },
      // After a render: the RMS level of each output channel in 300 columns, for the output view.
      rendered(data) {
        if (!data?.out) return;
        const wav = parseWave(data.out, false, true), cols = 300, frames = wav.pcm[0].length, per = Math.max(1, Math.floor(frames / cols));
        measured = {T: frames / wav.rate, rms: wav.pcm.map(ch => Array.from({length: cols}, (_, k) => { let a = 0, m = 0; for (let i = k * per; i < Math.min(frames, (k + 1) * per); i++, m++) a += ch[i] * ch[i]; return m ? Math.sqrt(a / m) : 0; }))};
        drawLanes();
      },
      get plan() { compute(); return plan; }, get measured() { return measured; }, outChans
    };
  };
})();
