// CRUMBLE+ · Breaking plate view (process-specific interface module, CDP.modules.crumblePlate).
// What science/crumble.c does with the stage parameters, drawn before the render:
// A. Disc: the 8 (16) output channels round a plate (channel 1 at the top, clockwise). At the shown time the plate is whole
//    (all channels, until STT), then cracked into 2, 4 (mode 2: 8) groups of adjacent channels, then single channels.
//    Group k starts at channel ORIENT + k × group size (crumble.c: startchan = (orient + perm × gpsize) % ochans).
//    Drag the first crack (yellow) round the plate to set ORIENT.
// B. Ruler: output time with the stage boundaries STT, STT+DUR1, … (CDP compares them with the output write time).
//    Drag a boundary to change that stage's duration (later stages keep theirs); move over the ruler to show a moment.
// C. After the render: the output level of every channel over time, each cell in the colour of the channel's group at
//    that time, so the segments can be seen landing in the groups. CDP picks the group order at random (seeded), so the
//    page does not predict which group each segment goes to.
(() => {
  const {el, surface, clamp, fmt, parseWave} = CDP.util;
  const TAU = 2 * Math.PI;
  const hue = (k, n) => `hsl(${Math.round(k / n * 360 + 20)} 65% 62%)`;

  // MODULE: Crumble plate. Shows which channels share one image at each moment of the process, with draggable stage
  // boundaries.
  CDP.modules.crumblePlate = function (ctx) {
    const S = ctx.state;
    let disc, ruler, out, readout, viewT = 0, drag = null, measured = null, playT = null, playRaf = 0;
    const chans = () => ctx.mode === 2 ? 16 : 8;
    const durs = () => ['dur1', 'dur2', ...(ctx.mode === 2 ? ['dur3'] : [])];
    // Stage boundaries in output time: [STT, STT+DUR1, …]
    function bounds() { const b = [Number(S.stt) || 0]; for (const id of durs()) b.push(b.at(-1) + (Number(S[id]) || 0)); return b; }
    // Groups at output time t: crumble.c moves to the next stage once the write time reaches a boundary.
    function groups(t) {
      const n = chans(), b = bounds(); let stage = 0; while (stage < b.length && t >= b[stage]) stage++;
      const count = stage === b.length ? n : 2 ** stage, size = n / count, o = Math.round(S.orient) - 1;
      return {stage, count, size, list: Array.from({length: count}, (_, k) => Array.from({length: size}, (_, j) => (o + k * size + j) % n + 1))};
    }
    const length = () => measured ? Math.max(measured.T, bounds().at(-1)) : Math.max(ctx.curves?.duration || 0, ctx.source?.d || 0, bounds().at(-1) * 1.15, .1);   // after a render: the output's length
    const now = () => playT ?? viewT;

    // Plate view: the channels as wedges, coloured by group at the current time.
    function drawDisc() {
      const s = surface(disc); if (!s) return; const {ctx: c, w, h} = s, n = chans(), cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 26;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const g = groups(now()), owner = {};
      g.list.forEach((chs, k) => chs.forEach(ch => { owner[ch] = k; }));
      const ang = k => (k - 1.5) / n * TAU - Math.PI / 2;   // the wedge of channel k spans ang(k) … ang(k + 1), centred on the speaker
      for (let k = 1; k <= n; k++) {
        c.fillStyle = g.count === 1 ? '#5f8f88' : hue(owner[k], g.count); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * .82, ang(k), ang(k + 1)); c.closePath(); c.fill();
      }
      // cracks between groups (the first one yellow: ORIENT)
      if (g.count > 1) g.list.forEach((chs, k) => {
        const a = ang(chs[0]); c.strokeStyle = k === 0 ? '#ffd54f' : '#172e31'; c.lineWidth = k === 0 ? 4 : 3;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + R * .9 * Math.cos(a), cy + R * .9 * Math.sin(a)); c.stroke(); c.lineWidth = 1;
      });
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center';
      for (let k = 1; k <= n; k++) {
        const a = (k - 1) / n * TAU - Math.PI / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), orient = k === Math.round(S.orient);
        c.fillStyle = orient ? '#c98a4b' : '#2f4a4c'; c.strokeStyle = orient ? '#ffd0a0' : '#6f8e8a'; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#e8efe7'; c.fillText(String(k), x, y + 4);
      }
      c.textAlign = 'start'; c.fillStyle = '#e8efe7';
      c.fillText(fmt(now(), 3) + ' s · ' + (g.count === 1 ? 'whole: all channels' : g.count === n ? 'single channels' : g.count + ' groups of ' + g.size), 8, 16);
      // the handle for ORIENT: the start of the first crack, at the plate's edge
      const a0 = ang(Math.round(S.orient)), handle = [cx + R * .82 * Math.cos(a0), cy + R * .82 * Math.sin(a0)];
      c.strokeStyle = '#ffd54f'; c.lineWidth = 2; c.beginPath(); c.arc(...handle, 8, 0, TAU); c.stroke(); c.lineWidth = 1;
      disc.dataset.geom = JSON.stringify({cx, cy, R, handle});
    }

    // Ruler: the stages in output time. Their boundaries can be dragged.
    function drawRuler() {
      const s = surface(ruler); if (!s) return; const {ctx: c, w, h} = s, L = 40, Rm = 12, T = length(), x = t => L + clamp(t / T, 0, 1) * (w - L - Rm), b = bounds(), n = chans();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const edges = [0, ...b, T], labels = ['whole', ...durs().map((_, i) => (2 ** (i + 1)) + ' groups'), 'single'];
      for (let i = 0; i < edges.length - 1; i++) {
        c.fillStyle = i === 0 ? '#3d5e5a' : hue(i, edges.length); c.globalAlpha = .45; c.fillRect(x(edges[i]), 8, Math.max(0, x(edges[i + 1]) - x(edges[i])), h - 30); c.globalAlpha = 1;
        c.fillStyle = '#e8efe7'; c.font = '11px ui-monospace,monospace'; c.textAlign = 'start';
        if (x(edges[i + 1]) - x(edges[i]) > 50) c.fillText(labels[i] === 'single' ? n + ' single' : labels[i], x(edges[i]) + 4, 22);
      }
      const names = ['stt', ...durs()];
      b.forEach((t, i) => { c.strokeStyle = '#ffd54f'; c.lineWidth = 3; c.beginPath(); c.moveTo(x(t), 6); c.lineTo(x(t), h - 20); c.stroke(); c.lineWidth = 1;
        c.fillStyle = '#ffd54f'; c.textAlign = 'center'; c.fillText(names[i].toUpperCase(), x(t), h - 6); });
      c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x(now()), 6); c.lineTo(x(now()), h - 22); c.stroke();
      c.fillStyle = '#9db5b0'; c.textAlign = 'start'; c.fillText('0 s', 4, h - 6); c.textAlign = 'end'; c.fillText(fmt(T, 2) + ' s', w - 4, h - 6);
      ruler.dataset.geom = JSON.stringify({L, Rm, T, bounds: b.map(x)});
    }

    // Measured output: RMS per channel per column, in the colour of the channel's group at that time.
    function drawOut() {
      const s = surface(out); if (!s) return; const {ctx: c, w, h} = s;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#9db5b0'; c.font = '11px ui-monospace,monospace';
      if (!measured) { c.fillText('Render to see where the segments landed.', 8, 18); return; }
      const {rms, cols} = measured, T = length(), n = rms.length, L = 40, Rm = 12, rowH = (h - 18) / n, colW = (w - L - Rm) / cols;
      for (let ch = 0; ch < n; ch++) {
        c.fillStyle = '#9db5b0'; c.textAlign = 'end'; c.fillText(String(ch + 1), L - 4, 12 + ch * rowH + rowH / 2);
        for (let k = 0; k < cols; k++) {
          const v = rms[ch][k]; if (v <= 0) continue;
          const db = clamp(1 + 20 * Math.log10(v) / 60, 0, 1); if (!db) continue;
          const g = groups((k + .5) / cols * measured.T), owner = g.list.findIndex(list => list.includes(ch + 1));
          c.globalAlpha = .15 + .85 * db; c.fillStyle = g.count === 1 ? '#a4c7c0' : hue(owner, g.count);
          c.fillRect(L + k * colW * measured.T / T, 4 + ch * rowH, Math.ceil(colW * measured.T / T), rowH - 1);
        }
      }
      c.globalAlpha = 1;
      if (playT != null) { const X = L + clamp(playT / T, 0, 1) * (w - L - Rm); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(X, 2); c.lineTo(X, h - 14); c.stroke(); }
      c.textAlign = 'start'; c.fillText('0 s', L, h - 2); c.textAlign = 'end'; c.fillText(fmt(T, 2) + ' s', w - Rm, h - 2);
    }
    // Measures the RMS level of each output channel in 400 columns after a render.
    function measure(bytes) {
      const wav = parseWave(bytes, false, true), pcm = wav.pcm, frames = pcm[0].length, cols = 400, per = Math.max(1, Math.floor(frames / cols));
      const rms = pcm.map(ch => Array.from({length: cols}, (_, k) => { let a = 0, m = 0; for (let i = k * per; i < Math.min(frames, (k + 1) * per); i++, m++) a += ch[i] * ch[i]; return m ? Math.sqrt(a / m) : 0; }));
      measured = {rms, cols, T: frames / wav.rate};
    }
    function redraw() { drawDisc(); drawRuler(); drawOut(); readout.textContent = 'Stage boundaries (output time): ' + bounds().map((t, i) => ['STT', 'end of 2 groups', 'end of 4 groups', 'end of 8 groups'][i] + ' ' + fmt(t, 3) + ' s').join(' · '); }

    const pointer = (cv, e) => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, g: JSON.parse(cv.dataset.geom || '{}')}; };
    // Grabs the orientation handle on the plate.
    function discDown(e) {
      const p = pointer(disc, e); if (!p.g.handle) return;
      if (Math.hypot(p.x - p.g.handle[0], p.y - p.g.handle[1]) < 16) { drag = 'orient'; disc.setPointerCapture(e.pointerId); }
    }
    // Turns the plate: the first block starts at the nearest channel.
    function discMove(e) {
      if (drag !== 'orient') return;
      const p = pointer(disc, e), n = chans(), a = Math.atan2(p.y - p.g.cy, p.x - p.g.cx) + Math.PI / 2;   // the crack sits before its first channel
      const k = Math.floor((a / TAU) * n + 1 + n * 2) % n + 1;   // nearest crack: cracks sit at (k − 1.5) channel steps
      if (k !== Math.round(S.orient)) { S.orient = k; ctx.touch?.('orient'); ctx.sync(); redraw(); }
    }
    // Grabs the nearest stage boundary; elsewhere on the ruler the click moves the viewed time.
    function rulerDown(e) {
      const p = pointer(ruler, e), b = p.g.bounds || []; let best = -1, d = 8;
      b.forEach((x, i) => { if (Math.abs(x - p.x) < d) { d = Math.abs(x - p.x); best = i; } });
      if (best >= 0) { drag = best; ruler.setPointerCapture(e.pointerId); } else rulerMove(e);
    }
    // A dragged boundary changes the duration of the stage before it.
    function rulerMove(e) {
      const p = pointer(ruler, e), t = clamp((p.x - p.g.L) / Math.max(1, p.w - p.g.L - p.g.Rm), 0, 1) * p.g.T;
      if (typeof drag === 'number') {
        const b = bounds(), id = ['stt', ...durs()][drag], prev = drag ? b[drag - 1] : 0;
        S[id] = Math.round(Math.max(0, t - prev) * 1000) / 1000; ctx.touch?.(id); ctx.sync(); redraw(); return;
      }
      if (playT == null) { viewT = t; drawDisc(); drawRuler(); }
    }
    // Follows playback of the result: the plate shows the grouping at the playing time.
    function wirePlay() {
      const audio = document.getElementById('outAudio'); if (!audio || audio.dataset.crumble) return; audio.dataset.crumble = '1';
      let last = 0;
      // One animation step, limited to about 30 redraws a second.
      const tick = ts => {
        if (audio.paused) { playT = null; redraw(); playRaf = 0; return; }
        if (ts - last > 33) { playT = audio.currentTime; drawDisc(); drawRuler(); drawOut(); last = ts; }
        playRaf = requestAnimationFrame(tick);
      };
      audio.addEventListener('play', () => { if (!playRaf) playRaf = requestAnimationFrame(tick); });
    }

    return {
      mount(holder) {
        disc = el('canvas', {id: 'crDisc', class: 'canvas lane', style: 'height: clamp(260px, 38vh, 380px); touch-action: none', role: 'img', 'aria-label': 'The output channels as a plate, cracked into the channel groups of the shown time'});
        ruler = el('canvas', {id: 'crRuler', class: 'canvas lane', style: 'height: 70px; touch-action: none', role: 'img', 'aria-label': 'Output time with the stage boundaries'});
        out = el('canvas', {id: 'crOut', class: 'canvas lane', style: 'height: 170px', role: 'img', 'aria-label': 'Measured output level of each channel over time'});
        readout = el('output', {id: 'crReadout'});
        holder.append(el('h3', {text: 'Breaking plate'}), disc, ruler, readout, el('h3', {text: 'Where the segments landed (measured after the render)'}), out,
          el('p', {class: 'subtle', text: 'The plate shows the channel groups CRUMBLE uses at the time shown on the ruler: whole until STT, then 2, 4' + ' (mode 2: 8) groups of adjacent channels, then single channels. ' +
            'Drag the yellow ring at the first crack round the plate for ORIENT; drag a yellow line on the ruler for STT or a stage duration (the later stages keep theirs); move over the ruler to see a moment. ' +
            'CDP picks the order of the groups at random (seeded); the measured view after the render shows where the segments went, coloured by group.'}));
        new ResizeObserver(redraw).observe(disc);
        disc.onpointerdown = discDown; disc.onpointermove = discMove; disc.onpointerup = disc.onpointercancel = () => { drag = null; };
        ruler.onpointerdown = rulerDown; ruler.onpointermove = rulerMove; ruler.onpointerup = ruler.onpointercancel = () => { drag = null; };
      },
      sourceLoaded() { measured = null; redraw(); },
      update() { redraw(); },
      rendered(data) { if (data?.out) { measure(data.out); redraw(); } wirePlay(); },
      groups, bounds, get measured() { return measured; }
    };
  };
})();
