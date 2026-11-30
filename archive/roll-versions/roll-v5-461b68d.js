CDP.curveEditor = function (def, defs, ctx, host, P = '') {   // P: id prefix of a second timeline (timelineSection)
  const {evalLimit, markChanged, update, drawSource, fitPending, title} = host;
  // Pitch lanes offer a Monophonic roll. ROTOR has two (minp, maxp); the first keeps the ids 'pitchSnap' and 'rollHint'.
  const PITCHES = defs.filter(p => p.pitch).map(p => p.id), PITCH = PITCHES[0], rolls = {};
  const isPitch = id => PITCHES.includes(id), rollOn = id => isPitch(id) && !!rolls[id];
  // 'hz' and 'ratio' lanes are drawn on a log scale in the roll and Curved modes. A speed ratio is edited in semitones.
  const hertzPitch = id => ['hz', 'ratio'].includes(params[id].def.pitch);
  const pitchNumber = (id, value) => params[id].def.pitch === 'hz' ? 69 + 12 * Math.log2(value / 440) : params[id].def.pitch === 'ratio' ? 12 * Math.log2(value) : value;
  const pitchValue = (id, note) => params[id].def.pitch === 'hz' ? 440 * 2 ** ((note - 69) / 12) : params[id].def.pitch === 'ratio' ? 2 ** (note / 12) : note;
  const snapBox = id => $(id === PITCH ? 'pitchSnap' : id + 'PitchSnap'), hintId = id => id === PITCH ? 'rollHint' : id + 'RollHint';
  const pitchStep = id => params[id].def.glissando ? Number(snapBox(id).value) : Number(snapBox(id).checked);
  function snapPitch(id, value) {
    const step = pitchStep(id);
    return step ? pitchValue(id, Math.round(pitchNumber(id, value) / step) * step) : value;
  }
  const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  function pitchReadout(id, value) {
    const midi = pitchNumber(id, value);
    if (!Number.isFinite(midi)) return '';
    if (params[id].def.pitch === 'st') return (midi > 0 ? '+' : '') + fmt(midi, 3) + ' st';
    if (params[id].def.pitch === 'ratio') return (midi > 0 ? '+' : '') + fmt(midi, 3) + ' st · ratio ' + fmt(value, 5);
    const note = Math.round(midi - 1e-10), cents = Math.round((midi - note) * 100);
    const name = noteNames[(note % 12 + 12) % 12] + (Math.floor(note / 12) - 1);
    return name + (cents ? ' ' + (cents > 0 ? '+' : '−') + Math.abs(cents) + '¢' : '') + ' · MIDI ' + fmt(midi, 3);
  }
  const laneActive = id => host.active(defs.find(p => p.id === id));
  const palette = ['#315e91', '#ad502a', '#55711c', '#8c4085', '#317576', '#ba434b', '#855d1b', '#4e4b86', '#2f804e', '#8a5c4c', '#5b6d89', '#99486a', '#306953'];
  const params = Object.fromEntries(defs.map((d, i) => [d.id, {id: d.id, title: labelFor(d), unit: d.unit || '', color: palette[(d.colorIndex ?? i) % palette.length],
    initial: d.init, lo: d.range[0], hi: d.range[1], value: evalLimit(d.init), def: d}]));
  const ids = Object.keys(params);
  const layouts = {all: [ids], separate: ids.map(k => [k])};
  const groupNames = {};
  for (const [layout, groups] of Object.entries(def.groups || {})) {
    layouts[layout] = Object.values(groups);
    groupNames[layout] = Object.fromEntries(Object.entries(groups).map(([label, group]) => [group.join(), label]));
  }
  const timeline = def.timeline || {};
  const durMin = timeline.range?.[0] ?? 0, durMax = timeline.range?.[1] ?? 32767;
  let duration = 3, cursor = 0, bpm = 60, unit = 's', selected = null, selectedSegment = null, drag = null, frame = 0;
  const bounds = id => [evalLimit(params[id].lo), evalLimit(params[id].hi)];
  function changed() { markChanged(); sync(); }
  function sync() {
    $(P + 'cursorlabel').textContent = 'Cursor ' + timeText(cursor);
    for (const [id, p] of Object.entries(params)) {
      const field = $(id + 'val');
      const value = selected?.id === id ? selected.node.v : at(p, cursor);
      if (document.activeElement !== field) field.value = fmt(value, 8);
      $(id + 'dist').value = p.distribution?.kind || 'linear';
      $(id + 'dist').disabled = !!stepKind(p) || glissOn(p);
      $(id + 'mode').value = p.curve ? (rollOn(id) ? 'roll' : glissOn(p) ? 'glissando' : 'curve') : 'fixed';
      if (isPitch(id)) { const on = p.curve && rollOn(id); $(hintId(id)).hidden = !on; $(id).style.height = on && !p.def.glissando ? '320px' : ''; }
      if (p.def.glissando) {
        const segment = currentSegment(p);
        $(id + 'glissControls').hidden = !glissOn(p);
        $(id + 'straighten').disabled = !segment;
        $(id + 'segmentRange').textContent = segment ? timeText(segment[0].t) + ' → ' + timeText(segment[1].t) : '';
        $(id + 'noteReadout').textContent = pitchReadout(id, document.activeElement === field ? field.valueAsNumber : value);
      }
      $(id + 'del').hidden = selected?.id !== id || !p.curve || selected.node.t === 0;
      $(id + 'clear').disabled = !p.points.length;
      const [a, b] = axisRange(id);
      $(id + 'outside').textContent = (p.curve ? p.points : [{v: p.value}]).some(n => n.v < a || n.v > b) ? 'Values outside view' : '';
    }
    redraw(); update(); drawSource();
  }
  function redraw() { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(); }); }
  function distribution(s, value, inverse = false) {
    if (!s) return value;
    const u = (value - s.lo) / (s.hi - s.lo), k = s.k, log = Math.log1p(k);
    const exp = (s.kind === 'exp') === inverse;
    const slope = exp ? log / k : k / log;
    const endSlope = exp ? slope * (1 + k) : slope / (1 + k);
    let v;
    if (u < 0) v = u * slope;
    else if (u > 1) v = 1 + (u - 1) * endSlope;
    else if (u === 0 || u === 1) v = u;
    else v = exp ? Math.expm1(u * log) / k : Math.log1p(k * u) / log;
    return s.lo + v * (s.hi - s.lo);
  }
  function validDistribution(s) {
    return s == null || (['exp', 'log'].includes(s.kind) && Number.isFinite(s.lo) && Number.isFinite(s.hi) && s.hi > s.lo && Number.isFinite(s.k) && s.k > 0 && s.k <= 1e8);
  }
  function between(s, a, b, w) {
    if (a === b || w === 0) return a; if (w === 1) return b;
    if (!s) return a + (b - a) * w;
    const x = distribution(s, a), y = distribution(s, b);
    return clamp(distribution(s, x + (y - x) * w, true), Math.min(a, b), Math.max(a, b));
  }
  // MODULE: Glissando curve. Set glissando: true on a Type 1 pitch lane.
  // pitch selects the native units ('hz', 'midi', or 'st'). The editor draws in semitones;
  // spline handles store a time fraction and semitone offset from the straight pitch line.
  function glissOn(p) { return p.curve && p.glissando; }
  const lerp = (a, b, t) => a + (b - a) * t;
  function bezier(a, b, c, d, t) {
    const w = 1 - t;
    return w ** 3 * a + 3 * w * w * t * b + 3 * w * t * t * c + t ** 3 * d;
  }
  function splineFor(id, a, b) {
    const start = pitchNumber(id, a.v), end = pitchNumber(id, b.v);
    const [lo, hi] = bounds(id).map(v => pitchNumber(id, v)), bend = (end - start) * (a.bend ?? 0) / 3;
    const handles = a.handles ?? [[1 / 3, bend], [2 / 3, bend]];
    return [[0, start], ...handles.map(([x, offset]) => [x, clamp(lerp(start, end, x) + offset, lo, hi)]), [1, end]];
  }
  function splineCoord(spline, axis, t) {
    return bezier(spline[0][axis], spline[1][axis], spline[2][axis], spline[3][axis], t);
  }
  function splineTime(spline, x) {
    if (x <= 0 || x >= 1 || (spline[1][0] === 1 / 3 && spline[2][0] === 2 / 3)) return x;
    let lo = 0, hi = 1;
    for (let i = 0; i < 38; i++) {
      const mid = (lo + hi) / 2;
      if (splineCoord(spline, 0, mid) < x) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function glissValue(id, a, b, w, spline) {
    if (w === 0) return a.v;
    if (w === 1) return b.v;
    if (!a.handles) {
      if (a.v === b.v) return a.v;
      const value = pitchValue(id, lerp(pitchNumber(id, a.v), pitchNumber(id, b.v), w + (a.bend ?? 0) * w * (1 - w)));
      return clamp(value, Math.min(a.v, b.v), Math.max(a.v, b.v));
    }
    const s = spline ?? splineFor(id, a, b);
    return clamp(pitchValue(id, splineCoord(s, 1, splineTime(s, w))), ...bounds(id));
  }
  function splitSpline(s, t) {
    const mix = (a, b) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const ab = mix(s[0], s[1]), bc = mix(s[1], s[2]), cd = mix(s[2], s[3]);
    const abc = mix(ab, bc), bcd = mix(bc, cd), pivot = mix(abc, bcd);
    return [[s[0], ab, abc, pivot], [pivot, bcd, cd, s[3]]];
  }
  function splineHandles(s) {
    const [x0, y0] = s[0], [x1, y1] = s[3];
    return [s[1], s[2]].map(([x, y]) => {
      const fraction = clamp((x - x0) / (x1 - x0), 0, 1);
      return [fraction, y - lerp(y0, y1, fraction)];
    });
  }
  // The same quadratic restricted to a subinterval, with its endpoints renormalized.
  function partialBend(bend, from, to) {
    return clamp(bend * (to - from) / (1 + bend * (1 - from - to)), -1, 1);
  }
  function glissPoints(p) {
    const points = p.points.filter(n => n.t < duration);
    const last = points.at(-1), next = p.points[points.length];
    if ((last?.bend || last?.handles) && next?.t > duration) {
      const w = (duration - last.t) / (next.t - last.t);
      if (last.handles) {
        const spline = splineFor(p.id, last, next);
        points[points.length - 1] = {...last, handles: splineHandles(splitSpline(spline, splineTime(spline, w))[0])};
      } else points[points.length - 1] = {...last, bend: partialBend(last.bend, 0, w)};
    }
    return [...points, {t: duration, v: at(p, duration)}];
  }
  function sampleGliss(p, points, step = 0) {
    const {id} = p, rows = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], span = b.t - a.t;
      const spline = a.handles ? splineFor(id, a, b) : null;
      const valueAt = t => glissValue(id, a, b, (t - a.t) / span, spline);
      const varied = a.v !== b.v || a.handles;
      if (varied && step) {
        const first = Math.floor(a.t / step) + 1, last = Math.ceil(b.t / step) - 1;
        if (rows.length + last - first > 250000) throw Error('Grid table too large for the editor. Choose a coarser grid or Adaptive sampling.');
        for (let k = first; k <= last; k++) {
          const t = k * step;
          if (t > a.t + 1e-12 && t < b.t - 1e-12) rows.push({t, v: valueAt(t)});
        }
      } else if (varied) {
        function subdivide(left, right, depth) {
          const width = right.t - left.t;
          // Checking off-centre as well catches bends whose errors cross zero near the midpoint.
          const error = u => Math.abs(pitchNumber(id, valueAt(left.t + width * u)) -
            pitchNumber(id, left.v + (right.v - left.v) * u));
          if (depth < 18 && width > 1e-9 && [.25, .5, .75].some(u => error(u) > .01)) {
            const t = left.t + width / 2, mid = {t, v: valueAt(t)};
            subdivide(left, mid, depth + 1); subdivide(mid, right, depth + 1);
          } else rows.push(right);
        }
        subdivide(a, b, 0);
        continue;
      }
      rows.push(b);
    }
    return rows;
  }
  // Breakpoint export: nonlinear segments are sampled at grid divisions or adaptively.
  function enginePoints(p) {
    if (glissOn(p)) return sampleGliss(p, glissPoints(p), $(P + 'sampling').value === 'grid' ? gridSeconds() : 0);
    const points = activePoints(p);
    if (!p.distribution || points.length < 2) return points;
    if ($(P + 'sampling').value === 'grid') {
      const step = gridSeconds(), sampled = [points[0]];
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (a.v !== b.v) {
          const first = Math.floor(a.t / step) + 1, last = Math.ceil(b.t / step) - 1;
          if (!Number.isFinite(last) || sampled.length + last - first > 250000) throw Error('Grid table too large for the editor. Choose a coarser grid or Adaptive sampling.');
          for (let k = first; k <= last; k++) {
            const t = k * step;
            if (t - a.t <= 1e-12 || b.t - t <= 1e-12) continue;
            sampled.push({t, v: between(p.distribution, a.v, b.v, (t - a.t) / (b.t - a.t))});
          }
        }
        sampled.push(b);
      }
      return sampled;
    }
    const dense = [points[0]];
    function add(a, b, depth) {
      const mid = {t: (a.t + b.t) / 2, v: between(p.distribution, a.v, b.v, .5)};
      const tolerance = 1e-8 + 0.0001 * Math.max(Math.abs(mid.v), 1e-8);
      if (depth < 18 && b.t - a.t > 1e-9 && Math.abs(mid.v - (a.v + b.v) / 2) > tolerance) { add(a, mid, depth + 1); add(mid, b, depth + 1); }
      else dense.push(b);
    }
    for (let i = 1; i < points.length; i++) add(points[i - 1], points[i], 0);
    return dense;
  }
  function affineScale(s, from, to, lo, hi) {
    if (!s) return null;
    const f = v => lo + (v - from) / (to - from) * (hi - lo);
    return {...s, lo: f(s.lo), hi: f(s.hi)};
  }
  function at(p, t) {
    if (!p.curve || !p.points.length) return p.value;
    const points = p.points;
    if (stepKind(p)) return steppedValue(p, t);
    let low = 0, high = points.length; while (low < high) { const mid = Math.floor((low + high) / 2); if (points[mid].t <= t) low = mid + 1; else high = mid; }
    const right = low === points.length ? -1 : low;
    if (right === 0) return points[0].v;
    if (right === -1) return points[points.length - 1].v;
    const a = points[right - 1], b = points[right], w = (t - a.t) / (b.t - a.t);
    return glissOn(p) ? glissValue(p.id, a, b, w) : between(p.distribution, a.v, b.v, w);
  }
  function activePoints(p) {
    const pts = p.points.filter(n => n.t < duration);
    return [...pts, {t: duration, v: at(p, duration)}];
  }
  const factor = () => unit === 's' ? 1 : bpm / 60;
  const timeText = t => fmt(t * factor(), 3) + (unit === 's' ? ' s' : ' beats');
  // host.timeGrid: an extra grid choice from a module (ENVSPEAK syllables) with its own snap times and lines.
  const TG = host.timeGrid, tgOn = () => TG && $(P + 'grid').value === TG.value;
  const gridSeconds = () => (tgOn() ? (unit === 's' ? .5 : 1) : Number($(P + 'grid').value)) / factor();
  function snapTime(t, id) {
    if (tgOn()) return clamp($(P + 'snap').checked ? TG.snap(t, id) : t, 0, duration);
    return clamp($(P + 'snap').checked ? Math.round(t / gridSeconds()) * gridSeconds() : t, 0, duration);
  }
  function setGrid() {
    const options = unit === 's' ? [[.01, '10 ms'], [.05, '50 ms'], [.1, '100 ms'], [.25, '250 ms'], [.5, '0.5 s'], [1, '1 s'], [5, '5 s']] : [[1 / 8, '⅛ beat'], [1 / 6, '⅙ beat'], [.25, '¼ beat'], [1 / 3, '⅓ beat'], [.5, '½ beat'], [1, '1 beat'], [4, '4 beats']];
    $(P + 'grid').replaceChildren(...(TG ? [new Option(TG.label, TG.value)] : []), ...options.map(([v, s]) => new Option(s, v)));
    $(P + 'grid').value = TG ? TG.value : unit === 's' ? .5 : 1;
  }
  function setPoint(id, t, v) {
    const p = params[id]; v = clamp(v, ...bounds(id)); if (p.def.integer) v = Math.round(v);
    if (!p.curve) { p.value = v; selected = null; return null; }
    if (!p.points.length && t > 0) p.points.push({t: 0, v: p.value});
    let node = p.points.find(n => Math.abs(n.t - t) < 1e-8);
    if (!node) { node = {t, v}; p.points.push(node); p.points.sort((a, b) => a.t - b.t); }
    node.v = v; selected = {id, node}; return node;
  }
  function yScale(id, v) {
    const p = params[id], [lo, hi] = axisRange(id);
    if (p.curve && (rollOn(id) || glissOn(p)) && hertzPitch(id)) return Math.log(v / lo) / Math.log(hi / lo);
    const s = glissOn(p) ? null : p.distribution, a = distribution(s, lo), b = distribution(s, hi);
    return (distribution(s, v) - a) / (b - a);
  }
  function yValue(id, y) {
    const [lo, hi] = axisRange(id);
    if (params[id].curve && (rollOn(id) || glissOn(params[id])) && hertzPitch(id)) return lo * (hi / lo) ** y;
    return between(glissOn(params[id]) ? null : params[id].distribution, lo, hi, y);
  }
  const pad = 10;
  function laneY(id, v, h) { return h - pad - yScale(id, v) * (h - 2 * pad); }
  function grid(c, w, h, ruler) {
    if (!ruler && tgOn()) { const b = TG.lines(); if (b) { for (const t of b) line(c, t / duration * w, 0, t / duration * w, h, '#c4cbbb'); return; } }
    let step = gridSeconds(); step *= Math.max(1, Math.ceil(duration / (step * Math.max(1, w / 7))));
    const labelEvery = Math.max(1, Math.ceil(62 / (w * step / duration))); c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50605c';
    for (let n = 0; n * step <= duration + 1e-10; n++) {
      const t = n * step, x = t / duration * w; line(c, x, ruler ? h - 7 : 0, x, h, '#d1d6cb');
      if (ruler && n % labelEvery === 0 && x < w - 32) c.fillText(fmt(t * factor(), 3), x + 2, h - 10);
    }
    if (ruler) { c.textAlign = 'right'; c.fillText(fmt(duration * factor()), w - 1, h - 10); c.textAlign = 'left'; }
  }
  function paint() {
    const r = surface(P + 'ruler'); if (r) { grid(r.ctx, r.w, r.h, true); line(r.ctx, cursor / duration * r.w, 0, cursor / duration * r.w, r.h, '#af4f2f'); }
    for (const [id, p] of Object.entries(params)) {
      const box = surface(id); if (!box) continue; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      if (timeline.sourceClock && ctx.source) { c.save(); c.globalAlpha = .55; waveform({ctx: c, w, h}, ctx.source); c.restore(); }
      grid(c, w, h, false);
      for (const q of [0, .5, 1]) line(c, 0, pad + q * (h - 2 * pad), w, pad + q * (h - 2 * pad), '#d6dbcf');
      const group = layouts[$(P + 'layout').value].find(g => g.includes(id));
      const roll = p.curve && rollOn(id);
      if (roll || glissOn(p)) paintRollGrid(c, w, h, id);
      for (const other of group) if (other !== id && laneActive(other)) paintTrace(c, w, h, other, false);
      if (roll) paintRollNotes(c, w, h, p); else paintTrace(c, w, h, id, true);
      if (laneActive(id)) host.laneOverlay?.(c, w, h, id, {value: t => at(p, t), y: v => laneY(id, v, h), color: p.color, duration, integer: !!p.def.integer});
      line(c, cursor / duration * w, 0, cursor / duration * w, h, '#b96341');
      if (roll || glissOn(p)) continue;
      c.fillStyle = '#50625b'; c.font = '10px ui-monospace,monospace'; c.fillText(fmt(axisRange(id)[1], 4) + ' ' + p.unit, 6, 10); c.fillText(fmt(yValue(id, .5), 4) + ' ' + p.unit, 6, h / 2 - 3); c.fillText(fmt(axisRange(id)[0], 4) + ' ' + p.unit, 6, h - 2);
    }
  }
  function position(e) { const rect = e.currentTarget.getBoundingClientRect(); return {x: clamp((e.clientX - rect.left) / rect.width, 0, 1), y: clamp(1 - (e.clientY - rect.top - pad) / (rect.height - 2 * pad), 0, 1)}; }
  function interactive(canvas, onStart, onMove) {
    canvas.onpointerdown = e => { if (e.button !== 0 || (!ctx.source && !ctx.generator) || fitPending()) return; drag = null; canvas.setPointerCapture(e.pointerId); onStart(e); };
    canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) onMove(e); };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { drag = null; };
  }
  function axisRange(id) {
    const [lo, hi] = bounds(id);
    const pref = params[id].axis;
    if (!pref) return [lo, hi];
    const a = Math.max(lo, pref[0]), b = Math.min(hi, pref[1]);
    return a < b ? [a, b] : [lo, hi];
  }
  function refreshAxes() {
    for (const id of Object.keys(params)) {
      const [lo, hi] = bounds(id), [a, b] = axisRange(id);
      $(id + 'lo').value = a; $(id + 'hi').value = b;
      $(id + 'allowed').textContent = 'CDP range ' + Number(lo.toPrecision(7)) + ' – ' + Number(hi.toPrecision(7)) + ' ' + params[id].unit;
      $(id + 'rangeError').textContent = '';
    }
  }
  // MODULE: Monophonic roll. A roll point starts a pitch that lasts until the next point.
  function editRoll(e, start, PITCH) {
    const p = params[PITCH], canvas = $(PITCH), {x, y} = position(e), t = snapTime(x * duration);
    if (start && p.def.rollTransitions) {
      const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w, py = e.clientY - canvas.getBoundingClientRect().top;
      // Option/Alt-click on a change of note: a step becomes a linear transition, a transition becomes a step again.
      if (e.altKey) {
        const k = changeAt(p, w, h, px, py);
        if (k) {
          const {a, b} = k, gap = rollGap();
          if (slideShape(a) === 'step') Object.assign(a, {slideShape: 'linear', slide: clamp(Math.min(.05, (b.t - a.t) / 3), 4 * gap, Math.max(4 * gap, b.t - a.t - gap)), slideBend: 0});
          else { a.slideShape = 'step'; delete a.slide; delete a.slideBend; }
          selected = {id: PITCH, node: a}; cursor = b.t; changed();
        }
        return;
      }
      const handle = nearest(transitionHandles(p, w, h), k => Math.hypot(k.x - px, k.y - py), 7);
      if (handle) { selected = {id: PITCH, node: handle.a}; drag = {kind: handle.kind, node: handle.a, next: handle.b}; sync(); return; }
    }
    if (drag?.kind === 'slideEnd') {   // the square start of a transition: its length
      const {node, next} = drag, gap = rollGap();
      node.slide = clamp(next.t - x * duration, 4 * gap, Math.max(4 * gap, next.t - node.t - gap));
      cursor = next.t - slideLength(node, next); changed(); return;
    }
    if (drag?.kind === 'slideBend') {   // the round middle: its curvature (straight = linear)
      const {node, next} = drag, s0 = pitchNumber(PITCH, node.v), s1 = pitchNumber(PITCH, next.v);
      const bend = clamp(4 * (pitchNumber(PITCH, yValue(PITCH, y)) - s0) / (s1 - s0) - 2, -1, 1);
      node.slideShape = 'linear'; node.slideBend = Math.abs(bend) < .06 ? 0 : bend; changed(); return;
    }
    if (start && p.def.rollTransitions) {
      // Roll v5: the head of a note (its start marker) drags the note in time and pitch; the end of a note that
      // changes by a step drags the boundary with the next note (the next note keeps its pitch).
      const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w, py = e.clientY - canvas.getBoundingClientRect().top;
      const notes = transitionNotes(p), near = (n, tx) => Math.abs(tx / duration * w - px) <= 6 && Math.abs(laneY(PITCH, n.v, h) - py) <= 8;
      const head = notes.find(n => p.points.includes(n) && near(n, n.t));
      if (head) { selected = {id: PITCH, node: head}; drag = {kind: 'head', node: head}; cursor = head.t; sync(); return; }
      const i = notes.findIndex((n, k) => notes[k + 1] && notes[k + 1].v !== n.v && slideShape(n) === 'step' && near(n, notes[k + 1].t));
      if (i >= 0) { selected = {id: PITCH, node: notes[i]}; drag = {kind: 'end', node: notes[i + 1]}; cursor = notes[i + 1].t; sync(); return; }
    }
    if (drag?.kind === 'head' || drag?.kind === 'end') {
      const node = drag.node, i = p.points.indexOf(node), gap = 2 * rollGap();
      if (i > 0) { const left = p.points[i - 1].t + gap, right = (p.points[i + 1]?.t ?? duration) - gap; if (t >= left && t <= right) node.t = t; }
      if (drag.kind === 'head') node.v = clamp(snapPitch(PITCH, yValue(PITCH, y)), ...bounds(PITCH));
      cursor = node.t; changed(); return;
    }
    if (start) {
      const hit = p.points.find(n => Math.abs(n.t / duration - x) * canvas.clientWidth <= 5 && Math.abs(yScale(PITCH, n.v) - y) * (canvas.clientHeight - 2 * pad) <= 7);
      if (hit) { selected = {id: PITCH, node: hit}; drag = {kind: 'edge', node: hit}; cursor = hit.t; sync(); return; }
      const v = clamp(snapPitch(PITCH, yValue(PITCH, y)), ...bounds(PITCH));
      drag = {kind: 'draw', start: t, v, base: p.points.slice()};
    }
    if (!drag) return;
    if (drag.kind === 'edge') {
      const i = p.points.indexOf(drag.node);
      if (i > 0) { const left = p.points[i - 1].t, right = p.points[i + 1]?.t ?? Infinity; if (t > left && t < right) drag.node.t = t; }
      cursor = drag.node.t;
    } else {
      const a = Math.min(t, drag.start), b = Math.max(t, drag.start), base = drag.base;
      const prior = b > a ? at({...p, points: base}, b) : null;
      p.points = base.filter(n => n.t < a || n.t > b);
      const node = setPoint(PITCH, a, drag.v);
      if (b > a && b < duration && prior !== drag.v) { p.points.push({t: b, v: prior}); p.points.sort((l, r) => l.t - r.t); }
      // A drawn note is always a flat note: it and the note restored after it change by a Step, and the note before it
      // (which now leads into a different note) goes back to a Step. Transitions are edited only with their own controls.
      if (p.def.rollTransitions) {
        const i = p.points.indexOf(node);
        for (const n of [p.points[i - 1], node, p.points.find(n => n.t === b)]) if (n) { n.slideShape = 'step'; delete n.slide; }
      }
      selected = {id: PITCH, node}; cursor = a;
    }
    changed();
  }
  function paintRollGrid(c, w, h, PITCH) {
    const [lo, hi] = axisRange(PITCH).map(value => pitchNumber(PITCH, value)), midi = ['hz', 'midi'].includes(params[PITCH].def.pitch);
    c.save();
    for (let n = Math.ceil(lo); n <= hi; n++) {
      const y = laneY(PITCH, pitchValue(PITCH, n), h), top = laneY(PITCH, pitchValue(PITCH, n + .5), h), bottom = laneY(PITCH, pitchValue(PITCH, n - .5), h);
      if ([1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12)) { c.fillStyle = 'rgba(38,55,68,.07)'; c.fillRect(0, top, w, bottom - top); }
      if (n % 12 === 0) { line(c, 0, y, w, y, '#acbdb7'); c.fillStyle = '#3c514b'; c.font = '10px ui-monospace,monospace'; c.fillText(midi ? 'C' + (n / 12 - 1) : (n > 0 ? '+' : '') + n + ' st', 4, y - 2); }
    }
    c.restore();
  }
  function paintRollNotes(c, w, h, p) {
    const points = p.points.length ? p.points : [{t: 0, v: p.value}];
    if (p.def.rollTransitions) { paintTransitionNotes(c, w, h, p, transitionNotes(p)); return; }
    c.fillStyle = p.color;
    for (let i = 0; i < points.length; i++) {
      const n = points[i]; if (n.t >= duration) break;
      const end = Math.min(duration, points[i + 1]?.t ?? duration), x = n.t / duration * w, y = laneY(p.id, n.v, h);
      const height = clamp(Math.abs(laneY(p.id, pitchValue(p.id, pitchNumber(p.id, n.v) + .8), h) - y), 3, 16);
      c.fillRect(x, y - height / 2, Math.max(1, (end - n.t) / duration * w - 1), height);
      c.fillStyle = selected?.node === n ? '#a34728' : '#193d55'; c.fillRect(x, y - height / 2 - 2, 3, height + 4); c.fillStyle = p.color;
    }
  }
  // Transition roll: a bar per note up to its transition and the transition as a line. A step has no handle. A
  // transition has a square handle at its start (its length) and a round one at its middle (its curvature).
  function transitionHandles(p, w, h) {
    const notes = transitionNotes(p), out = [];
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1]; if (b.v === a.v || slideShape(a) === 'step') continue;
      const t0 = b.t - slideLength(a, b);
      out.push({kind: 'slideEnd', a, b, x: t0 / duration * w, y: laneY(p.id, a.v, h)},
        {kind: 'slideBend', a, b, x: (t0 + b.t) / 2 / duration * w, y: laneY(p.id, slideValue(p.id, a, b, t0, .5), h)});
    }
    return out;
  }
  // The change of note under an Option-click: within 8 px of its span in time and of its two pitches.
  function changeAt(p, w, h, px, py) {
    const notes = transitionNotes(p); let best = null, d = Infinity;
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1]; if (b.v === a.v) continue;
      const x0 = (b.t - slideLength(a, b)) / duration * w, x1 = b.t / duration * w, ya = laneY(p.id, a.v, h), yb = laneY(p.id, b.v, h);
      if (px < x0 - 8 || px > x1 + 8 || py < Math.min(ya, yb) - 8 || py > Math.max(ya, yb) + 8) continue;
      const dist = Math.abs(px - (x0 + x1) / 2); if (dist < d) { d = dist; best = {a, b}; }
    }
    return best;
  }
  function paintTransitionNotes(c, w, h, p, notes) {
    c.save();
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i], next = notes[i + 1], y = laneY(p.id, n.v, h), x = n.t / duration * w;
      const end = next ? (next.v === n.v ? next.t : next.t - slideLength(n, next)) : duration;
      const height = clamp(Math.abs(laneY(p.id, pitchValue(p.id, pitchNumber(p.id, n.v) + .8), h) - y), 3, 16);
      c.fillStyle = p.color; c.fillRect(x, y - height / 2, Math.max(1, (end - n.t) / duration * w - 1), height);
      c.fillStyle = selected?.node === n ? '#a34728' : '#193d55'; c.fillRect(x, y - height / 2 - 2, 3, height + 4);
      if (next && next.v !== n.v && slideShape(n) === 'step') { c.fillStyle = '#193d55'; c.fillRect(end / duration * w - 4, y - height / 2 - 2, 3, height + 4); }   // end marker (v5)
      if (next && next.v !== n.v) {
        const t0 = next.t - slideLength(n, next), path = [{t: t0, v: n.v}, ...slideRows(p.id, n, next, t0)];
        c.strokeStyle = p.color; c.lineWidth = 2.4; c.beginPath();
        path.forEach((r, k) => { const px = r.t / duration * w, py = laneY(p.id, r.v, h); if (k) c.lineTo(px, py); else c.moveTo(px, py); });
        c.stroke();
      }
    }
    c.fillStyle = '#fffef7'; c.strokeStyle = '#ad4b2e'; c.lineWidth = 2;
    for (const k of transitionHandles(p, w, h)) {
      c.beginPath();
      if (k.kind === 'slideEnd') c.rect(k.x - 4, k.y - 4, 8, 8); else c.arc(k.x, k.y, 5, 0, Math.PI * 2);
      c.fill(); c.stroke();
    }
    c.restore();
  }
  // Roll style 'frame-step' (ITERLINE pages): each change is a two-point step a quarter frame either side of
  // the frame boundary. The default style spreads the change over equal cubic pieces inside one frame.
  const FRAME_STEP = def.rollStyle === 'frame-step';
  function frameStepRows(p, rate) {
    const rows = [{t: 0, v: p.points[0].v}], frames = new Map();
    for (const n of p.points) if (n.t < duration) frames.set(Math.ceil(n.t * rate - 4 * Number.EPSILON * Math.max(1, n.t * rate)), n.v);
    for (const [frm, v] of frames) {
      const prev = rows[rows.length - 1].v; if (v === prev) continue;
      if (frm === 0) { rows[0].v = v; continue; }
      if (frm / rate >= duration) break;
      rows.push({t: (frm - .75) / rate, v: prev}, {t: (frm - .25) / rate, v});
    }
    rows.push({t: duration, v: rows[rows.length - 1].v}); return rows;
  }
  function rollRows(p) {
    if (def.rollLookupRate) return frameStepRows(p, def.rollLookupRate(ctx));
    if (FRAME_STEP) return frameStepRows(p, ctx.source.rate);
    const rate = ctx.source?.rate ?? def.rollRate?.(ctx), ticks = 2 ** Math.ceil(Math.log2(rate * 32));
    const frames = new Map();
    for (const n of p.points) {
      if (n.t >= duration) break;
      const atFrame = n.t * rate, frm = Math.ceil(atFrame - 4 * Number.EPSILON * Math.max(1, atFrame));
      if (frm / rate < duration) frames.set(frm, n.v);
    }
    let previous = frames.get(0) ?? p.value;
    const rows = [{t: 0, v: previous}];
    for (const [frm, v] of frames) {
      if (!frm || v === previous) continue;
      // Equal-width cubic pieces make a smooth step with flat first and second
      // derivatives at both ends. Put the whole transition between sample frames.
      const tk = Math.floor((frm - .5) * ticks / rate), delta = (v - previous) / 6;
      const values = [previous, previous, previous + delta, v - delta, v, v];
      values.forEach((value, i) => rows.push({t: (tk + i - 2) / ticks, v: value}));
      previous = v;
    }
    if (rows.length > 1) rows.push({t: duration, v: previous});
    return rows;
  }
  // MODULE: Roll transitions (param.rollTransitions). Each note holds its pitch from its start; before the next note
  // a transition of slide seconds leads to the next pitch, reached at the next note's start. Shapes: 'step' (the shortest
  // possible change, two sample frames), 'linear', 'curved' (the S-shaped Bezier of the Curved mode, handles at half
  // the length). Rows lie at least two sample frames apart: CDP rounds breakpoint times to frames, and SPEED refuses two
  // timepoints on the same frame (timevents() in modify/strans.c).
  const rollGap = () => 2 / (ctx.source?.rate ?? def.rollRate?.(ctx) ?? 48000);
  const SLIDE_SHAPES = ['step', 'linear', 'curved'];
  const slideShape = n => SLIDE_SHAPES.includes(n.slideShape) ? n.slideShape : 'step';
  function slideLength(a, b) {
    const gap = rollGap(), room = b.t - a.t - gap;
    return slideShape(a) === 'step' ? gap : clamp(a.slide ?? .02, gap, Math.max(gap, room));
  }
  const sCurve = (id, a, b) => { const d = (pitchNumber(id, b.v) - pitchNumber(id, a.v)) / 2; return [[.5, -d], [.5, d]]; };
  // A linear transition may be bent (slideBend −1 to 1, the quadratic bend of the Curved mode, in semitones).
  const slideBent = a => slideShape(a) === 'curved' || (slideShape(a) === 'linear' && !!a.slideBend);
  function slideValue(id, a, b, t0, w) {
    const from = {t: t0, v: a.v, ...(slideShape(a) === 'curved' ? {handles: sCurve(id, a, b)} : {bend: a.slideBend ?? 0})};
    return slideBent(a) ? glissValue(id, from, {t: b.t, v: b.v}, w) : a.v + (b.v - a.v) * w;
  }
  function slideRows(id, a, b, t0) {   // the rows after (t0, a.v) up to (b.t, b.v)
    const to = {t: b.t, v: b.v}; if (!slideBent(a)) return [to];
    const span = b.t - t0, k = clamp(Math.ceil(span / .004), 4, 24), rows = [];
    for (let i = 1; i < k; i++) { const w = i / k; rows.push({t: t0 + span * w, v: slideValue(id, a, b, t0, w)}); }
    return [...rows, to];
  }
  function transitionNotes(p) {
    const notes = p.points.filter(n => n.t < duration);
    return notes.length ? notes : [{t: 0, v: p.value}];
  }
  function transitionRows(p) {
    const gap = rollGap(), notes = transitionNotes(p), rows = [{t: 0, v: notes[0].v}];
    const push = n => { if (n.t - rows.at(-1).t >= gap - 1e-12) rows.push(n); };
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1];
      if (b.v === a.v) continue;
      const t0 = b.t - slideLength(a, b);
      push({t: t0, v: a.v});
      for (const n of slideRows(p.id, a, b, Math.max(t0, rows.at(-1).t))) push(n);
    }
    if (duration - rows.at(-1).t >= gap) rows.push({t: duration, v: rows.at(-1).v});
    return rows;
  }
  // Roll → Linear or Curved: the notes become breakpoints (flat holds, then the transition). Curved transitions keep
  // their handles in the Curved mode and are sampled in the Linear mode.
  function pointsFromNotes(p, curved) {
    const notes = transitionNotes(p), out = [{t: notes[0].t, v: notes[0].v}];
    for (let i = 0; i + 1 < notes.length; i++) {
      const a = notes[i], b = notes[i + 1];
      if (b.v === a.v) continue;
      const t0 = Math.max(b.t - slideLength(a, b), out.at(-1).t), last = out.at(-1);
      const start = t0 > last.t + 1e-9 ? (out.push({t: t0, v: a.v}), out.at(-1)) : last;
      if (curved && slideShape(a) === 'curved') { start.handles = sCurve(p.id, a, b); out.push({t: b.t, v: b.v}); }
      else if (curved && slideBent(a)) { start.bend = a.slideBend; out.push({t: b.t, v: b.v}); }
      else out.push(...slideRows(p.id, a, b, t0).filter(n => n.t > out.at(-1).t + 1e-9));
    }
    return out;
  }
  // Linear or Curved → roll: a run of equal values is one note; a sloping segment out of a note is its transition.
  function notesFromPoints(points) {
    const notes = [], gap = rollGap();
    for (let i = 0; i < points.length; i++) {
      const n = points[i], last = notes.at(-1), prev = points[i - 1];
      if (last && n.v === last.v) continue;
      if (last) {
        const len = n.t - prev.t;
        if (prev.v === last.v && len > 1.5 * gap) { last.slideShape = prev.handles ? 'curved' : 'linear'; last.slide = len; if (prev.bend) last.slideBend = prev.bend; }
        else last.slideShape = 'step';
      }
      notes.push({t: n.t, v: n.v});
    }
    return notes.length ? notes : [{t: 0, v: points[0]?.v ?? 0}];
  }
  // MODULE: lane groups and overlays.
  const tracks = {}, editFocus = {};
  function regroup() {
    const root = $(P + 'mainlanes'), sections = [];
    for (const g of layouts[$(P + 'layout').value]) {
      const section = el('div', {class: 'graph'}), tabs = el('div', {class: 'tabs'});
      const label = groupNames[$(P + 'layout').value]?.[g.join()];
      if (label) section.append(el('h3', {text: label}));
      section.append(tabs);
      const visible = g.filter(laneActive); section.hidden = !visible.length; const remembered = editFocus[g.join()]; const act = visible.includes(remembered) ? remembered : visible[0];
      for (const id of g) {
        const btn = el('button', {text: params[id].title});
        btn.style.setProperty('--trace', params[id].color);
        btn.setAttribute('aria-pressed', String(id === act));
        btn.onclick = () => { editFocus[g.join()] = id; selected = null; regroup(); sync(); };
        btn.hidden = !laneActive(id); tabs.append(btn); section.append(tracks[id]); tracks[id].hidden = id !== act;
      }
      sections.push(section);
    }
    root.replaceChildren(...sections); redraw();
  }
  function paintTrace(c, w, h, id, isActive) {
    const p = params[id]; c.save(); c.globalAlpha = isActive ? 1 : .55; c.lineWidth = isActive ? 2.4 : 1.6;
    c.strokeStyle = p.color; c.beginPath();
    const trace = p.curve && p.points.length ?
      (stepKind(p) ? stepTrace(p) : glissOn(p) ? sampleGliss(p, glissPoints(p)) : activePoints(p)) :
      [{t: 0, v: p.value}, {t: duration, v: p.value}];
    trace.forEach((n, i) => { const x = n.t / duration * w, y = laneY(id, n.v, h); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
    c.stroke(); c.fillStyle = p.color;
    if (p.curve) for (const n of p.points) {
      if (n.t > duration) break;
      c.beginPath(); c.arc(pointX(n.t, w), laneY(id, n.v, h), isActive ? 4 : 2, 0, Math.PI * 2); c.fill();
      if (isActive && selected?.node === n) { c.strokeStyle = '#172d31'; c.stroke(); }
    }
    const segment = isActive ? currentSegment(p) : null;
    if (segment) {
      const [a, b] = segment;
      handlePositions(id, segment, w, h).forEach(([x, y], i) => {
        const endpoint = i ? b : a;
        line(c, pointX(endpoint.t, w), laneY(id, endpoint.v, h), x, y, '#8b6655');
        c.fillStyle = '#fffef7'; c.strokeStyle = '#ad4b2e'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); c.stroke();
      });
    }
    c.restore();
  }
  const pointX = (time, width) => clamp(time / duration * width, 3, width - 3);
  function handlePositions(id, [a, b], width, height) {
    return splineFor(id, a, b).slice(1, 3).map(([u, v]) => [pointX(lerp(a.t, b.t, u), width), laneY(id, pitchValue(id, v), height)]);
  }
  function currentSegment(p) {
    if (!glissOn(p) || selectedSegment?.id !== p.id) return null;
    const index = p.points.indexOf(selectedSegment.node), node = p.points[index], next = p.points[index + 1];
    return node && node.t < duration && next ? [node, next] : null;
  }
  function nearest(items, distance, radius) {
    let match = null;
    for (const item of items) {
      const d = distance(item);
      if (d < radius) { radius = d; match = item; }
    }
    return match;
  }
  // MODULE: curve files (cdp.breakpoint-curve v1).
  const bendsOf = points => points.map(n => n.bend ?? 0);
  const handlesOf = points => points.some(n => n.handles) ? {handles: points.map(n => n.handles?.map(handle => handle.slice()) ?? null)} : {};
  function validBends(bends, points) {
    return bends === undefined || (Array.isArray(bends) && bends.length === points.length &&
      bends.every(v => Number.isFinite(v) && v >= -1 && v <= 1));
  }
  function validHandles(handles, points) {
    return handles === undefined || (Array.isArray(handles) && handles.length === points.length && handles.every(pair =>
      pair === null || (Array.isArray(pair) && pair.length === 2 && pair.every(point =>
        Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) &&
        pair[0][0] >= 0 && pair[0][0] <= pair[1][0] && pair[1][0] <= 1)));
  }
  function curveDocument(id) {
    const p = params[id], glide = glissOn(p), points = glide ? glissPoints(p) : activePoints({...p, curve: true});
    if (!p.points.length) points.unshift({t: 0, v: p.value});
    let [lo, hi] = axisRange(id); for (const n of points) { lo = Math.min(lo, n.v); hi = Math.max(hi, n.v); }
    const interpolation = glide ? {interpolation: 'glissando', pitch: p.def.pitch, bends: bendsOf(points), ...handlesOf(points)} : rollOn(id) ? {interpolation: 'hold'} : {};
    return {format: 'cdp.breakpoint-curve', version: 1, parameter: id, ...interpolation, distribution: glide ? null : p.distribution ?? null, durationSeconds: duration, range: [lo, hi], points: points.map(n => [n.t, n.v])};
  }
  function validCurve(s) {
    const finite = Number.isFinite;
    if (!validDistribution(s?.distribution) || s?.format !== 'cdp.breakpoint-curve' || s.version !== 1 || !finite(s.durationSeconds) || s.durationSeconds <= 0 ||
      !Array.isArray(s.range) || s.range.length !== 2 || !s.range.every(finite) || s.range[1] <= s.range[0] ||
      !Array.isArray(s.points) || s.points.length < 2 || !validBends(s.bends, s.points) || !validHandles(s.handles, s.points)) return false;
    let prev = -1; for (const pair of s.points) {
      if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(finite) || pair[0] <= prev || pair[1] < s.range[0] || pair[1] > s.range[1]) return false;
      prev = pair[0];
    }
    return s.points[0][0] === 0 && prev === s.durationSeconds;
  }
  function pitchCrossings(spline, targets) {
    const d0 = spline[1][1] - spline[0][1], d1 = spline[2][1] - spline[1][1], d2 = spline[3][1] - spline[2][1];
    const a = d0 - 2 * d1 + d2, b = 2 * (d1 - d0), discriminant = b * b - 4 * a * d0;
    const roots = Math.abs(a) < 1e-12 ? [-d0 / b] :
      discriminant > 0 ? [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)] : [];
    const stops = [0, ...roots.filter(t => t > 0 && t < 1).sort((a, b) => a - b), 1], crossings = [];
    for (let i = 1; i < stops.length; i++) {
      const from = stops[i - 1], to = stops[i], first = splineCoord(spline, 1, from), last = splineCoord(spline, 1, to);
      for (const target of targets) {
        if (!(target > Math.min(first, last) && target < Math.max(first, last))) continue;
        let lo = from, hi = to;
        for (let j = 0; j < 38; j++) {
          const mid = (lo + hi) / 2;
          if ((splineCoord(spline, 1, mid) < target) === (first < last)) lo = mid; else hi = mid;
        }
        crossings.push((lo + hi) / 2);
      }
    }
    return crossings.sort((a, b) => a - b);
  }
  function clipSpline(id, a, b, lo, hi) {
    const s = splineFor(id, a, b), bottom = pitchNumber(id, lo), top = pitchNumber(id, hi);
    const cuts = pitchCrossings(s, [bottom, top]), edges = [0, ...cuts, 1];
    if (!cuts.length && splineCoord(s, 1, .5) >= bottom && splineCoord(s, 1, .5) <= top) return [a];
    return edges.slice(0, -1).map((from, i) => {
      const to = edges[i + 1], first = splitSpline(s, to)[0];
      const piece = from ? splitSpline(first, from / to)[1] : first;
      const t = lerp(a.t, b.t, piece[0][0]), start = from ? pitchValue(id, piece[0][1]) : a.v;
      const midpoint = splineCoord(piece, 1, .5), v = clamp(start, lo, hi);
      return midpoint >= bottom && midpoint <= top ? {t, v, handles: splineHandles(piece)} : {t, v};
    });
  }
  function remapGlissCurve(s, id, xMode, yMode) {
    const [lo, hi] = axisRange(id), [from, to] = s.range.map(v => pitchNumber(id, v));
    const bottom = pitchNumber(id, lo), top = pitchNumber(id, hi);
    const points = s.points.map(([t, v], i) => ({
      t: xMode === 'scale' ? t / s.durationSeconds * duration : t,
      v: yMode === 'scale' ? clamp(pitchValue(id, bottom + (pitchNumber(id, v) - from) / (to - from) * (top - bottom)), lo, hi) : v,
      bend: s.bends?.[i] ?? 0,
      handles: s.handles?.[i]?.map(([x, offset]) => [x, yMode === 'scale' ? offset * (top - bottom) / (to - from) : offset])
    }));
    const within = glissPoints({id, points, curve: true, glissando: true});
    if (yMode === 'scale') return within;
    const clipped = [];
    for (let i = 1; i < within.length; i++) {
      const a = within[i - 1], b = within[i], bend = a.bend ?? 0;
      if (a.handles) {
        for (const point of clipSpline(id, a, b, lo, hi)) if (!clipped.length || point.t > clipped.at(-1).t) clipped.push(point);
        continue;
      }
      const cuts = (a.v < b.v ? [lo, hi] : [hi, lo]).filter(v => v > Math.min(a.v, b.v) && v < Math.max(a.v, b.v));
      const start = pitchNumber(id, a.v), span = pitchNumber(id, b.v) - start;
      // Invert w + bend*w*(1-w) to insert exact intersections with the clipping limits.
      const edges = [0, ...cuts.map(v => {
        const u = (pitchNumber(id, v) - start) / span;
        return 2 * u / (1 + bend + Math.sqrt((1 + bend) ** 2 - 4 * bend * u));
      }), 1];
      const values = [clamp(a.v, lo, hi), ...cuts, clamp(b.v, lo, hi)];
      for (let j = 0; j < edges.length - 1; j++) {
        const w = edges[j], t = a.t + (b.t - a.t) * w;
        const c = values[j] === values[j + 1] ? 0 : partialBend(bend, w, edges[j + 1]);
        if (!clipped.length || t > clipped.at(-1).t) clipped.push({t, v: values[j], bend: c});
      }
    }
    return [...clipped, {t: duration, v: clamp(within.at(-1).v, lo, hi)}];
  }
  function remapCurve(s, id, xMode, yMode) {
    const [lo, hi] = axisRange(id), [from, to] = s.range;
    const points = s.points.map(([t, v]) => ({t: xMode === 'scale' ? t / s.durationSeconds * duration : t, v: yMode === 'scale' ? lo + (v - from) / (to - from) * (hi - lo) : v}));
    const dist = yMode === 'scale' ? affineScale(s.distribution, from, to, lo, hi) : s.distribution;
    const hold = isPitch(id) && s.interpolation === 'hold';
    const end = at({id: hold ? id : null, curve: true, points, distribution: dist}, duration);
    const within = points.filter(n => n.t < duration); within.push({t: duration, v: end});
    const out = [];
    for (let i = 0; i < within.length; i++) {
      const n = within[i], a = within[i - 1];
      if (!hold && a && yMode === 'clip' && a.v !== n.v) {
        const cuts = (a.v < n.v ? [lo, hi] : [hi, lo]).filter(v => v > Math.min(a.v, n.v) && v < Math.max(a.v, n.v));
        for (const v of cuts) out.push({t: a.t + (distribution(dist, v) - distribution(dist, a.v)) / (distribution(dist, n.v) - distribution(dist, a.v)) * (n.t - a.t), v});
      }
      out.push({t: n.t, v: clamp(n.v, lo, hi)});
    }
    return out;
  }
  let importCurve = null;
  function curveControls(id, row) {
    const save = el('button', {text: 'Save curve'}), load = el('label', {class: 'button', text: 'Load curve'}), file = el('input', {type: 'file', accept: '.json'});
    load.append(file); row.append(save, load);
    save.onclick = () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(curveDocument(id), null, 2)], {type: 'application/json'}));
      const a = el('a', {href: url, download: ($('presetName').value.trim() || title) + '-' + id + '.curve.json'}); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    file.onchange = async () => {
      const f = file.files[0]; file.value = ''; if (!f) return;
      try {
        const s = JSON.parse(await f.text()); if (!validCurve(s)) throw Error('Choose a CDP breakpoint curve file.');
        if (s.interpolation === 'glissando' && (!params[id].def.glissando || s.pitch !== params[id].def.pitch || (hertzPitch(id) && s.range[0] <= 0))) throw Error('Choose a Curved pitch curve in this lane’s pitch units.');
        if (fitPending()) throw Error('Resolve the source duration before importing a curve.');
        importCurve = {s, id}; $(P + 'curveInfo').textContent = f.name + ' → ' + params[id].title + ' · ' + fmt(s.durationSeconds) + ' s → ' + fmt(duration) + ' s · Y ' + s.range.map(v => fmt(v)).join('…') + ' → ' + axisRange(id).map(v => fmt(v)).join('…');
        $(P + 'curveDialog').showModal();
      } catch (e) { $('presetmsg').textContent = e.message; }
    };
  }
  $(P + 'curveImport').onclick = () => {
    const {id, s} = importCurve, p = params[id], xMode = $(P + 'curveX').value, yMode = $(P + 'curveY').value;
    if (isPitch(id)) rolls[id] = s.interpolation === 'hold';
    if (p.def.glissando) p.glissando = s.interpolation === 'glissando';
    p.points = (p.glissando ? remapGlissCurve : remapCurve)(s, id, xMode, yMode); p.curve = true;
    const [lo, hi] = axisRange(id); p.distribution = $(P + 'curveY').value === 'scale' ? affineScale(s.distribution, ...s.range, lo, hi) : (s.distribution ?? null);
    selected = null; selectedSegment = null; $(P + 'curveDialog').close(); changed();
  };
  $(P + 'layout').onchange = () => { selected = null; regroup(); sync(); };
  // MODULE: Y view and scale. Graph-space scale and physical values have distinct contracts.
  function setupAxis(id, track) {
    const row = el('div', {class: 'axes', html:
      '<label title="Straight segments follow the selected scale. On an ascending ramp, exponential rises slowly first and logarithmic rises quickly first.">Scale <select id="' + id + 'dist"><option value="linear">Linear</option><option value="exp">Exponential</option><option value="log">Logarithmic</option></select></label> <span id="' + id + 'allowed"></span> <label>Y min <input id="' + id + 'lo" type="text" inputmode="decimal" size="8"></label> <label>Y max <input id="' + id + 'hi" type="text" inputmode="decimal" size="8"></label> <button id="' + id + 'apply" title="Change the displayed range and preserve every value">Set (no rescaling)</button> <button id="' + id + 'scale" title="Map the lowest and highest breakpoints to the new Y limits">Rescale</button> <button id="' + id + 'full">Full range</button> <span id="' + id + 'outside"></span><span role="status" class="subtle" id="' + id + 'rangeError"></span>'});
    const snapId = id === PITCH ? 'pitchSnap' : id + 'PitchSnap';
    if (params[id].def.glissando) {
      const choice = el('select', {id: snapId, onchange: sync});
      choice.add(new Option('Off', 0)); choice.add(new Option('Semitone', 1)); choice.add(new Option('Quarter tone', .5)); choice.value = String(params[id].def.snapInit ?? 1);
      row.append(el('label', {}, 'Pitch snap ', choice));
    } else if (isPitch(id)) {
      const toggle = el('input', {id: snapId, type: 'checkbox'}); toggle.checked = true;
      row.append(el('label', {}, toggle, ' Snap pitch to semitones'));
    }
    track.insertBefore(row, $(id));
    $(id + 'dist').onchange = e => {
      const kind = e.target.value, [lo, hi] = axisRange(id);
      const k = params[id].def.scaleK ? clamp(params[id].def.scaleK(lo, hi), 1e-6, 1e8) : 99;
      params[id].distribution = kind === 'linear' ? null : {kind, lo, hi, k}; changed();
    };
    function applyRange(rescale) {
      const read = suffix => { const raw = String($(id + suffix).value).trim().replace(',', '.'); return raw === '' ? NaN : Number(raw); };
      const enteredLo = read('lo'), enteredHi = read('hi'), msg = $(id + 'rangeError');
      const [allowedLo, allowedHi] = bounds(id);
      if (!Number.isFinite(enteredLo) || !Number.isFinite(enteredHi)) { msg.textContent = 'Enter a number in each Y field.'; return; }
      if (enteredLo >= enteredHi) { msg.textContent = 'Y max must exceed Y min.'; return; }
      const lo = Math.max(enteredLo, allowedLo), hi = Math.min(enteredHi, allowedHi);
      if (lo >= hi) { msg.textContent = 'For ' + params[id].title + ', choose a range overlapping ' + Number(allowedLo.toPrecision(7)) + ' to ' + Number(allowedHi.toPrecision(7)) + ' ' + params[id].unit + '.'; return; }
      const p = params[id];
      if (rescale) {
        const [oldLo, oldHi] = axisRange(id);
        const project = (v, from, to) => clamp(lo + (hi - lo) * clamp((v - from) / (to - from), 0, 1), lo, hi);
        let bottom = Infinity, top = -Infinity;
        for (const n of p.points) { bottom = Math.min(bottom, n.v); top = Math.max(top, n.v); }
        // A flat curve has no vertical span. Carry its relative height into the new range.
        if (bottom === top) { bottom = oldLo; top = oldHi; }
        for (const n of p.points) n.v = project(n.v, bottom, top);
        p.value = project(p.value, oldLo, oldHi);
        if (p.distribution) p.distribution = affineScale(p.distribution, Number.isFinite(bottom) ? bottom : oldLo, Number.isFinite(top) ? top : oldHi, lo, hi);
      }
      p.axis = [lo, hi]; $(id + 'lo').value = lo; $(id + 'hi').value = hi;
      let message = rescale ? 'Values rescaled.' : 'Axis set. Values preserved.';
      if (lo !== enteredLo || hi !== enteredHi) message += ' Range fitted to CDP limits.';
      msg.textContent = message;
      if (rescale) changed(); else sync();
    }
    $(id + 'apply').onclick = () => applyRange(false);
    $(id + 'scale').onclick = () => applyRange(true);
    for (const suffix of ['lo', 'hi']) $(id + suffix).oninput = () => { $(id + 'rangeError').textContent = ''; };
    $(id + 'full').onclick = () => { params[id].axis = bounds(id); refreshAxes(); sync(); };
  }
  for (const [id, p] of Object.entries(params)) {
    p.curve = false; p.points = [];
    const track = el('div', {class: 'track', html:
      '<div class="lanehead"><div><select id="' + id + 'mode" aria-label="' + p.title + ' mode"><option value="fixed">Fixed</option><option value="curve">Curve</option></select> <input type="number" step="any" id="' + id + 'val" aria-label="' + p.title + ' value"> <small id="' + id + 'unit">' + p.unit + '</small> <button id="' + id + 'clear" title="Remove all points in this lane and keep the value at the cursor">Clear all points</button> <button id="' + id + 'del" hidden>Delete point</button></div></div><canvas class="canvas lane" id="' + id + '" aria-label="' + p.title + ' automation"></canvas>'});
    $(P + 'mainlanes').append(track); tracks[id] = track; setupAxis(id, track); curveControls(id, track.querySelector('.lanehead>div'));
    if (isPitch(id)) {
      const menu = $(id + 'mode'), label = el('label', {for: menu.id, text: 'Pitch editor '}); menu.parentNode.insertBefore(label, menu);
      menu.add(new Option('Monophonic roll', 'roll'));
      if (p.def.rollOnly) { menu.querySelector('option[value="curve"]').remove(); rolls[id] = true; }   // a held-step table (FRACTAL shape): Fixed or roll only
      track.insertBefore(el('p', {id: hintId(id), class: 'subtle', hidden: true, text: 'Drag horizontally to draw a held pitch. Click to set the pitch until the next change. Drag a note’s left handle to move its start.' +
        (p.def.rollTransitions ? ' Drag a note’s head (left marker) to move it in time and pitch, its end marker to move where it ends. Option-click a change of note to make it a slide (again: back to a step). Drag the slide’s square end for its length, its round middle for its curve.' : '')}), $(id));
      if (p.def.glissando) {
        // Curve shapes are named Step (roll), Linear and Curved; the stored value stays 'glissando' for old presets.
        menu.querySelector('option[value="curve"]')?.replaceChildren('Linear');
        menu.add(new Option('Curved', 'glissando'), menu.querySelector('option[value="roll"]'));
        const note = el('output', {id: id + 'noteReadout', class: 'pitch-note', for: id + 'val'});
        $(id + 'unit').after(note);
        $(id + 'val').oninput = e => { note.textContent = pitchReadout(id, e.target.valueAsNumber); };
        $(id).setAttribute('class', 'canvas lane pitch-workspace');
        const straighten = el('button', {id: id + 'straighten', text: 'Straighten segment', disabled: true});
        straighten.onclick = () => {
          const segment = currentSegment(p);
          if (segment) { delete segment[0].bend; delete segment[0].handles; changed(); }
        };
        track.insertBefore(el('div', {id: id + 'glissControls', class: 'controls', hidden: true},
          straighten, el('output', {id: id + 'segmentRange'}),
          el('span', {class: 'subtle', text: 'Alt/Option-click a segment and drag either handle. Shift-drag gives a handle priority over an overlapping pitch point.'})), $(id));
      }
    }
    $(id + 'mode').onchange = e => {
      const wasRoll = p.curve && rollOn(id), toRoll = e.target.value === 'roll';
      if (p.def.rollTransitions && p.points.length) {
        if (wasRoll && ['curve', 'glissando'].includes(e.target.value)) p.points = pointsFromNotes(p, e.target.value === 'glissando');
        else if (!wasRoll && p.curve && toRoll) p.points = notesFromPoints(p.points.filter(n => n.t < duration));
      }
      if (isPitch(id)) rolls[id] = e.target.value === 'roll';
      if (p.def.glissando) p.glissando = e.target.value === 'glissando';
      p.curve = e.target.value !== 'fixed';
      if (p.curve && !p.points.length) p.points = [{t: 0, v: p.value}];
      selected = null; selectedSegment = null; changed();
    };
    $(id + 'val').onchange = e => {
      const v = e.target.valueAsNumber; if (Number.isFinite(v)) setPoint(id, cursor, v);
      e.target.value = fmt(at(p, cursor), 9); changed();
    };
    $(id + 'clear').onclick = () => { p.value = at(p, cursor); p.points = []; if (selected?.id === id) selected = null; if (selectedSegment?.id === id) selectedSegment = null; changed(); };
    $(id + 'del').onclick = () => { if (selected?.id === id && selected.node.t > 0) p.points = p.points.filter(n => n !== selected.node); selected = null; changed(); };
    const edit = (e, start) => {
      if (p.curve && rollOn(id)) { editRoll(e, start, id); return; }
      const {x, y} = position(e), t = snapTime(x * duration, id), raw = yValue(id, y), canvas = $(id);
      let v = isPitch(id) && pitchStep(id) ? snapPitch(id, raw) : p.def.integer ? Math.round(raw) : raw;
      if (p.def.glissando) v = clamp(v, ...bounds(id));
      if (start && p.curve) {
        const w = canvas.clientWidth, h = canvas.clientHeight, px = x * w;
        const py = e.clientY - canvas.getBoundingClientRect().top;
        const distance = (x, y) => Math.hypot(x - px, y - py);
        const hit = glissOn(p) ? nearest(p.points.filter(n => n.t <= duration), n => distance(pointX(n.t, w), laneY(id, n.v, h)), 10) :
          p.points.find(n => n.t <= duration && Math.hypot((n.t / duration - x) * w, (yScale(id, n.v) - y) * (h - 2 * pad)) < 10);
        if (glissOn(p)) {
          if (e.altKey) {
            const time = x * duration;
            const index = p.points.findIndex(n => n.t > time);
            selected = null; selectedSegment = index > 0 ? {id, node: p.points[index - 1]} : null;
            cursor = time; sync(); return;
          }
          const segment = currentSegment(p);
          // The nearest pitch point owns the drag. A spline handle overrides it only with Shift.
          if (segment && (!hit || e.shiftKey)) {
            const positions = handlePositions(id, segment, w, h);
            const handle = nearest([0, 1], i => distance(...positions[i]), 9);
            if (handle !== null) { drag = {segment, handle}; return; }
          }
          selectedSegment = null;
        }
        if (hit) {
          cursor = hit.t; selected = {id, node: hit};
          drag = glissOn(p) ? {point: hit, origin: x * duration, time: hit.t} : hit;
          sync(); return;
        }
      }
      if (!start && drag?.segment) {
        const [a, b] = drag.segment, i = drag.handle;
        const spline = splineFor(id, a, b), handles = splineHandles(spline);
        const u = clamp((x * duration - a.t) / (b.t - a.t), i ? handles[0][0] : 0, i ? 1 : handles[1][0]);
        handles[i] = [u, pitchNumber(id, raw) - lerp(spline[0][1], spline[3][1], u)];
        a.handles = handles; delete a.bend; cursor = lerp(a.t, b.t, u); changed(); return;
      }
      if (!start && drag && p.curve) {
        const point = drag.point ?? drag, i = p.points.indexOf(point), eps = 1e-8;
        if (i > 0) {
          const lo = p.points[i - 1].t, hi = p.points[i + 1]?.t ?? Infinity;
          if (glissOn(p)) {
            // Leave the time in place when a snapped move would land on a neighbour.
            let time = t;
            if (drag.point) {
              const delta = x * duration - drag.origin;
              time = delta ? snapTime(drag.time + delta, id) : drag.time;
            }
            if (time > lo && time < hi) point.t = time;
          } else point.t = clamp(t, lo + eps, Math.min(duration, hi - eps));
        }
        point.v = v; cursor = point.t;
      } else { cursor = t; drag = setPoint(id, t, v); }
      changed();
    };
    interactive($(id), e => edit(e, true), e => edit(e, false));
  }
  const scrub = e => { cursor = snapTime(position(e).x * duration); selected = null; sync(); };
  interactive($(P + 'ruler'), scrub, scrub);
  // MODULE: Output timeline duration, units and tempo.
  let proposedTime = null;
  function commitDuration(secs, tempo, rescale) {
    if (rescale) { const ratio = secs / duration; for (const p of Object.values(params)) for (const n of p.points) n.t *= ratio; cursor *= ratio; host.timeStretch?.(ratio); }   // timeStretch: timed module data (Spectrum editor timepoints)
    duration = secs; bpm = tempo; cursor = Math.min(cursor, secs); selected = null;
    $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm; changed();
  }
  function timing() {
    const val = $(P + 'dur').valueAsNumber, tempo = $(P + 'bpm').valueAsNumber, secs = val / (unit === 'b' ? tempo / 60 : 1);
    if (!Number.isFinite(secs) || !(durMin ? secs >= durMin : secs > 0) || secs > durMax || !Number.isFinite(tempo) || tempo <= 0) {
      $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm;
      $('validation').textContent = durMin ? 'Enter a positive tempo and duration from ' + fmt(durMin, 7) + ' to ' + fmt(durMax, 7) + ' seconds.' : 'Enter a positive tempo and duration up to 32,767 seconds.'; return;
    }
    if (Math.abs(secs - duration) > 1e-10 && (Object.values(params).some(p => p.points.length) || host.timeBound?.())) {
      proposedTime = {seconds: secs, tempo}; $(P + 'timeSummary').textContent = fmt(duration, 6) + ' s → ' + fmt(secs, 6) + ' s' + (host.timeBound?.() ? '. Rescale also moves the timepoints of the datafile editor (spectrum).' : '');
      $(P + 'timeDialog').showModal(); return;
    }
    commitDuration(secs, tempo, false);
  }
  function finishTime(action) {
    if (proposedTime && action !== 'cancel') commitDuration(proposedTime.seconds, proposedTime.tempo, action === 'stretch');
    else { $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'bpm').value = bpm; }
    proposedTime = null; $(P + 'timeDialog').close();
  }
  $(P + 'stretchTime').onclick = () => finishTime('stretch'); $(P + 'keepTime').onclick = () => finishTime('keep'); $(P + 'cancelTime').onclick = () => finishTime('cancel');
  $(P + 'timeDialog').oncancel = e => { e.preventDefault(); finishTime('cancel'); };
  $(P + 'dur').onchange = timing; $(P + 'bpm').onchange = timing;
  $(P + 'unit').onchange = e => { unit = e.target.value; $(P + 'dur').value = fmt(duration * factor(), 9); setGrid(); changed(); };
  $(P + 'sampling').onchange = changed; $(P + 'grid').onchange = () => { $(P + 'sampling').value === 'grid' ? changed() : redraw(); };
  function stepKind(p) {
    if (rollOn(p.id)) return 'hold';
    if (p.def?.nearestModes?.includes(ctx.mode)) return 'nearest';
    return '';
  }
  function transition(p, a, b) { return stepKind(p) === 'nearest' ? (a.t + b.t) / 2 : b.t; }
  function steppedValue(p, t) {
    let lo = 0, hi = p.points.length - 1;
    while (lo < hi) { const mid = Math.floor((lo + hi) / 2), edge = transition(p, p.points[mid], p.points[mid + 1]); if (t < edge || (t === edge && (FRAME_STEP ? !(isPitch(p.id) ? rolls[p.id] : rolls[PITCH]) : !isPitch(p.id)))) hi = mid; else lo = mid + 1; }
    return p.points[lo].v;
  }
  function stepTrace(p) {
    const trace = [{t: 0, v: p.points[0].v}];
    for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1], b = p.points[i], t = transition(p, a, b); if (t > duration) break; trace.push({t, v: a.v}, {t, v: b.v}); }
    trace.push({t: duration, v: trace[trace.length - 1].v}); return trace;
  }
  function fresh(d) {
    duration = timeline.sourceClock ? d : evalLimit(timeline.init ?? 8);
    for (const p of Object.values(params)) {
      p.value = evalLimit(p.initial);
      if (p.def.view) p.axis = typeof p.def.view === 'function' ? p.def.view(d, ctx.rate) : p.def.view.slice();
      if (p.def.startAsCurve) { p.curve = true; p.points = [{t: 0, v: p.value}, {t: duration, v: p.value}]; }
      if (p.def.initialPoints) { p.curve = true; p.points = p.def.initialPoints(duration).map(([t, v]) => ({t, v})); }
      if (p.def.rollOnly) rolls[p.id] = true;
    }
    $(P + 'dur').value = fmt(duration * factor(), 9); refreshAxes(); sync();
  }
  $(P + 'clearCurves').onclick = () => {
    for (const p of Object.values(params)) { p.value = at(p, cursor); if (p.def.clearRounds) p.value = Math.round(p.value); p.curve = false; p.points = []; }
    selected = null; selectedSegment = null; drag = null; changed();
  };
  function snapshot() {
    const more = PITCHES.slice(1), extra = more.length ? {rolls: Object.fromEntries(more.map(id => [id, !!rolls[id]])), pitchSnaps: Object.fromEntries(more.map(id => [id, !!pitchStep(id)]))} : {};
    return {duration, bpm, unit, pitchRoll: !!rolls[PITCH], pitchSnap: PITCH ? !!pitchStep(PITCH) : true, ...extra, grid: tgOn() ? TG.value : Number($(P + 'grid').value), snap: $(P + 'snap').checked, sampling: $(P + 'sampling').value, layout: $(P + 'layout').value,
      parameters: Object.fromEntries(ids.map(id => {
        const p = params[id], data = {value: p.value, curve: p.curve, points: p.points.map(n => [n.t, n.v]), axis: p.axis || null, distribution: p.distribution || null};
        if (p.def.glissando) {
          if (p.glissando) data.glissando = true;
          if (p.points.some(n => n.bend)) data.bends = bendsOf(p.points);
          Object.assign(data, handlesOf(p.points));
          if (pitchStep(id) === .5) data.pitchStep = .5;
        }
        if (p.def.rollTransitions && p.points.some(n => slideShape(n) !== 'step')) data.slides = p.points.map(n => slideShape(n) === 'step' ? null : [slideShape(n), n.slide ?? .02, ...(n.slideBend ? [n.slideBend] : [])]);
        return [id, data];
      }))};
  }
  function valid(doc) {
    if (!doc || !Number.isFinite(doc.duration) || doc.duration <= 0 || (!timeline.sourceClock && doc.duration > 32767) || !Number.isFinite(doc.bpm) || doc.bpm <= 0 ||
      !['s', 'b'].includes(doc.unit) || !(doc.unit === 's' ? [.01, .05, .1, .25, .5, 1, 5] : [.125, 1 / 6, .25, 1 / 3, .5, 1, 4]).includes(doc.grid) && !(TG && doc.grid === TG.value) ||
      typeof doc.snap !== 'boolean' || !['grid', 'adaptive'].includes(doc.sampling) || !Object.hasOwn(layouts, doc.layout)) return false;
    return ids.every(id => {
      const p = doc.parameters?.[id];
      return p && Number.isFinite(p.value) && typeof p.curve === 'boolean' && validDistribution(p.distribution) &&
        (p.axis === null || (Array.isArray(p.axis) && p.axis.length === 2 && p.axis.every(Number.isFinite) && p.axis[1] > p.axis[0])) &&
        Array.isArray(p.points) && p.points.every((pt, i) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite) && (i === 0 ? pt[0] === 0 : pt[0] > p.points[i - 1][0])) &&
        (!params[id].def.glissando || (validBends(p.bends, p.points) && validHandles(p.handles, p.points))) &&
        (p.slides === undefined || (params[id].def.rollTransitions && Array.isArray(p.slides) && p.slides.length === p.points.length &&
          p.slides.every(x => x === null || (Array.isArray(x) && SLIDE_SHAPES.includes(x[0]) && Number.isFinite(x[1]) && x[1] >= 0 && (x[2] === undefined || (Number.isFinite(x[2]) && Math.abs(x[2]) <= 1))))));
    });
  }
  function restore(doc) {
    for (const id of PITCHES) {
      const first = id === PITCH, snap = (first ? doc.pitchSnap : doc.pitchSnaps?.[id]) ?? true;
      rolls[id] = (first ? doc.pitchRoll : doc.rolls?.[id]) === true || !!params[id].def.rollOnly;
      if (params[id].def.glissando) snapBox(id).value = String(doc.parameters[id].pitchStep === .5 ? .5 : Number(!!snap));
      else snapBox(id).checked = snap;
    }
    for (const id of ids) {
      const p = doc.parameters[id], target = params[id], glide = target.def.glissando;
      Object.assign(target, p, {glissando: !!(glide && p.glissando && !rollOn(id)),
        points: p.points.map(([t, v], i) => ({t, v, ...(glide && p.bends ? {bend: p.bends[i]} : {}),
          ...(glide && p.handles?.[i] ? {handles: p.handles[i].map(pair => pair.slice())} : {}),
          ...(target.def.rollTransitions && p.slides?.[i] ? {slideShape: p.slides[i][0], slide: p.slides[i][1], ...(p.slides[i][2] ? {slideBend: p.slides[i][2]} : {})} : {})}))});
      delete target.slides;
    }
    duration = doc.duration; bpm = doc.bpm; unit = doc.unit; cursor = 0; selected = null; selectedSegment = null; drag = null;
    $(P + 'dur').value = fmt(duration * factor(), 9); $(P + 'unit').value = unit; $(P + 'bpm').value = bpm; setGrid(); $(P + 'grid').value = String(doc.grid);
    $(P + 'sampling').value = doc.sampling; $(P + 'snap').checked = doc.snap; $(P + 'layout').value = doc.layout; regroup(); refreshAxes(); sync();
  }
  function problem() {
    const values = id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p).map(n => n.v) : [p.value]; };
    const extra = def.curveCheck?.({values, highest: id => values(id).reduce((a, b) => Math.max(a, b)), lowest: id => values(id).reduce((a, b) => Math.min(a, b)), duration, ctx});
    if (extra) return extra;
    for (const [id, p] of Object.entries(params)) {
      if (!laneActive(id)) continue;
      const [lo, hi] = bounds(id), nodes = p.curve && p.points.length ? activePoints(p) : [{v: p.value}];
      if (nodes.some(n => n.v < lo || n.v > hi)) return p.title + ' must be between ' + fmt(lo, 7) + ' and ' + fmt(hi, 7) + ' ' + p.unit + '.';
      const own = p.def.laneCheck?.(nodes.map(n => n.v), ctx); if (own) return own;   // per-lane rule, e.g. at least one sample frame
    }
    return '';
  }
  function argument(id, tables) {
    const p = params[id];
    if (p.def.omitWhen?.(p)) return null;
    if (!p.def.alwaysFile && (!p.curve || !p.points.length)) return cdpNumber(p.value);
    let rows;
    if (!p.curve || !p.points.length) rows = [{t: 0, v: p.value}, {t: duration, v: p.value}];
    // rollFile 'steps': write each held note as one time-value row, as CDP step tables read them (FRACTAL shape).
    else if (rollOn(id) && p.def.rollFile === 'steps') { rows = p.points.filter(n => n.t < duration); if (rows[0].t > 0) rows.unshift({t: 0, v: rows[0].v}); rows = [...rows, {t: duration, v: rows.at(-1).v}]; }
    else if (rollOn(id)) { rows = p.def.rollTransitions ? transitionRows(p) : rollRows(p); if (rows.length === 1 && !p.def.alwaysFile) return cdpNumber(rows[0].v); }
    else if (stepKind(p)) { rows = p.points.slice(); if (rows.length === 1) rows.push({t: duration, v: rows[0].v}); }
    else rows = enginePoints(p);
    const domain = def.curveDomain?.(id, ctx);   // SORTER: CDP interpolates esiz (Hz) and opch as periods, so lines are densified there
    if (domain && !stepKind(p)) rows = densify(rows, domain);
    if (p.def.extendToDuration && rows.at(-1).t < duration) rows = [...rows, {t: duration, v: rows.at(-1).v}];
    if (p.def.flatAsValue && rows.every(n => n.v === rows[0].v)) return cdpNumber(rows[0].v);   // a flat curve as a number (ITERATE fade)
    if (p.def.tableRows) rows = p.def.tableRows(rows, ctx.state, ctx);   // tableRows: a page rewrites the table CDP reads (BANK-007: one copy per pass)
    const hold = p.def.holdUntil?.(ctx.state, ctx);   // holdUntil: repeat the last value at this time (BANK-008: CDP would run off the end of the table)
    if (hold > rows.at(-1).t) rows = [...rows, {t: hold, v: rows.at(-1).v}];
    const path = '/' + id + '.txt';
    tables[path] = rows.map(n => {
      const num = def.tableNumber || cdpNumber;   // tableNumber: a page's own breakpoint format (HOVER writes 12 decimals)
      const pair = num(n.t) + ' ' + num(n.v);
      if (pair.length > 198) throw Error(p.title + ' has a number too small for a CDP breakpoint line.');
      return pair;
    }).join('\n') + '\n'; return path;
  }
  setGrid(); $(P + 'sampling').value = 'adaptive'; regroup(); refreshAxes();
  // Source clock: a new source either rescales the curve times to it or keeps them in seconds.
  function transfer(fit, d) {
    const ratio = d / duration;
    if (fit) for (const p of Object.values(params)) for (const n of p.points) n.t *= ratio;
    duration = d; cursor = Math.min(duration, fit ? cursor * ratio : cursor); $(P + 'dur').value = fmt(duration * factor(), 9); selected = null; refreshAxes();
  }
  function fromSource(t) { cursor = t; selected = null; sync(); }
  function setAtCursor(id, v) { setPoint(id, cursor, v); changed(); }
  // Lane values that are source positions follow the source when its length changes.
  function scaleValues(id, ratio) {
    const p = params[id]; p.value *= ratio; for (const n of p.points) n.v *= ratio;
    if (p.axis) p.axis = p.axis.map(n => n * ratio);
    if (p.distribution) p.distribution = {...p.distribution, lo: p.distribution.lo * ratio, hi: p.distribution.hi * ratio};
    selected = null; refreshAxes();
  }
  if (timeline.sourceClock) {
    $(P + 'bpm').onchange = () => { const n = $(P + 'bpm').valueAsNumber; if (Number.isFinite(n) && n > 0) bpm = n; $(P + 'bpm').value = bpm; $(P + 'dur').value = fmt(duration * factor(), 9); changed(); };
  }
  if (timeline.snap) $(P + 'snap').checked = true;
  // A lane whose meaning follows a setting (SORTER esiz in s or Hz): new title and unit, or every value converted.
  function setMeta(id, meta) { Object.assign(params[id], meta); $(id + 'unit').textContent = params[id].unit; regroup(); refreshAxes(); }
  function mapValues(id, fn, axis) {
    const p = params[id]; p.value = fn(p.value); for (const node of p.points) node.v = fn(node.v);
    p.distribution = null; p.axis = axis || null; selected = null; refreshAxes();
  }
  function densify(rows, {toPeriod, fromPeriod, tolerance}) {
    if (rows.length < 2) return rows;
    const out = [rows[0]];
    function add(a, b, depth) {
      const t = (a.t + b.t) / 2, target = (a.v + b.v) / 2, pa = toPeriod(a.v), pb = toPeriod(b.v), got = fromPeriod((pa + pb) / 2);
      if (depth < 14 && b.t - a.t > 2e-5 && Math.abs(got - target) > tolerance(target)) { const mid = {t, v: target}; add(a, mid, depth + 1); add(mid, b, depth + 1); }
      else out.push(b);
    }
    for (let i = 1; i < rows.length; i++) add(rows[i - 1], rows[i], 0);
    return out;
  }
  return {setMeta, mapValues, transfer, fromSource, setAtCursor, scaleValues, valueAt: (id, t) => at(params[id], t), lane: id => params[id], rows: id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p) : [{t: 0, v: p.value}]; }, regroup, fresh, atCursor: id => at(params[id], cursor), highest: id => { const p = params[id]; return p.curve && p.points.length ? activePoints(p).reduce((m, n) => Math.max(m, n.v), 0) : p.value; }, get cursor() { return cursor; }, snapshot, restore, valid, problem, argument, get duration() { return duration; }, sync, redraw, refreshAxes};
};

