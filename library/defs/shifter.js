// SHIFTER · definition for cdp-lib
// CDP: shifter shifter 1 infile outfile cycles cycdur dur ochans subdiv linger transit boost [-z|-r] [-l]
//      shifter shifter 2 infile1 infile2 [...] outfile cycles cycdur dur ochans subdiv linger transit boost [-z|-r] [-l]
// Native names, flags and engine-accepted ranges come from shifter.c (CDP8 dev/new/shifter.c), probed with cdp-wasm 0.7.0.
// Ported from the single-file Shifter editor: streams table, event-level schedule, beat map and placement view.
(function () {
  const {$, clamp, el, line, surface, parseWave} = CDP.util;
  const fmt = (x, places = 4) => Number(x.toFixed(places)).toString(), seconds = x => fmt(x, 4) + ' s';
  const blobURL = (parts, type) => URL.createObjectURL(new Blob(parts, {type}));
  function download(name, content, type) { const a = el('a', {href: blobURL([content], type), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  const ZIG = 1, RND = 2;   // focus order: index of the order field (forward, -z, -r)

  // Event-level port of shifter.c (same results as the per-sample loop).
  // Returns streams (sorted counts), groups (focus per linger+transit group), events, skipped beats,
  // output frames, pointer shortage count and stream speaker levels.
  function shifterSchedule(o) {
    const N = o.cycles.length, sr = o.sr, subdiv = o.subdiv;
    const cround = x => x < 0 ? -Math.round(-x) : Math.round(x);
    const cycle = o.cycles.slice();
    for (let n = 0; n < N - 1; n++) for (let m = n + 1; m < N; m++) { if (cycle[m] === cycle[n]) return {error: 'Two streams have the same count (' + cycle[n] + '). CDP rejects repeated counts.'}; if (cycle[m] < cycle[n]) { const k = cycle[n]; cycle[n] = cycle[m]; cycle[m] = k; } }
    const maxcycle = Math.max(...cycle), CYC = Math.round(o.cycdur * sr), OUT = Math.round(o.dur * sr);
    const genTimes = (a, b) => { const it = new Array(maxcycle).fill(0); let n = 0; const rt = a / b;
      while (n < a / 2) { let frac = (rt * n) / a; const tw = Math.round(frac * subdiv); frac = tw / subdiv; it[n] = Math.round(CYC * frac); n++; }
      let m = n - 1; if (a % 2 === 0) it[n++] = Math.trunc(CYC / 2); while (n < a) { it[n] = CYC - it[m]; n++; m--; } return it; };
    const genRegular = a => { const it = new Array(maxcycle).fill(0); const step = o.cycdur / a; for (let n = 0; n < a; n++) it[n] = Math.round(step * n * sr); return it; };
    const rel = []; for (let n = 0; n < N; n++) { rel.push([]); for (let m = 0; m < N; m++) rel[n].push(m === n ? genRegular(cycle[n]) : genTimes(cycle[n], cycle[m])); }
    let dupl;
    if (o.mode === 1) dupl = Math.ceil((o.lens[0] / sr) / (o.cycdur / maxcycle));
    else { dupl = 0; for (let n = 0; n < o.lens.length; n++) dupl = Math.max(dupl, Math.ceil((o.lens[n] / sr) / (o.cycdur / cycle[n]))); }
    dupl++; const ptrcnt = N * dupl;
    const ch = o.ochans, lmost = [], rmost = [], llev = [], rlev = [];
    if (N === ch) { for (let n = 0; n < ch; n++) { lmost[n] = n; rmost[n] = (n + 1) % ch; llev[n] = 1; rlev[n] = 0; } }
    else { const pos = [];
      if (ch === 1) { for (let n = 0; n < N; n++) { lmost[n] = 0; pos[n] = 1; } }
      else if (o.lin || ch === 2) { for (let n = 0; n < N; n++) { pos[n] = ((ch - 1) * n) / (N - 1); lmost[n] = Math.floor(pos[n]); pos[n] -= lmost[n]; } }
      else { for (let n = 0; n < N; n++) { pos[n] = (ch * n) / N; lmost[n] = Math.floor(pos[n]); pos[n] -= lmost[n]; } }
      for (let n = 0; n < N; n++) { rmost[n] = (lmost[n] + 1) % ch;
        if (Math.abs(pos[n]) < 1e-6) { rlev[n] = 0; llev[n] = 1; } else if (Math.abs(pos[n] - 1) < 1e-6) { rlev[n] = 1; llev[n] = 0; }
        else { const p = pos[n] * 2 - 1, r = Math.abs(p), rd = Math.SQRT2 / Math.sqrt(1 + r * r), t = (p + 1) / 2; rlev[n] = t * rd; llev[n] = (1 - t) * rd; } } }
    const L = o.linger, T = o.transit, grpLen = (L + T) * CYC;
    // focus order (forward or zigzag; random is not predicted)
    let zig = 1, focus = 0, next = 0;
    const ptrStart = new Array(ptrcnt).fill(-1), ptrFlag = new Array(ptrcnt).fill(0);
    const fileLen = n => o.lens[o.mode === 2 ? n : 0];
    const events = [], skipped = [], groups = []; let short = 0;
    const maxEvents = o.maxEvents || Infinity; let capped = false;
    for (let g0 = 0; g0 < OUT && !capped; g0 += grpLen) {
      if (o.rnd) { focus = -1; next = -1; }
      else if (o.zig) { focus = next; if (zig) { next = focus + 1; if (next >= N) { zig = !zig; next -= 2; } } else { next = focus - 1; if (next < 0) { zig = !zig; next = 1; } } }
      else { focus = next; next = (focus + 1) % N; }
      groups.push({t: g0, focus, next, transitAt: g0 + L * CYC});
      if (o.rnd) continue;
      for (let c = 0; c < L + T; c++) {
        const S = g0 + c * CYC; if (S >= OUT) break; const E = Math.min(S + CYC, OUT); const tc = c - L;
        const abs = [];
        for (let n = 0; n < N; n++) { const a = []; const th = rel[n][focus], nx = T > 0 ? rel[n][next] : null;
          for (let k = 0; k < cycle[n]; k++) {
            if (T > 0 && tc >= 0) { const tf = (k / cycle[n] + tc) / T; const td = cround((nx[k] - th[k]) * tf); a.push(th[k] + td + S); }
            else a.push(th[k] + S); }
          abs.push(a); }
        // trigger rule of the per-sample loop: beat k fires at abs[k] unless an earlier beat lies later
        const cand = [];
        for (let n = 0; n < N; n++) { let run = -Infinity; for (let k = 0; k < cycle[n]; k++) { const t = abs[n][k];
          if (t >= S && t < E && t >= run) cand.push([t, n, k]); else if (t >= S && t < E) skipped.push({t, stream: n, beat: k, reason: 'order'});
          run = Math.max(run, t); } }
        cand.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
        for (const [t, n, k] of cand) {
          let got = -1; for (let m = n; m < ptrcnt; m += N) { if (ptrStart[m] < 0 || t - ptrStart[m] >= fileLen(n)) { got = m; break; } }
          if (got < 0) { short++; skipped.push({t, stream: n, beat: k, reason: 'voices'}); continue; }
          ptrStart[got] = t; ptrFlag[got] = n === focus ? 1 : n === next ? 2 : 0;
          events.push({t, stream: n, beat: k, flag: ptrFlag[got], group: groups.length - 1});
          if (events.length >= maxEvents) { capped = true; break; }
        }
        if (capped) break;
      }
    }
    let frames = OUT, tailFocus = false;
    for (let m = 0; m < ptrcnt; m++) { if (ptrStart[m] < 0) continue; const end = ptrStart[m] + fileLen(m % N); if (OUT - ptrStart[m] > 0 && end > OUT) { frames = Math.max(frames, end); if (ptrFlag[m]) tailFocus = true; } }
    // CDP keeps applying the boost ramp after dur. With transit 0 the ramp divides by zero once the tail
    // reaches the last group's transit point, which happens only when dur ends exactly on a focus change.
    const last = groups[groups.length - 1];
    const tailSilent = !o.rnd && T === 0 && o.boost > 0 && tailFocus && !!last && OUT >= last.transitAt;
    return {cycle, CYC, OUT, frames, events, skipped, short, groups, dupl, lmost, rmost, llev, rlev, tailFocus, tailSilent, capped};
  }

  // Built-in sources: a short noise click (one source) and short pitched taps (one per stream).
  function floatWave(samples, rate) {
    const n = samples.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), put = (p, s) => { for (let i = 0; i < 4; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); put(8, 'WAVE'); put(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 32, true); put(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) v.setFloat32(44 + i * 4, samples[i], true);
    return new Uint8Array(buf);
  }
  // A built-in click sound, for a first render without a source.
  function builtInClick() {
    const sr = 48000, n = Math.round(.04 * sr), s = new Float32Array(n); let x = 12345;
    for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s[i] = ((x / 1073741824) - 1) * Math.exp(-i / (.004 * sr)) * .9; }
    return floatWave(s, sr);
  }
  // A built-in tap sound; each stream gets its own pitch.
  function builtInTap(index) {
    const sr = 48000, n = Math.round(.18 * sr), s = new Float32Array(n), f = 220 * Math.pow(2, [0, 4, 7, 12, 16, 19, 24, 28][index % 8] / 12);
    for (let i = 0; i < n; i++) { const t = i / sr; s[i] = .8 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / .04) * Math.min(1, i / 48); }
    return floatWave(s, sr);
  }
  const STREAM_COLORS = ['#315e91', '#ad502a', '#55711c', '#8c4085', '#317576', '#ba434b', '#855d1b', '#4e4b86', '#2f804e', '#8a5c4c'];

  // MODULE: Shifter streams. The beat counts, their sources and the predicted beats.
  CDP.modules.shifterStreams = function (ctx) {
    const state = ctx.state, audio = () => $('sourceAudio');
    let model = null, view = {zoom: 'all', start: 0};
    // Streams: count of beats per cycle, and (mode 2) the source bound to that count.
    let streams = [{count: 11, src: null}, {count: 12, src: null}, {count: 13, src: null}];

    // Streams table. Rows stay in CDP's order (fewest beats first) so each source stays with its count.
    function sortStreams() { streams.sort((a, b) => a.count - b.count); }
    // Checks the counts, with CDP's rules.
    function countsProblem() {
      if (streams.length < 2) return 'Add at least two streams.';
      for (const s of streams) if (!Number.isInteger(s.count) || s.count < 2 || s.count > 32767) return 'Each count must be a whole number from 2 to 32767.';
      if (new Set(streams.map(s => s.count)).size !== streams.length) return 'Two streams have the same count. CDP rejects repeated counts.';
      return '';
    }
    // The speakers and levels of one stream.
    function speakerText(n) {
      if (!model?.lmost) return '';
      const a = model.lmost[n], b = model.rmost[n], l = model.llev[n], r = model.rlev[n];
      if (r === 0) return 'ch ' + (a + 1); if (l === 0) return 'ch ' + (b + 1);
      return 'ch ' + (a + 1) + ' ' + fmt(l, 2) + ' · ch ' + (b + 1) + ' ' + fmt(r, 2);
    }
    // Reads a source; only mono files are accepted.
    function readSource(bytes, name) {
      const s = parseWave(bytes); if (s.channels !== 1) throw Error('SHIFTER requires mono sources. ' + name + ' has ' + s.channels + ' channels.');
      s.name = name; s.bytes = bytes; s.url = blobURL([bytes], 'audio/wav'); return s;
    }
    // Builds the table of streams.
    function drawStreams() {
      const body = $('streamRows'); body.replaceChildren();
      streams.forEach((s, i) => {
        const tr = el('tr'), num = el('td', {text: String(i + 1)}), cnt = el('td');
        const inp = el('input', {type: 'number', min: 2, max: 32767, step: 1}); inp.value = s.count; inp.setAttribute('aria-label', 'Beats per cycle, stream ' + (i + 1));
        inp.onchange = () => { const v = inp.valueAsNumber; if (Number.isFinite(v)) s.count = Math.round(v); sortStreams(); streamsChanged(); };
        cnt.append(inp);
        const spk = el('td', {class: 'mono', text: speakerText(i)}), src = el('td', {class: 'srccell'});
        if (ctx.mode === 2) {
          const name = el('span', {class: 'subtle', text: s.src ? s.src.name + ' · ' + fmt(s.src.d, 3) + ' s' : 'No source'});
          const load = el('label', {class: 'button', text: 'Load WAV'}), f = el('input', {type: 'file', accept: '.wav,.wave,audio/wav'}); load.append(f);
          f.onchange = async () => { const file = f.files[0]; f.value = ''; if (!file) return; try { s.src = readSource(new Uint8Array(await file.arrayBuffer()), file.name); $('streamMsg').textContent = ''; streamsChanged(); } catch (err) { $('streamMsg').textContent = err.message; } };
          const tap = el('button', {text: 'Built-in tap'}); tap.onclick = () => { s.src = readSource(builtInTap(i), 'Built-in tap ' + (i + 1)); streamsChanged(); };
          const playB = el('button', {text: '▶', title: 'Play this source'}); playB.disabled = !s.src; playB.onclick = () => { if (s.src) { audio().src = s.src.url; audio().play().catch(() => {}); } };
          src.append(name, ' ', load, ' ', tap, ' ', playB);
        }
        src.hidden = ctx.mode !== 2;
        const del = el('td'), rm = el('button', {text: 'Remove'}); rm.disabled = streams.length <= 2; rm.onclick = () => { streams.splice(i, 1); streamsChanged(); }; del.append(rm);
        tr.append(num, cnt, spk, src, del); body.append(tr);
      });
      $('srcHead').hidden = ctx.mode !== 2;
    }
    function streamsChanged() { ctx.markChanged(); ctx.update(); drawStreams(); }
    // Checks the sources for the current mode.
    function sourcesProblem() {
      if (ctx.mode === 1) return ctx.source ? '' : 'Load a source to render.';
      if (streams.some(s => !s.src)) return 'Mode 2 needs a source for every stream.';
      const r = streams[0].src.rate; if (streams.some(s => s.src.rate !== r)) return 'All sources must have the same sample rate.';
      return '';
    }

    // Prediction.
    function sched() {
      if (countsProblem()) return null;
      let srcs = ctx.mode === 1 ? (ctx.source ? [ctx.source] : []) : streams.map(s => s.src);
      const preview = !srcs.length || srcs.some(s => !s);
      if (preview) srcs = streams.map(() => ({rate: 48000, samples: {length: 1}})).slice(0, ctx.mode === 1 ? 1 : streams.length);
      const rate = srcs[0].rate;
      const o = {cycles: streams.map(s => s.count), cycdur: state.cycdur, dur: state.dur, sr: rate, ochans: state.ochans, subdiv: state.subdiv, linger: state.linger, transit: state.transit, boost: state.boost,
        zig: state.order === ZIG, rnd: state.order === RND, lin: state.lin, mode: ctx.mode, lens: srcs.map(s => s.samples.length), maxEvents: 300000};
      if (!(o.cycdur >= .01 && o.dur >= o.cycdur && o.linger + o.transit >= 1 && Number.isInteger(o.ochans) && o.ochans >= 1 && o.ochans <= 16)) return null;
      const m = shifterSchedule(o); m.rate = rate; m.preview = preview; return m;
    }
    // The visible part of the beat map in seconds.
    function viewRange() {
      if (!model) return [0, 1];
      const total = model.frames / model.rate, cyc = model.CYC / model.rate;
      const span = view.zoom === 'all' ? total : view.zoom === 'group' ? cyc * (state.linger + state.transit) : view.zoom === '4' ? cyc * 4 : cyc;
      const s = Math.min(view.start, Math.max(0, total - span)); return [s, Math.min(total, s + span)];
    }
    // Beat map: the predicted beats of every stream, the streams in focus, and the beats CDP skips.
    function drawMap() {
      const box = surface('beatmap'); if (!box) return; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      if (!model || model.error) { $('mapread').textContent = ''; return; }
      const N = model.cycle.length, rate = model.rate, [a, b] = viewRange(), X = t => (t - a) / (b - a) * w, top = 16, rowH = (h - top - 4) / N;
      // groups: focus bands, linger then transit
      c.font = '10px ui-monospace,monospace';
      for (const g of model.groups) {
        const g0 = g.t / rate, gt = g.transitAt / rate, g1 = g0 + (state.linger + state.transit) * model.CYC / rate;
        if (g1 < a || g0 > b) continue;
        if (g.focus >= 0) {
          c.fillStyle = 'rgba(255,220,112,.35)'; c.fillRect(X(g0), top + g.focus * rowH, X(Math.min(gt, g1)) - X(g0), rowH);
          if (state.transit > 0) { const grad = c.createLinearGradient(X(gt), 0, X(g1), 0); grad.addColorStop(0, 'rgba(255,220,112,.35)'); grad.addColorStop(1, 'rgba(255,220,112,0)'); c.fillStyle = grad; c.fillRect(X(gt), top + g.focus * rowH, X(g1) - X(gt), rowH);
            const g2 = c.createLinearGradient(X(gt), 0, X(g1), 0); g2.addColorStop(0, 'rgba(255,220,112,0)'); g2.addColorStop(1, 'rgba(255,220,112,.35)'); c.fillStyle = g2; c.fillRect(X(gt), top + g.next * rowH, X(g1) - X(gt), rowH); }
        }
        line(c, X(g0), 0, X(g0), h, '#7a5b16', 1); if (state.transit > 0 && state.linger > 0) line(c, X(gt), top, X(gt), h, 'rgba(122,91,22,.35)', 1);
      }
      // cycle starts
      const cyc = model.CYC / rate; if ((b - a) / cyc < 400) for (let t = Math.ceil(a / cyc) * cyc; t <= b; t += cyc) line(c, X(t), top, X(t), h, 'rgba(80,96,92,.25)', 1);
      for (let n = 0; n < N; n++) { line(c, 0, top + (n + 1) * rowH, w, top + (n + 1) * rowH, '#d6dbcf'); c.fillStyle = '#50605c'; c.fillText(String(model.cycle[n]), 3, top + n * rowH + 11); }
      const dense = model.events.length > 40000;
      for (const e of model.events) { const t = e.t / rate; if (t < a || t > b) continue; const x = X(t), y = top + e.stream * rowH;
        c.fillStyle = STREAM_COLORS[e.stream % STREAM_COLORS.length]; const hh = e.flag === 1 ? rowH * .8 : e.flag === 2 ? rowH * .6 : rowH * .45;
        c.fillRect(x - (dense ? .5 : 1), y + (rowH - hh) / 2, dense ? 1 : 2, hh); }
      c.strokeStyle = '#a34728'; c.lineWidth = 1;
      for (const e of model.skipped) { const t = e.t / rate; if (t < a || t > b) continue; const x = X(t), y = top + e.stream * rowH + rowH / 2; c.beginPath(); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); c.stroke(); }
      const end = state.dur; if (end >= a && end <= b) { c.setLineDash([4, 3]); line(c, X(end), 0, X(end), h, '#a34728'); c.setLineDash([]); c.fillStyle = '#a34728'; c.fillText('dur', X(end) + 3, 10); }
      c.fillStyle = '#50605c';
      if (state.order === RND) { c.fillStyle = 'rgba(233,236,226,.85)'; c.fillRect(0, 0, w, h); c.fillStyle = '#3c514b'; c.font = '13px system-ui,sans-serif'; c.fillText('Random focus order (-r) is chosen inside CDP and is not predicted. See Placement for each possible focus.', 10, h / 2); }
      $('mapstart').textContent = seconds(a); $('mapend').textContent = seconds(b);
    }
    function syncView() { const total = model ? model.frames / model.rate : 1, [a, b] = viewRange(); $('mapPos').disabled = view.zoom === 'all' || total <= b - a; const room = Math.max(1e-9, total - (b - a)); $('mapPos').value = String(clamp(a / room, 0, 1)); }
    // Placement: where each stream's beats fall in one cycle for a chosen focus (no transit).
    function placement(focus) {
      const N = model.cycle.length, CYC = model.CYC, out = [];
      const gen = (a, b) => { const it = []; let n = 0; const rt = a / b; while (n < a / 2) { let fr = (rt * n) / a; fr = Math.round(fr * state.subdiv) / state.subdiv; it[n] = Math.round(CYC * fr); n++; } let m = n - 1; if (a % 2 === 0) it[n++] = Math.trunc(CYC / 2); while (n < a) { it[n] = CYC - it[m]; n++; m--; } return it; };
      for (let n = 0; n < N; n++) {
        const a = model.cycle[n], times = n === focus ? Array.from({length: a}, (_, k) => Math.round(state.cycdur / a * k * model.rate)) : gen(a, model.cycle[focus]);
        let run = -Infinity; const beats = times.map((t, k) => { const ok = t < CYC && t >= run; run = Math.max(run, t); return {t, k, ok}; });
        out.push(beats);
      }
      return out;
    }
    // Placement view: the beats of one cycle for the chosen focus.
    function drawPlacement() {
      const box = surface('placement'); if (!box) return; const {ctx: c, w, h} = box; c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      if (!model || model.error) return;
      const sel = $('placeFocus'), N = model.cycle.length;
      if (sel.options.length !== N || [...sel.options].some((o, i) => o.textContent !== String(model.cycle[i]))) { const keep = Number(sel.value) || 0; sel.replaceChildren(...model.cycle.map((n, i) => new Option(String(n), i))); sel.value = String(Math.min(keep, N - 1)); }
      const f = Number(sel.value) || 0, pl = placement(f), top = 4, rowH = (h - top - 14) / N, X = t => 28 + t / model.CYC * (w - 36);
      c.font = '10px ui-monospace,monospace';
      for (let k = 0; k <= state.subdiv; k++) { const x = X(k / state.subdiv * model.CYC); line(c, x, top, x, h - 14, 'rgba(80,96,92,.18)', 1); }
      for (let k = 0; k <= model.cycle[f]; k++) { const x = X(k / model.cycle[f] * model.CYC); line(c, x, top, x, h - 14, 'rgba(163,71,40,.35)', 1); }
      for (let n = 0; n < N; n++) {
        const y = top + n * rowH; if (n === f) { c.fillStyle = 'rgba(255,220,112,.35)'; c.fillRect(28, y, w - 36, rowH); }
        c.fillStyle = '#50605c'; c.fillText(String(model.cycle[n]), 3, y + rowH / 2 + 3); line(c, 28, y + rowH, w - 8, y + rowH, '#d6dbcf');
        for (const bt of pl[n]) { const x = X(bt.t);
          if (bt.ok) { c.fillStyle = STREAM_COLORS[n % STREAM_COLORS.length]; c.fillRect(x - 1, y + rowH * .2, 2.5, rowH * .6); }
          else { c.strokeStyle = '#a34728'; c.beginPath(); const yy = y + rowH / 2; c.moveTo(x - 3, yy - 3); c.lineTo(x + 3, yy + 3); c.moveTo(x + 3, yy - 3); c.lineTo(x - 3, yy + 3); c.stroke(); } }
      }
      c.fillStyle = '#50605c'; c.fillText('0', X(0) - 3, h - 3); c.textAlign = 'right'; c.fillText('1 cycle (' + fmt(state.cycdur, 4) + ' s)', w - 8, h - 3); c.textAlign = 'left';
      const skipped = pl.reduce((s, r) => s + r.filter(b => !b.ok).length, 0);
      $('placeread').textContent = 'Focus ' + model.cycle[f] + ': red lines are its beats, grey lines the subdiv grid. ' + (skipped ? skipped + ' beat' + (skipped > 1 ? 's are' : ' is') + ' skipped by CDP (×).' : 'No beats are skipped.');
    }
    // Text about the prediction.
    function readoutLines() {
      const lines = []; if (!model || model.error) return lines;
      const rate = model.rate, names = model.cycle;
      if (state.order === RND) lines.push('Random focus order: not predicted. Output ' + seconds(state.dur) + ' plus the end of the last sounds.');
      else {
        lines.push((model.capped ? 'Prediction stops at 300 000 events. ' : '') + 'Predicted: ' + model.events.length + ' events' + (model.preview ? '.' : ', output ' + seconds(model.frames / rate) + ' (' + seconds(state.dur) + ' plus the end of the last sounds).'));
        const order = model.groups.slice(0, 12).map(g => names[g.focus]).join(' → ') + (model.groups.length > 12 ? ' …' : '');
        lines.push('Focus order: ' + order + '. Each focus lasts ' + (state.linger + state.transit) + ' cycles (' + seconds((state.linger + state.transit) * state.cycdur) + ').');
        const order2 = model.skipped.filter(s => s.reason === 'order').length, voices = model.short;
        if (order2) lines.push(order2 + ' beats are skipped because they fall before an earlier beat of the same stream (×).');
        if (voices) lines.push(voices + ' beats are dropped because every voice of their stream is still sounding.');
      }
      if (state.lin && !(state.ochans > 2 && streams.length !== state.ochans)) lines.push('-l changes nothing here: it only applies with more than 2 channels and a different number of streams.');
      if (ctx.mode === 2) lines.push('Mode 2 writes 16-bit output: CDP cannot take the float-output prefix in this mode.');
      return lines;
    }

    function mount(holder) {
      const streamsSection = el('section', {class: 'section', html:
        '<div class="head"><h2>Streams (cycles)</h2><button id="addStream">Add stream</button><button id="saveCounts">Save cycles text</button><label class="button">Load cycles text<input type="file" id="loadCounts" accept=".txt,text/plain" aria-label="Load cycles text file"></label></div>' +
        '<p class="subtle">Rows stay in CDP’s order, fewest beats first, so in mode 2 each source stays with its count.</p>' +
        '<table class="streams"><thead><tr><th>#</th><th>Beats per cycle (cycles, 2–32767, distinct integers)</th><th>Speakers</th><th id="srcHead">Source (mode 2)</th><th></th></tr></thead><tbody id="streamRows"></tbody></table>' +
        '<div class="subtle" id="countmsg" role="status"></div><div role="alert" class="msg" id="streamMsg"></div>'});
      const mapSection = el('section', {class: 'section', html:
        '<div class="head"><h2>Beat map</h2><label>View <select id="zoom"><option value="all">Whole output</option><option value="group">One focus (linger + transit)</option><option value="4">4 cycles</option><option value="1">1 cycle</option></select></label><input id="mapPos" type="range" min="0" max="1" step="any" value="0" aria-label="View position" disabled><output id="mapread"></output></div>' +
        '<canvas id="beatmap" class="canvas paper-plot" aria-label="Predicted beats per stream against time"></canvas><div class="axis"><span id="mapstart">0 s</span><span id="mapend"></span></div>' +
        '<p class="subtle">One row per stream. Tall marks are focus beats, medium marks the next focus during a transit, × beats CDP skips. Yellow shows the focus and how it passes to the next stream.</p><div class="subtle" id="shiftRead"></div>'});
      const placeSection = el('section', {class: 'section', html:
        '<div class="head"><h2>Placement in one cycle</h2><label>Focus on <select id="placeFocus" aria-label="Focus stream"></select></label></div><canvas id="placement" class="canvas paper-plot" aria-label="Beat positions within one cycle for the chosen focus"></canvas><div class="subtle" id="placeread"></div>'});
      holder.closest('section').after(streamsSection, mapSection, placeSection);
      $('addStream').onclick = () => { let c = Math.max(...streams.map(s => s.count), 1) + 1; while (streams.some(s => s.count === c)) c++; streams.push({count: c, src: null}); sortStreams(); streamsChanged(); };
      $('saveCounts').onclick = () => download(($('presetName').value.trim() || 'SHIFTER') + '-cycles.txt', streams.map(s => s.count).join('\n') + '\n', 'text/plain');
      // Loads the counts from a text file and keeps the sources of counts that remain.
      $('loadCounts').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try {
          const nums = []; for (const raw of (await f.text()).split(/\r?\n/)) { const t = raw.trim(); if (!t || t[0] === ';') continue; for (const m of t.match(/[-+]?(\d+\.?\d*|\.\d+)/g) || []) nums.push(Math.round(Number(m))); }
          if (nums.length < 2) throw Error('The file needs at least two counts.');
          const old = streams.slice(); streams = nums.map(c => ({count: c, src: old.find(s => s.count === c)?.src || null})); sortStreams();
          $('countmsg').textContent = 'Loaded ' + nums.length + ' counts from ' + f.name + '.'; streamsChanged();
        } catch (err) { $('countmsg').textContent = err.message; } };
      $('zoom').onchange = () => { view.zoom = $('zoom').value; syncView(); drawMap(); };
      $('mapPos').oninput = () => { const total = model ? model.frames / model.rate : 1, [a, b] = viewRange(); view.start = Number($('mapPos').value) * Math.max(0, total - (b - a)); drawMap(); };
      // Hover on the beat map describes the nearest beat.
      $('beatmap').onpointermove = e => {
        if (!model || model.error || state.order === RND) return;
        const r = $('beatmap').getBoundingClientRect(), [a, b] = viewRange(), t = a + (e.clientX - r.left) / r.width * (b - a), N = model.cycle.length, top = 16, rowH = (r.height - top - 4) / N, n = Math.floor((e.clientY - r.top - top) / rowH);
        if (n < 0 || n >= N) { $('mapread').textContent = ''; return; }
        let best = null, bd = Infinity; const tol = 6 / r.width * (b - a);
        for (const ev of model.events) { if (ev.stream !== n) continue; const d = Math.abs(ev.t / model.rate - t); if (d < bd && d < tol) { bd = d; best = ev; } }
        const g = model.groups[Math.min(model.groups.length - 1, Math.floor(t / ((state.linger + state.transit) * model.CYC / model.rate)))];
        let text = 'Stream ' + model.cycle[n] + ' · ' + seconds(t);
        if (g) text += ' · focus ' + model.cycle[g.focus] + (state.transit > 0 ? ' → ' + model.cycle[g.next] : '');
        if (best) text += ' · beat ' + (best.beat + 1) + ' of ' + model.cycle[n] + ' at ' + seconds(best.t / model.rate) + (best.flag === 1 ? ' · focus level' : best.flag === 2 ? ' · next focus' : '');
        $('mapread').textContent = text;
      };
      $('beatmap').onpointerleave = () => { $('mapread').textContent = ''; };
      $('placeFocus').onchange = drawPlacement;
      new ResizeObserver(() => { drawMap(); drawPlacement(); }).observe($('beatmap'));
    }
    function mountSource(holder) {
      const use = el('button', {id: 'genUse', text: 'Use built-in click'});
      use.onclick = () => ctx.setSource(builtInClick(), 'Built-in click (40 ms)');
      $('file').closest('label').before(use);
    }
    function update() {
      model = sched();
      const lines = readoutLines();
      if (model?.preview) lines.unshift('Beat times shown without sources. Output length and voice limits depend on the sources.');
      $('shiftRead').replaceChildren(...lines.map(t => el('div', {text: t})));
      syncView(); drawMap(); drawPlacement();
    }
    function render() {
      $('file').closest('section').hidden = ctx.mode !== 1;
      model = sched(); drawStreams();   // the speaker column needs the model for the current streams
    }
    function problem() {
      if (state.cycdur > state.dur) return 'cycdur is longer than dur. CDP stops with “Cycle duration is less than output duration” (the message is reversed).';
      if (state.linger + state.transit < 1) return 'linger + transit must be at least 1.';
      if (model?.error) return model.error;
      if (model && !model.preview && model.tailSilent)
        return 'CDP would write a broken file (silent, or invalid samples after dur): with transit 0 and boost above 0, dur ends exactly on a focus change while the focus stream is still sounding. Change dur slightly, set transit to 1 or more, or set boost to 0.';
      return '';
    }
    // Status text: rendered length compared with the predicted length.
    function rendered(data) {
      const out = parseWave(data.out, true);
      const predicted = model && !model.capped && state.order !== RND ? ' · predicted ' + seconds(model.frames / model.rate) : '';
      return 'Rendered · ' + seconds(out.d) + predicted + ' · ' + out.channels + ' ch · ' + out.rate + ' Hz' + (out.channels > 2 ? ' · the browser player may mix down to stereo; the download keeps every channel' : '');
    }
    function restore(p) {
      if (!Array.isArray(p.counts) || p.counts.length < 2 || !p.counts.every(n => Number.isInteger(n) && n >= 2 && n <= 32767) || ![0, 1, 2].includes(p.parameters?.order) || !SUBDIVS.includes(p.parameters?.subdiv))
        throw Error('Incompatible or incomplete SHIFTER preset.');
      const old = streams.slice(); streams = p.counts.map(c => ({count: c, src: old.find(s => s.count === c)?.src || null})); sortStreams();
    }
    return {mount, mountSource, update, render, problem, rendered, restore,
      noSourceProblem: countsProblem,
      earlyProblem: () => countsProblem() || (ctx.mode === 2 ? sourcesProblem() : ''),
      idleStatus: () => sourcesProblem() ? 'Load sources to render.' : '',
      inputFiles: () => ctx.mode === 1 ? {'/in.wav': ctx.source.bytes} : Object.fromEntries(streams.map((s, i) => ['/in' + (i + 1) + '.wav', s.src.bytes])),
      argument: tables => { tables['/cycles.txt'] = streams.map(s => s.count).join('\n') + '\n'; return '/cycles.txt'; },
      downloadBase: () => (ctx.mode === 1 ? ctx.source.name : 'streams').replace(/\.wav$/i, '').replace(/[^\w.-]+/g, '-'),
      save: () => ({counts: streams.map(s => s.count)})};
  };
  const SUBDIVS = []; for (let n = 3; n <= 64; n++) if (n % 2 === 0 || n % 3 === 0) SUBDIVS.push(n);
  window.SHIFTER_SUBDIVS = SUBDIVS;
  // Number text as the single-file editor printed it: exponent forms become 12-place decimals.
  window.SHIFTER_TEXT = v => { const t = String(v); return t.includes('e') ? v.toFixed(12).replace(/0+$/, '').replace(/\.$/, '') : t; };
  // Presets from the single-file editor store order as 'forward' | 'zig' | 'rnd' and have no source reference.
  window.SHIFTER_IMPORT = function (p, ctx) {
    if (!p || typeof p !== 'object') return p;
    const q = {...p, parameters: {...p.parameters}};
    if (typeof q.parameters.order === 'string') q.parameters.order = ['forward', 'zig', 'rnd'].indexOf(q.parameters.order);
    if (!q.reference) q.reference = {seconds: ctx.d, rate: ctx.rate};
    if (!('automation' in q)) q.automation = null;
    return q;
  };
})();
CDP.process({
  key: 'shifter', program: 'shifter', argv0: 'shifter', title: 'SHIFTER', processId: 'cdp.shifter.shifter',
  paths: {cdp: 'Time domain › EXTEND › SHIFTER', soundshaper: 'Soundfile › REVERB/DELAY › SHIFTER', command: 'shifter shifter'},
  manual: 'shifter', engine: ['shifter'], mono: true,
  intro: 'Repeat the source in several streams at once, each with its own number of beats per cycle. One stream at a time is the focus: it plays evenly and louder, and the others are fitted to its pulse. The focus then moves to the next stream.',
  modes: [{label: 'One source for every stream'}, {label: 'One source per stream'}],
  sourceless: mode => mode === 2,
  // Mode 2 cannot take the float-output prefix: CDP then reads the last source name as the output.
  outputPath: mode => mode === 1 ? '-f/out.wav' : '/out.wav',
  params: [
    {id: 'cycdur', native: 'cycdur', desc: 'Cycle length', type: 'number', unit: 's', range: [.01, 3600], init: 2, note: 'not above dur', value: s => SHIFTER_TEXT(s.cycdur)},
    {id: 'dur', common: 'duration', native: 'dur', desc: 'Output duration', type: 'number', unit: 's', range: [0, 32767], init: 16, note: 'at least cycdur', value: s => SHIFTER_TEXT(s.dur)},
    {id: 'ochans', common: 'channels', native: 'ochans', desc: 'Output channels', type: 'integer', range: [1, 16], init: 2},
    {id: 'subdiv', native: 'subdiv', desc: 'Placement grid', type: 'choice', rangeText: '3–64, multiple of 2 or 3', options: SHIFTER_SUBDIVS.map(String), optionValues: SHIFTER_SUBDIVS, init: 16},
    {id: 'linger', native: 'linger', desc: 'Cycles held on one focus', type: 'integer', range: [0, 32767], init: 2},
    {id: 'transit', native: 'transit', desc: 'Cycles moving to the next focus', type: 'integer', range: [0, 32767], init: 2},
    {id: 'boost', native: 'boost', desc: 'Focus level boost', type: 'number', range: [0, 10], rangeText: '0–10 × stream level', init: 1, value: s => SHIFTER_TEXT(s.boost)},
    {id: 'order', desc: 'Focus order', type: 'choice', label: 'Focus order', options: ['Forward (no flag)', 'Zigzag (-z)', 'Random (-r)'], args: ['', '-z', '-r'], init: 0},
    {id: 'lin', flag: '-l', desc: 'Linear speaker array', type: 'switch', states: ['ring', 'line for more than 2 channels']}
  ],
  modules: [{use: 'shifterStreams'}],
  argv: ['@module:shifterStreams', 'cycdur', 'dur', 'ochans', 'subdiv', 'linger', 'transit', 'boost', 'order', 'lin'],
  importPreset: (p, ctx) => SHIFTER_IMPORT(p, ctx),
  notesHTML: '<summary>Engine notes · shifter.c behaviour not in the manual</summary><ul>' +
    '<li>Every stream spans the same cycle. The focus stream plays its beats evenly. Each other stream places the first half of its beats on the focus stream’s beat positions and mirrors the second half back from the end of the cycle, so all streams meet at the start and end of each cycle and differ in the middle. Positions are rounded to 1 ÷ subdiv of the whole cycle, not of one beat.</li>' +
    '<li>A stream with more beats than the focus gets beats that fall before an earlier beat. CDP only starts beats in time order and skips these. Beats that round to the same position play together.</li>' +
    '<li>During transit the beat positions move in a straight line from the current focus layout to the next one, and the boost passes from the current focus to the next.</li>' +
    '<li>CDP sorts the counts from fewest beats to most. In mode 2 the first file goes with the smallest count whatever order the counts file uses.</li>' +
    '<li>Mode 2 cannot use the float-output prefix: CDP then takes the last source name as the output file. The editor writes 16-bit output in mode 2. On the command line this can overwrite the last source.</li>' +
    '<li>Output lasts dur plus the end of every sound still playing. Louder output is normalised to 0.95. After dur the transit level ramp keeps running, so boosted sounds that ring past dur change level.</li>' +
    '<li>CDP keeps applying the boost after dur. With transit 0 and boost above 0, if dur ends exactly where the focus changes and a focus sound is still playing, the level calculation divides by zero. CDP then writes invalid (NaN) samples after dur, and in some cases the whole file is silent. The editor blocks this case for forward and zigzag order. With random order it cannot predict it, so avoid a dur that is a whole number of focus periods.</li>' +
    '<li>-r has no seed. Each build repeats the same order on every run, but the browser engine and the Mac binary use different random generators, so their orders differ. The code often holds one focus for two or three groups. The editor does not predict this order.</li>' +
    '<li>If cycdur is longer than dur, CDP stops with “Cycle duration is less than output duration”; the message is reversed.</li>' +
    '<li>Speakers: with as many streams as channels each stream has its own channel. With 2 channels, or with -l, streams are spread evenly from the first to the last channel. Otherwise they are spread around a ring.</li>' +
    '<li>Each stream has a fixed number of voices. A beat that arrives while all of its stream’s voices are still sounding is dropped. The beat map shows these as ×.</li></ul>',
  css: '.help pre{white-space:pre-wrap;background:var(--soft);padding:6px}#shiftRead div{margin:2px 0}.section>.subtle{margin:2px 0 4px;font-size:12px}#beatmap{height:220px}#placement{height:170px}#mapread{font:12px ui-monospace,monospace}table.streams{border-collapse:collapse;margin:4px 0}table.streams th,table.streams td{text-align:left;padding:3px 10px 3px 0;font-size:13px}table.streams input{width:6em}#mapPos{width:180px}'
});
