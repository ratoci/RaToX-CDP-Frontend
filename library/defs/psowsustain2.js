// PSOW SUSTAIN2 · definition for cdp-lib
// CDP: psow sustain2 infile outfile start end dur vibfrq vibdepth nudge          (no pitch data)
// "iidDDi" (start and end are read as times). Ranges (setup_psow_param_ranges_and_defaults): start, end 0–duration (0),
// dur source duration–32767, vibfrq 0–20 (6.5), vibdepth 0–3 semitones (0), nudge −24 to +24 (0).
// psow.c (PSOW_EXTEND2 set-up): start and end each move to the nearer downward zero crossing (next_down_zcross /
// last_down_zcross), then both move by nudge crossings. The grain between them is written
// round((dur − source duration) ÷ grain length) times after the sound up to start; then the sound from end follows.
// vibrato() shifts the position after each copy; vibfrq and vibdepth are read at the output time.
(function () {
  const P = window.PSOW_COMMON, {$, el, fmt, surface, line, clamp} = CDP.util;
  // ---- port of psow.c's zero-crossing search (on the whole file; CDP searches a buffer around start)
  function next(b, h) { const N = b.length; let v = b[h]; while (v <= 0) { if (++h >= N) return -1; v = b[h]; } while (v > 0) { if (++h >= N) return -1; v = b[h]; } return h; }
  function last(b, h) { let v = b[h]; while (v <= 0) { if (--h < 0) return -1; v = b[h]; } while (v >= 0) { if (--h < 0) return -1; v = b[h]; } while (v < 0) { if (--h < 0) return -1; v = b[h]; } return h + 1; }
  // Moves a boundary by whole zero crossings, with CDP's error when it leaves the sound.
  function nudge(b, here, k) {
    for (; k > 0; k--) { here = next(b, here); if (here < 0) throw Error('nudge moves the grain past the end of the sound (CDP: “Nudged zero-cross not found”).'); }
    for (; k < 0; k++) { here = last(b, here); if (here < 0) throw Error('nudge moves the grain past the start of the sound (CDP: “Nudged zero-cross not found”).'); }
    return here;
  }
  // Finds the grain between start and end, as CDP adjusts it to zero crossings.
  function grain(c) {
    const b = c.source.samples, r = c.source.rate, N = b.length, s = c.state, i0 = Math.round(s.start * r), i1 = Math.round(s.end * r);
    if (s.end <= s.start) throw Error('end must be after start (CDP: “Start and End times for grain are incompatible”).');
    let a;
    if (i0 === 0) { if (s.nudge < 0) throw Error('A negative nudge needs a start after 0 (CDP: “Nudge incompatible with given start position”).'); a = 0; }
    else {
      let here = i0, got = false, nc = next(b, here), lc = last(b, here); if (lc < 0) lc = 0;
      if (nc < 0) { here = lc; got = true; }
      if (lc === 0) { if (nc >= 0) here = nc - here > here ? nc : 0; got = true; }
      if (here < 0) throw Error('No zero crossing near start (CDP: “Failed to find zero-cross point”).');
      if (!got) here = nc - here < here - lc ? nc : lc;
      a = nudge(b, here, s.nudge);
    }
    let z;
    if (i1 >= N) { if (s.nudge > 0) throw Error('A positive nudge needs an end before the end of the sound (CDP: “Nudge incompatible with given end position”).'); z = N; }
    else {
      let here = i1, got = false; const nc = next(b, here), lc = last(b, here);
      if (nc < 0) { here = lc; got = true; } else if (lc < 0) { here = nc; got = true; }
      if (here < 0) throw Error('No zero crossing near end (CDP: “Failed to find zero-cross point”).');
      if (!got) here = nc - here < here - lc ? nc : lc;
      z = nudge(b, here, s.nudge);
    }
    if (z - a <= 0) throw Error('start and end fall on the same zero crossing (CDP: “Times too close to find a grain”); move them further apart.');
    const dp = P.durProblem(c); if (dp) throw Error(dp);
    const extra = c.curves.duration - N / r, repets = Math.round(extra * r / (z - a));
    if (repets <= 1) throw Error('dur adds ' + fmt(extra, 4) + ' s to the source, but the grain is ' + fmt((z - a) / r, 4) + ' s long, so CDP would write it only ' + repets + ' time' + (repets === 1 ? '' : 's') + ' (CDP: “File will not be extended”). Make dur at least ' + fmt(N / r + 1.5 * (z - a) / r, 4) + ' s, or select a shorter grain.');
    let opos = a, end = a, vval = 0, vpos = 0;
    for (let k = 0; k < repets; k++) {
      const t = opos / r; opos += z - a; end = Math.max(end, opos);
      const vf = c.curves.valueAt('vibfrq', t), vd = c.curves.valueAt('vibdepth', t);
      if (vd > 0) { const L = Math.round(r / vf); const adv = vval === 0 ? 0 : (z - a) / L; vpos = (vpos + adv * 2 * Math.PI) % (2 * Math.PI); vval += z - a; opos += Math.round(Math.sin(vpos) * (2 ** (vd / 12) - 1) * (z - a)); }
    }
    return {a, z, repets, out: Math.max(end, opos + N - z)};
  }
  // MODULE: Sustain grain. Selects the grain on the waveform and shows it enlarged.
  CDP.modules.sustain2Grain = function (ctx) {
    let info = null, error = '', sel = null;
    // Drag across the waveform to select start–end in one move; a press within 6 px of an orange line moves only that line.
    const box = () => $('source').getBoundingClientRect(), tAt = e => { const b = box(); return clamp((e.clientX - b.left) / b.width, 0, 1) * ctx.source.d; };
    const r6 = t => Math.round(t * 1e6) / 1e6;
    // Starts a selection. Within 6 px of a limit line the standard handler takes over and moves only that line.
    function pointerDown(e) {
      if (e.button !== 0 || !ctx.source || ctx.fitPending()) return false;
      const b = box(), px = t => b.left + t / ctx.source.d * b.width;
      if (Math.abs(e.clientX - px(ctx.state.start)) < 6 || Math.abs(e.clientX - px(ctx.state.end)) < 6) return false;
      const len = Math.max(0, ctx.state.end - ctx.state.start), t = tAt(e);
      sel = {id: e.pointerId, t0: t, moved: false}; $('source').setPointerCapture(e.pointerId);
      ctx.state.start = r6(t); ctx.state.end = r6(Math.min(ctx.source.d, t + (len || .005)));   // a click keeps the grain length
      ctx.markChanged(); ctx.sync(); return true;
    }
    // Dragging sets start and end.
    function pointerMove(e) {
      if (!sel || e.pointerId !== sel.id) return false;
      const t = tAt(e), b = box(); if (!sel.moved && Math.abs(t - sel.t0) / ctx.source.d * b.width < 3) return true;
      sel.moved = true; ctx.state.start = r6(Math.min(sel.t0, t)); ctx.state.end = r6(Math.max(sel.t0, t)); ctx.markChanged(); ctx.sync(); return true;
    }
    function pointerLost(e) { if (!sel || e.pointerId !== sel.id) return false; sel = null; return true; }
    function compute() { info = null; error = ''; if (!ctx.source) return; try { info = grain(ctx); } catch (e) { error = e.message; } }
    // Shades the adjusted grain on the source waveform.
    function drawSource(box) {
      if (!info || !ctx.source) return; const {ctx: c, w, h} = box, N = ctx.source.samples.length;
      c.fillStyle = '#ad4b2e55'; c.fillRect(info.a / N * w, 0, Math.max(2, (info.z - info.a) / N * w), h);
    }
    // Enlarged view of the grain with some context on both sides.
    function paint() {
      const b = $('s2Lens') && surface('s2Lens'); if (!b) return; const {ctx: c, w, h} = b;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (!info) { c.fillStyle = '#9fb7b4'; c.font = '12px system-ui'; c.fillText(error || 'Load a mono sound.', 8, h / 2); $('s2Info').textContent = ''; return; }
      const s = ctx.source.samples, r = ctx.source.rate, len = info.z - info.a, pad = Math.max(16, Math.round(len * .5)), x0 = info.a - pad, x1 = info.z + pad, X = i => (i - x0) / (x1 - x0) * w;
      c.fillStyle = '#ad4b2e33'; c.fillRect(X(info.a), 0, X(info.z) - X(info.a), h);
      line(c, 0, h / 2, w, h / 2, '#3f5555');
      c.strokeStyle = '#e8f2ef'; c.lineWidth = 1; c.beginPath();
      for (let x = 0; x < w; x++) { const i = Math.round(x0 + x / w * (x1 - x0)), v = i >= 0 && i < s.length ? s[i] : 0; const y = h * (.5 - .46 * v); x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      for (const [i, t] of [[Math.round(ctx.state.start * r), 'start'], [Math.round(ctx.state.end * r), 'end']]) if (i >= x0 && i <= x1) { line(c, X(i), 0, X(i), h, '#7fd0ff88', 1); c.fillStyle = '#7fd0ff'; c.font = '11px system-ui'; c.fillText(t, X(i) + 3, 12); }
      line(c, X(info.a), 0, X(info.a), h, '#ffb178', 2); line(c, X(info.z), 0, X(info.z), h, '#ffb178', 2);
      $('s2Info').textContent = 'Grain ' + fmt(info.a / r, 6) + '–' + fmt(info.z / r, 6) + ' s · ' + len + ' samples (' + fmt(r / len, 1) + ' Hz if it is one period) · written ' + info.repets + ' times (held about ' + fmt(info.repets * len / r, 3) + ' s) · output about ' + fmt(info.out / r, 4) + ' s';
    }
    function mountSource(holder) {
      holder.append(el('div', {class: 'grain-ranges'}, el('h3', {text: 'Held grain'}),
        el('p', {class: 'subtle', text: 'Drag across the waveform to select the grain (start to end); drag near an orange line on the waveform to move only that end. Below, enlarged: CDP moves start and end to the nearer downward zero crossing, then moves both by nudge crossings. The orange lines are the grain CDP will hold; the blue lines are start and end as set. A short grain (one or a few periods) gives a steady tone; a long one gives a loop. dur is the whole output: the source plus the hold time.'}),
        el('canvas', {id: 's2Lens', class: 'canvas wave', style: 'height:120px', 'aria-label': 'The held grain, enlarged'}),
        el('div', {id: 's2Info', class: 'subtle mono'})));
      new ResizeObserver(paint).observe($('s2Lens'));
    }
    const refresh = () => { compute(); paint(); };
    return {mountSource, drawSource, pointerDown, pointerMove, pointerLost, render: refresh, update: refresh, sourceLoaded: refresh, problem: () => { compute(); return error; }};
  };
  const mk = (id, label) => ({...P.marker(id, label)});
  CDP.process({
    key: 'psowsustain2', ...PSOW_CMD('psow', 'sustain2'), title: 'PSOW SUSTAIN2', processId: 'cdp.psow.sustain2',
    paths: P.paths('SUSTAIN2', 'psow sustain2'), manual: 'psowsustain2', dataPanel: true, mono: true,
    timeline: P.holdTimeline,
    intro: 'Holds one grain that you mark by hand (drag across the waveform): the sound plays up to start, the grain between start and end is repeated until the output is dur long, then the sound continues from end. dur is the length of the whole result, so it must be longer than the source; it is set to source + 2 s when you load a sound. No pitch trace is needed. nudge shifts the grain by whole zero crossings; mixing renders with different nudges gives phasing.',
    params: [
      {id: 'start', native: 'start', type: 'number', desc: 'Start of the grain', unit: 's', range: [0, d => d], rangeText: '0 to source duration; drag on the waveform', init: d => d / 2},
      {id: 'end', native: 'end', type: 'number', desc: 'End of the grain', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => d / 2 + .005},
      {id: 'nudge', native: 'nudge', type: 'integer', desc: 'Move the grain by zero crossings', range: [-24, 24], rangeText: '−24 to +24', init: 0},
      {id: 'vibfrq', native: 'vibfrq', type: 'curve', desc: 'Vibrato frequency', unit: 'Hz', range: [0, 20], rangeText: '0–20 Hz', init: 6.5, view: [0, 12]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 3], rangeText: '0–3 semitones', init: 0, view: [0, 3]}],
    markers: [mk('start', 'start'), mk('end', 'end')],
    modules: [{use: 'sustain2Grain'}],
    argv: ['start', 'end', '@duration', 'vibfrq', 'vibdepth', 'nudge'],
    check: (s, c) => P.durProblem(c),
    notes: [P.note('SUSTAIN2', 'No pitch data: you choose the grain. CDP searches for the zero crossings in a buffer around start; the page searches the whole file, which gives the same crossings unless start and end are far apart. Larger grains give a coarser result.')]
  });
})();
