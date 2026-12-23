// EXTEND REPETITIONS · definition for cdp-lib
// CDP: extend repetitions infile outfile timesfile level
// Every onset launches one complete copy of the source. level is a number or a breakpoint file on the
// source clock: the envelope restarts at every onset. Ported from the single-file Repetitions editor.
(function () {
  const {$, el, clamp, line, surface} = CDP.util;
  const round = v => Number(v.toFixed(9));
  const seconds = v => Number.isFinite(v) ? round(v) + ' s' : '';
  const table = rows => rows.map(row => row.map(n => n.toFixed(12).replace(/\.?0+$/, '') || '0').join(' ')).join('\n') + '\n';
  // Nonlinear scales, as in the curve editor (adaptive sampling only).
  function distribution(s, value, inverse = false) {
    if (!s) return value;
    const u = (value - s.lo) / (s.hi - s.lo), k = s.k, log = Math.log1p(k), exp = (s.kind === 'exp') === inverse;
    const slope = exp ? log / k : k / log, endSlope = exp ? slope * (1 + k) : slope / (1 + k);
    let v;
    if (u < 0) v = u * slope; else if (u > 1) v = 1 + (u - 1) * endSlope; else if (u === 0 || u === 1) v = u;
    else v = exp ? Math.expm1(u * log) / k : Math.log1p(k * u) / log;
    return s.lo + v * (s.hi - s.lo);
  }
  const validDistribution = s => s == null || (['exp', 'log'].includes(s.kind) && Number.isFinite(s.lo) && Number.isFinite(s.hi) && s.hi > s.lo && Number.isFinite(s.k) && s.k > 0 && s.k <= 1e8);
  // Value between two timepoints, on the lane's own scale if it has one.
  function between(s, a, b, w) {
    if (a === b || w === 0) return a; if (w === 1) return b; if (!s) return a + (b - a) * w;
    const x = distribution(s, a), y = distribution(s, b); return clamp(distribution(s, x + (y - x) * w, true), Math.min(a, b), Math.max(a, b));
  }
  const affineScale = (s, from, to, lo, hi) => s ? {...s, lo: lo + (s.lo - from) / (to - from) * (hi - lo), hi: lo + (s.hi - from) / (to - from) * (hi - lo)} : null;

  // MODULE: Repetitions editor. The attack times on a timeline and the level envelope on the source, with their
  // files.
  CDP.modules.repetitionsEditor = function (ctx) {
    let onsets = [], selected = null, pointsel = null, span = 4, unit = 's', bpm = 60, nextId = 1, pendingSpan = 0, incoming = null;
    let fresh = false, queuedAudition = null, dragging = null, pointDrag = null;
    const level = {curve: false, value: 1, points: [], distribution: null};
    let axis = [0, 1];
    const src = () => ctx.source, duration = () => src()?.d ?? 1, factor = () => unit === 'b' ? bpm / 60 : 1;
    const note = t => { $('feedback').textContent = t; };
    // Value of the envelope at time t.
    function at(p, t) {
      if (!p.curve || !p.points.length) return p.value;
      const pts = p.points; let low = 0, high = pts.length; while (low < high) { const mid = (low + high) >> 1; if (pts[mid].t <= t) low = mid + 1; else high = mid; }
      if (low === 0) return pts[0].v; if (low === pts.length) return pts[pts.length - 1].v;
      const a = pts[low - 1], b = pts[low]; return between(p.distribution, a.v, b.v, (t - a.t) / (b.t - a.t));
    }
    const activePoints = p => [...p.points.filter(n => n.t < duration()), {t: duration(), v: at(p, duration())}];
    // Envelope points sent to CDP. CDP draws straight lines, so a curved scale gets extra points.
    function enginePoints(p) {
      const points = activePoints(p); if (!p.distribution || points.length < 2) return points;
      const dense = [points[0]];
      // Splits a segment until a straight line is close enough to the curve.
      function add(a, b, depth) {
        const mid = {t: (a.t + b.t) / 2, v: between(p.distribution, a.v, b.v, .5)}, tolerance = 1e-8 + 0.0001 * Math.max(Math.abs(mid.v), 1e-8);
        if (depth < 18 && b.t - a.t > 1e-9 && Math.abs(mid.v - (a.v + b.v) / 2) > tolerance) { add(a, mid, depth + 1); add(mid, b, depth + 1); } else dense.push(b);
      }
      for (let i = 1; i < points.length; i++) add(points[i - 1], points[i], 0);
      return dense;
    }
    // The envelope as a shareable curve document.
    function curveDocument() {
      const points = activePoints({...level, curve: true}); if (!level.points.length) points.unshift({t: 0, v: level.value});
      let [lo, hi] = axis; for (const n of points) { lo = Math.min(lo, n.v); hi = Math.max(hi, n.v); }
      return {format: 'cdp.breakpoint-curve', version: 1, parameter: 'level', distribution: level.distribution ?? null, durationSeconds: duration(), range: [lo, hi], points: points.map(n => [n.t, n.v])};
    }
    // Checks a curve document before import.
    function validCurve(s) {
      const finite = Number.isFinite;
      if (!validDistribution(s?.distribution) || s?.format !== 'cdp.breakpoint-curve' || s.version !== 1 || !finite(s.durationSeconds) || s.durationSeconds <= 0 ||
        !Array.isArray(s.range) || s.range.length !== 2 || !s.range.every(finite) || s.range[1] <= s.range[0] || !Array.isArray(s.points) || s.points.length < 2) return false;
      let prev = -1; for (const pair of s.points) { if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(finite) || pair[0] <= prev || pair[1] < s.range[0] || pair[1] > s.range[1]) return false; prev = pair[0]; }
      return s.points[0][0] === 0 && prev === s.durationSeconds;
    }
    // Fits an imported curve to this source and value range.
    function remapCurve(s, xMode, yMode) {
      const [lo, hi] = axis, [from, to] = s.range, d = duration();
      const points = s.points.map(([t, v]) => ({t: xMode === 'scale' ? t / s.durationSeconds * d : t, v: yMode === 'scale' ? lo + (v - from) / (to - from) * (hi - lo) : v}));
      const dist = yMode === 'scale' ? affineScale(s.distribution, from, to, lo, hi) : s.distribution;
      const end = at({curve: true, points, distribution: dist}, d), within = points.filter(n => n.t < d); within.push({t: d, v: end});
      const out = [];
      for (let i = 0; i < within.length; i++) {
        const n = within[i], a = within[i - 1];
        if (a && yMode === 'clip' && a.v !== n.v) {
          const cuts = (a.v < n.v ? [lo, hi] : [hi, lo]).filter(v => v > Math.min(a.v, n.v) && v < Math.max(a.v, n.v));
          for (const v of cuts) out.push({t: a.t + (distribution(dist, v) - distribution(dist, a.v)) / (distribution(dist, n.v) - distribution(dist, a.v)) * (n.t - a.t), v});
        }
        out.push({t: n.t, v: clamp(n.v, lo, hi)});
      }
      return out;
    }
    const eventTable = () => table(onsets.map(e => [e.t]));
    function eventId() { let id; do { id = 'onset-' + nextId++; } while (onsets.some(e => e.id === id)); return id; }
    const eventLimit = () => src() ? Math.min(7200, Math.floor((2147483647 - src().samples.length * src().channels) / src().channels) / src().rate) : 7200;
    // Checks the attack times: increasing, inside the limit, each on its own sample frame.
    function checkEvents(events) {
      let last = -1;
      for (const {t} of events) {
        if (!Number.isFinite(t) || t < 0 || t > eventLimit()) return 'Onset times must lie between 0 and ' + seconds(eventLimit()) + '.';
        const frame = src() ? Math.round(t * src().rate) : t;
        if (frame <= last) return 'Enter increasing onset times. Each attack needs its own sample frame.';
        last = frame;
      }
      return '';
    }
    function edit() { note(''); queuedAudition = null; fresh = false; ctx.markChanged(); ctx.sync(); }
    function updateEvents(list, pick) { const msg = checkEvents(list); if (msg) { note(msg); return false; } onsets = list; selected = pick; edit(); return true; }
    function place(t, old = null) { const event = {id: old?.id ?? eventId(), t}, list = onsets.filter(e => e !== old).concat(event).sort((a, b) => a.t - b.t); return updateEvents(list, event); }
    function removeEvent() { if (!selected) return; const i = onsets.indexOf(selected), next = onsets.filter(e => e !== selected); updateEvents(next, next[Math.min(i, next.length - 1)] ?? null); }
    // Loads an attack list from text.
    function readOnsets(txt) {
      const str = txt.split(/\r?\n/).filter(l => !l.trimStart().startsWith(';')).join(' ').trim(), tokens = str ? str.split(/\s+/) : [];
      if (!tokens.every(s => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s))) throw Error('The list must contain times in seconds, separated by spaces or new lines.');
      const list = tokens.map(s => ({id: eventId(), t: Number(s)})), error = checkEvents(list); if (error) throw Error(error);
      if (list.length) span = Math.max(span, list.at(-1).t);
      updateEvents(list, list[0] ?? null);
    }
    const tryEdit = fn => { try { fn(); } catch (e) { note(e.message); } };
    const fromFile = (id, fn) => { $(id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) try { await fn(f); } catch (err) { note(err.message); } }; };
    const download = (name, content, type) => { const a = el('a', {href: URL.createObjectURL(new Blob([content], {type})), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    // Fills the grid menu for seconds or beats.
    function gridOptions(value) {
      const divisions = unit === 's' ? [.01, .05, .1, .25, .5, 1, 2, 5] : [.125, 1 / 6, .25, 1 / 3, .5, 2 / 3, 1, 2, 4];
      $('grid').replaceChildren(...divisions.map(n => new Option(({[1 / 6]: '1/6', [1 / 3]: '1/3', [2 / 3]: '2/3'})[n] || String(n), String(n))));
      $('grid').value = String(divisions.includes(value) ? value : unit === 's' ? .25 : 1);
    }

    // ---- Source level (mounted under the source)
    function mountSource(holder) {
      holder.append(el('div', {html:
        '<div class="controls"><label>Source level <small>0–1</small> <select id="levelMode"><option value="fixed">Fixed</option><option value="curve">Curve</option></select></label>' +
        '<input type="number" id="gain" aria-label="Fixed source level" value="1" min="0" max="1" step="any"><span class="subtle" id="levelHint"></span></div>' +
        '<div id="curveTools" hidden><div class="controls"><label>Point <select id="point"></select></label><label>Source (s) <input id="pointTime" type="number" step="any"></label><label>Level <input id="pointValue" type="number" step="any" min="0" max="1"></label><button id="dropPoint">Remove point</button><button id="clearPoints">Clear all points</button></div>' +
        '<div class="axes"><label>Y min <input type="number" id="yMin" step="any"></label><label>Max <input type="number" id="yMax" step="any"></label><button id="setY">Set</button><button id="scaleY">Rescale</button><label>Scale <select id="scale"><option value="linear">Linear</option><option value="exp">Exponential</option><option value="log">Logarithmic</option></select></label><button id="saveCurve">Save curve</button><label class="button">Load curve<input id="loadCurve" type="file" accept=".json"></label></div></div>'}));
      $('fitLoc').textContent = 'Fit envelope to source'; $('keepLoc').textContent = 'Keep envelope times';
      $('curveCancel').onclick = () => $('curveDialog').close(); $('spanCancel').onclick = () => $('spanDialog').close();
      $('levelMode').onchange = () => { level.curve = $('levelMode').value === 'curve'; edit(); };
      $('gain').onchange = () => { const v = $('gain').valueAsNumber; if (v >= 0 && v <= 1) { level.value = v; edit(); } else { ctx.sync(); note('Enter a source level from 0 to 1.'); } };
      $('point').onchange = () => { pointsel = level.points[$('point').selectedIndex]; ctx.sync(); };
      $('dropPoint').onclick = () => { level.points = level.points.filter(p => p !== pointsel); pointsel = null; ctx.rebase(); edit(); };
      $('clearPoints').onclick = () => { level.points = []; pointsel = null; ctx.rebase(); edit(); };
      $('pointTime').onchange = $('pointValue').onchange = () => { if (src() && !ctx.fitPending()) editPoint($('pointTime').valueAsNumber, $('pointValue').valueAsNumber, pointsel); };
      $('setY').onclick = () => axisChange(false); $('scaleY').onclick = () => axisChange(true);
      $('scale').onchange = () => { level.distribution = $('scale').value === 'linear' ? null : {kind: $('scale').value, lo: axis[0], hi: axis[1], k: 9}; edit(); };
      $('saveCurve').onclick = () => download('source-level.curve.json', JSON.stringify(curveDocument(), null, 2), 'application/json');
      fromFile('loadCurve', async f => {
        const s = JSON.parse(await f.text()); if (!validCurve(s)) throw Error('Choose a CDP breakpoint curve file.');
        incoming = s; $('curveInfo').textContent = f.name + ' · ' + seconds(s.durationSeconds) + ' → ' + seconds(duration()) + ' · Y ' + s.range.join('…') + ' → ' + axis.join('…');
        $('curveDialog').showModal();
      });
      // Imports the curve with the chosen fitting.
      $('curveImport').onclick = () => {
        const s = incoming, ym = $('curveY').value;
        level.points = remapCurve(s, $('curveX').value, ym);
        level.distribution = ym === 'scale' ? affineScale(s.distribution, ...s.range, ...axis) : s.distribution ?? null;
        pointsel = null; level.curve = true; $('curveDialog').close(); ctx.rebase(); edit();
      };
    }
    // Adds or moves an envelope point.
    function editPoint(t, v, old) {
      if (!Number.isFinite(t) || !Number.isFinite(v) || t < 0 || t > duration() || v < 0 || v > 1) { note('Use source seconds within the file and a level from 0 to 1.'); return; }
      if (old === level.points[0] && old) t = 0;
      const list = level.points.filter(p => p !== old), near = list.find(p => Math.round(p.t * src().rate) === Math.round(t * src().rate));
      if (old && near) { note('Two envelope points cannot occupy one source frame.'); return; }
      if (near) { near.v = v; pointsel = near; } else { pointsel = {t, v}; list.push(pointsel); }
      if (list.every(p => p.t > 0)) list.push({t: 0, v: level.value});
      level.points = list.sort((a, b) => a.t - b.t); edit();
    }
    // Changes the value axis; 'fit' also rescales the points.
    function axisChange(fit) {
      const lo = $('yMin').valueAsNumber, hi = $('yMax').valueAsNumber;
      if (!(0 <= lo && lo < hi && hi <= 1)) { note('Choose two increasing Y limits between 0 and 1.'); return; }
      if (fit) { const [a, b] = axis, f = v => clamp(lo + (v - a) / (b - a) * (hi - lo), 0, 1); level.points.forEach(p => p.v = f(p.v)); level.value = f(level.value); level.distribution = affineScale(level.distribution, a, b, lo, hi); }
      axis = [lo, hi]; if (fit) edit(); else { note(''); ctx.sync(); }
    }
    const tr = x => distribution(level.distribution, x);
    const axisY = v => 1 - (tr(v) - tr(axis[0])) / (tr(axis[1]) - tr(axis[0]));
    const fromY = y => clamp(distribution(level.distribution, tr(axis[1]) + (tr(axis[0]) - tr(axis[1])) * y, true), ...axis);
    const xy = (e, canvas) => { const r = canvas.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
    function canvasPoint(e) { const c = $('source'), [x, y] = xy(e, c); return [round(x * duration()), round(fromY(clamp((y * c.clientHeight - 2) / (c.clientHeight - 4), 0, 1)))]; }
    // Draws the envelope over the source waveform.
    function drawSource(box) {
      if (!level.curve) return;
      const {ctx: g, w, h} = box, d = duration(), pts = [{t: 0, v: at(level, 0)}, ...activePoints(level)];
      g.strokeStyle = '#ffb178'; g.lineWidth = 2; g.beginPath();
      for (const [i, p] of pts.entries()) { const x = p.t / d * w, y = 2 + axisY(p.v) * (h - 4); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      for (const p of level.points) {
        if (p.t > d || p.v < axis[0] || p.v > axis[1]) continue;
        g.beginPath(); g.arc(clamp(p.t / d * w, 3, w - 3), 2 + axisY(p.v) * (h - 4), p === pointsel ? 5 : 3, 0, 2 * Math.PI); g.fillStyle = p === pointsel ? '#fff' : '#ffb178'; g.fill();
      }
    }
    // Pointer on the source: selects, moves or adds an envelope point. Without an envelope it sets the play position.
    function pointerDown(e) {
      if (!src() || e.button !== 0) return true;
      const c = $('source'), [x, y] = xy(e, c);
      if (!level.curve) { $('sourceAudio').currentTime = x * duration(); return true; }
      if (ctx.fitPending()) return true;
      const hit = level.points.find(p => Math.hypot((p.t / duration() - x) * c.clientWidth, (axisY(p.v) - y) * c.clientHeight) < 9);
      if (hit) { pointsel = hit; ctx.sync(); } else editPoint(...canvasPoint(e), null);
      pointDrag = e.pointerId; c.setPointerCapture(e.pointerId); return true;
    }
    const pointerMove = e => { if (e.pointerId !== pointDrag || !pointsel) return false; editPoint(...canvasPoint(e), pointsel); return true; };
    const pointerLost = () => { pointDrag = null; return true; };
    function bindSource(fit, ratio) { if (fit) level.points.forEach(p => { p.t *= ratio; }); }

    // ---- Output onsets
    function mount(holder) {
      holder.append(el('div', {html:
        '<div class="head"><h2>Output timeline</h2><span class="subtle" id="extentInfo"></span></div>' +
        '<div class="controls timing"><label>Span <input id="span" type="number" value="4" step="any" min="0"></label><select aria-label="Timeline units" id="unit"><option value="s">Seconds</option><option value="b">Quarter-note beats</option></select><label>♩ BPM <input id="bpm" type="number" value="60" step="any" min="0"></label><label>Grid <select id="grid"></select></label><label><input id="snap" type="checkbox"> Snap</label></div>' +
        '<canvas id="ruler" class="ruler canvas" aria-label="Output time ruler"></canvas><canvas id="events" class="canvas paper-plot" tabindex="0" aria-label="Output onsets. Click to add or drag an onset. Use the numeric time field for keyboard entry."></canvas>' +
        '<p class="subtle">Click the timeline to place an onset. Drag its marker to move it. Each horizontal bar lasts one source duration.</p>' +
        '<div class="controls"><label>Onset <select id="eventSelect"></select></label><label>Time <input id="eventTime" type="number" min="0" step="any" value="0"></label><button id="add">Add at time</button><button id="move">Move selected</button><button id="remove">Remove</button><button id="clear">Clear all</button><button id="audition">Audition from onset</button></div>' +
        '<details><summary>Onset list · seconds</summary><textarea rows="4" id="times" aria-label="Onset times in seconds"></textarea><div class="controls"><button id="applyText">Apply list</button><label class="button">Load TXT<input type="file" id="loadTimes" accept=".txt,text/plain"></label><button id="saveTimes">Save TXT</button></div></details>' +
        '<div id="feedback" class="msg" role="status"></div>'}));
      document.body.append(el('dialog', {id: 'curveDialog', html: '<h2>Import curve</h2><p id="curveInfo"></p><div class="controls"><label>Time <select id="curveX"><option value="scale">Rescale to source duration</option><option value="clip">Keep seconds, truncate or hold</option></select></label><label>Values <select id="curveY"><option value="scale">Rescale to Y range</option><option value="clip">Keep values, clip to Y range</option></select></label></div><button id="curveCancel">Cancel</button> <button id="curveImport">Import into selected parameter</button>'}),
        el('dialog', {id: 'spanDialog', html: '<h2>Change timeline span</h2><div class="controls"><button id="keepSpan">Keep onset times</button><button id="fitSpan">Rescale onsets</button><button id="spanCancel">Cancel</button></div>'}));
      gridOptions();
      $('eventSelect').onchange = () => { selected = onsets[$('eventSelect').selectedIndex]; ctx.sync(); };
      $('add').onclick = () => place($('eventTime').valueAsNumber / factor());
      $('move').onclick = () => place($('eventTime').valueAsNumber / factor(), selected);
      $('remove').onclick = removeEvent; $('clear').onclick = () => updateEvents([], null);
      $('saveTimes').onclick = () => download('onsets.txt', eventTable(), 'text/plain');
      $('applyText').onclick = () => tryEdit(() => readOnsets($('times').value));
      fromFile('loadTimes', async f => readOnsets(await f.text()));
      $('unit').onchange = () => { unit = $('unit').value; gridOptions(); ctx.sync(); };
      $('bpm').onchange = () => { const v = $('bpm').valueAsNumber; if (Number.isFinite(v) && v > 0) bpm = v; ctx.sync(); };
      $('grid').onchange = () => drawTimeline();
      // Changes the timeline span; asks first when attacks exist.
      $('span').onchange = () => {
        const t = $('span').valueAsNumber / factor();
        if (t > 0 && t <= 7200 && t !== span) { if (onsets.length) { pendingSpan = t; $('spanDialog').showModal(); } else span = t; }
        else if (t !== span) note('Enter a timeline span above 0 and at most 7200 seconds.');
        ctx.sync();
      };
      $('keepSpan').onclick = () => { span = pendingSpan; $('spanDialog').close(); ctx.sync(); };
      // Rescales the attacks to the new span.
      $('fitSpan').onclick = () => {
        const list = onsets.map(e => ({...e, t: round(e.t * pendingSpan / span)})), err = checkEvents(list), i = onsets.indexOf(selected);
        $('spanDialog').close(); if (err) { note(err); return; } span = pendingSpan; updateEvents(list, list[i] ?? null);
      };
      const ev = $('events');
      // Pointer on the timeline: selects an attack or adds one.
      ev.onpointerdown = e => {
        if (e.button !== 0) return;
        const x = xy(e, ev)[0], hit = onsets.filter(n => n.t <= span).reduce((best, n) => Math.abs(n.t - x * span) < Math.abs((best?.t ?? Infinity) - x * span) ? n : best, null);
        if (hit && Math.abs(hit.t - x * span) <= 8 * span / ev.clientWidth) { selected = hit; ctx.sync(); } else if (!place(eventTime(x))) return;
        dragging = e.pointerId; ev.setPointerCapture(e.pointerId);
      };
      ev.onpointermove = e => { if (e.pointerId === dragging) place(eventTime(xy(e, ev)[0]), selected); };
      ev.onlostpointercapture = () => { dragging = null; };
      ev.onkeydown = e => { if (['Backspace', 'Delete'].includes(e.key)) { e.preventDefault(); removeEvent(); } };
      // Audition from the selected onset; renders first when the result is out of date.
      $('audition').onclick = () => { if (!selected) return; if (fresh) { audition(selected.t); return; } queuedAudition = selected.t; $('render').click(); };
      $('render').addEventListener('click', e => { if (e.isTrusted) queuedAudition = null; }, true);
      $('outAudio').addEventListener('timeupdate', drawTimeline); $('outAudio').addEventListener('seeked', drawTimeline);
      new ResizeObserver(() => drawTimeline()).observe(ev);
    }
    function eventTime(x) { const t = x * span, g = Number($('grid').value) / factor(); return round(clamp($('snap').checked ? Math.round(t / g) * g : t, 0, span)); }
    function audition(t) { const out = $('outAudio'); out.currentTime = t; out.play().catch(e => note(e.message)); }
    function rendered() { fresh = true; update(); drawTimeline(); if (queuedAudition !== null) { const t = queuedAudition; queuedAudition = null; audition(t); }
      const r = CDP.page.result; return 'Rendered · ' + seconds(r.d) + ' · ' + r.channels + ' ch · ' + r.rate + ' Hz'; }
    // Draws the ruler, the grid and the attacks.
    function drawTimeline() {
      const step = Number($('grid').value) / factor();
      for (const id of ['ruler', 'events']) {
        const box = surface(id); if (!box || !step) continue;
        const {ctx: g, w, h} = box, interval = step * Math.max(1, Math.ceil(span / (step * Math.max(1, w / 9)))), labels = Math.max(1, Math.ceil(62 / (w * interval / span)));
        g.font = '10px ui-monospace,monospace'; g.fillStyle = '#50625b';
        for (let i = 0; i <= Math.floor(span / interval); i++) {
          const x = i * interval * w / span; line(g, x, id === 'events' ? 0 : h - 7, x, h, '#ced4c9');
          if (id === 'ruler' && i % labels === 0 && x < w - 50) g.fillText(String(round(i * interval * factor())), x + 2, h - 10);
        }
        if (id === 'ruler') { g.textAlign = 'right'; g.fillText(String(round(span * factor())), w - 2, h - 10); g.textAlign = 'left'; continue; }
        // One attack marker, with a bar for the length of the sound.
        const marker = (e, i) => {
          const x = clamp(e.t * w / span, 1, w - 1), y = 24 + (i % 4) * 14, ink = e === selected ? '#ad4b2e' : '#416957';
          if (src()) { g.fillStyle = ink; g.globalAlpha = e === selected ? .72 : .38; g.fillRect(x, y, Math.min(w - x, src().d * w / span), 6); g.globalAlpha = 1; }
          line(g, x, 5, x, h - 2, ink, e === selected ? 2.4 : 1.3); g.fillStyle = ink; g.fillRect(x - 3, 3, 6, 6);
          if (i === 0 || e === selected || (e.t - onsets[i - 1].t) * w / span > 22) g.fillText(String(i + 1), Math.min(x + 4, w - 15), 17);
        };
        onsets.forEach((e, i) => { if (e !== selected && e.t <= span) marker(e, i); });
        if (selected && selected.t <= span) marker(selected, onsets.indexOf(selected));
        if (fresh && CDP.page.result) { const t = $('outAudio').currentTime; if (t <= span) line(g, t * w / span, 0, t * w / span, h, '#1e3035', 1.5); }
      }
    }
    // Called by the page on every settings change.
    function render() {
      $('span').value = round(span * factor()); $('bpm').value = bpm; $('unit').value = unit;
      $('eventSelect').replaceChildren(...onsets.map((e, i) => new Option((i + 1) + ' · ' + round(e.t * factor()), String(i))));
      $('eventSelect').selectedIndex = onsets.indexOf(selected);
      if (selected) $('eventTime').value = round(selected.t * factor());
      $('move').disabled = $('remove').disabled = !selected; $('clear').disabled = $('saveTimes').disabled = !onsets.length;
      $('times').value = onsets.length ? eventTable() : '';
      const last = onsets.at(-1), hidden = onsets.filter(e => e.t > span).length;
      $('extentInfo').textContent = onsets.length + ' onset' + (onsets.length === 1 ? '' : 's') + (src() && last ? ' · Output ' + seconds(Math.round(last.t * src().rate) / src().rate + src().d) : '') + (hidden ? ' · ' + hidden + ' beyond view' : '');
      $('levelMode').value = level.curve ? 'curve' : 'fixed';
      $('gain').hidden = level.curve; $('curveTools').hidden = !level.curve; $('gain').value = level.value;
      $('levelHint').textContent = level.curve ? 'Draw the envelope on the source. It restarts at every onset.' : 'Applied to each copy before mixing.';
      $('point').replaceChildren(...level.points.map((p, i) => new Option(String(i + 1), String(i))));
      $('point').selectedIndex = level.points.indexOf(pointsel);
      $('pointTime').value = pointsel?.t ?? ''; $('pointValue').value = pointsel?.v ?? '';
      $('pointTime').disabled = !pointsel || pointsel === level.points[0]; $('pointValue').disabled = !pointsel; $('dropPoint').disabled = !pointsel || (pointsel === level.points[0] && level.points.length > 1);
      $('clearPoints').disabled = !level.points.length;
      $('saveCurve').disabled = $('loadCurve').disabled = !src() || ctx.fitPending();
      $('yMin').value = axis[0]; $('yMax').value = axis[1]; $('scale').value = level.distribution?.kind || 'linear';
      drawTimeline();
    }
    const update = () => { $('audition').disabled = $('render').disabled || !selected; };
    function earlyProblem() { return src() ? checkEvents(onsets) : ''; }
    function problem() { return onsets.length ? '' : 'Place an onset to render.'; }
    function argument(tables, part) {
      if (part === 'onsets') { tables['/onsets.txt'] = eventTable(); return '/onsets.txt'; }
      if (!(level.curve && level.points.length)) return String(level.value);
      const rows = [], r = src().rate;
      for (const p of enginePoints(level)) {
        const frame = Math.round(p.t * r), row = [frame / r, p.v];
        if (rows.length && frame === Math.round(rows.at(-1)[0] * r)) rows[rows.length - 1] = row; else rows.push(row);
      }
      tables['/level.txt'] = table(rows); return '/level.txt';
    }
    function save() { return {onsets: onsets.map(e => ({id: e.id, timeSeconds: e.t})), level: structuredClone(level), editor: {span, unit, bpm, grid: Number($('grid').value), snap: $('snap').checked, axis: [...axis]}}; }
    function restore(p) {
      const l = p.level, ed = p.editor, validLevel = v => Number.isFinite(v) && v >= 0 && v <= 1;
      const fail = () => { throw Error('Unsupported or incomplete Repetitions preset.'); };
      if (!Array.isArray(p.onsets) || typeof l?.curve !== 'boolean' || !validLevel(l.value) || !validDistribution(l.distribution) || !Array.isArray(l.points)) fail();
      const list = p.onsets.map(e => ({id: e?.id, t: e?.timeSeconds}));
      if (list.some(e => typeof e.id !== 'string' || !e.id) || new Set(list.map(e => e.id)).size !== list.length || checkEvents(list)) fail();
      if (!(ed?.span > 0 && ed.span <= 7200 && Number.isFinite(ed.bpm) && ed.bpm > 0 && ['s', 'b'].includes(ed.unit) && Array.isArray(ed.axis) && ed.axis.length === 2 && ed.axis.every(validLevel) && ed.axis[0] < ed.axis[1])) fail();
      if (l.points.length && l.points[0]?.t !== 0) fail();
      let prev = -1; for (const n of l.points) { if (!Number.isFinite(n?.t) || n.t <= prev || !validLevel(n.v)) fail(); prev = n.t; }
      onsets = list; selected = list[0] ?? null; Object.assign(level, structuredClone(l)); pointsel = null;
      ({span, unit, bpm} = ed); axis = [...ed.axis]; $('snap').checked = !!ed.snap; gridOptions(ed.grid);
    }
    return {mountSource, mount, render, update, drawSource, pointerDown, pointerMove, pointerLost, bindSource, earlyProblem, problem, argument, save, restore, rendered,
      hasPoints: () => level.points.length > 0};
  };
  // Presets saved by the single-file editor: parameters {onsets, level}, editor, reference {seconds, source}.
  window.REPETITIONS_IMPORT = function (p, ctx) {
    if (!Array.isArray(p?.parameters?.onsets)) return p;
    if (p.version !== 1 || p.process !== 'cdp.extend.repetitions' || !p.reference) throw Error('Unsupported or incomplete Repetitions preset.');
    const seconds = Number.isFinite(p.reference.seconds) && p.reference.seconds > 0 ? p.reference.seconds : ctx.d;
    return {version: 1, process: 'cdp.extend.repetitions', name: typeof p.name === 'string' ? p.name : 'REPETITIONS', mode: 1, reference: {seconds, rate: ctx.rate},
      parameters: {}, onsets: p.parameters.onsets, level: p.parameters.level, editor: p.editor, automation: null};
  };
})();
CDP.process({
  key: 'repetitions', program: 'extend', argv0: 'repetitions', title: 'REPETITIONS', processId: 'cdp.extend.repetitions',
  paths: {cdp: 'Time domain › EXTEND › REPETITIONS', soundshaper: 'Soundfile › REVERB/DELAY › REPETITIONS', command: 'extend repetitions'},
  manual: 'repetitions', engine: ['extend'], output: '-f',
  intro: 'Each onset starts one complete copy of the source. The source level is a number or an envelope drawn on the source. The envelope restarts at every onset.',
  params: [],
  modules: [{use: 'repetitionsEditor'}],
  argv: ['@module:repetitionsEditor:onsets', '@module:repetitionsEditor:level'],
  sourceBound: ctx => !!ctx.module('repetitionsEditor')?.hasPoints(),
  fitMessage: 'Choose how to fit the source envelope.',
  fitDesc: s => 'Envelope drawn for ' + Number(s.toFixed(9)) + ' s.',
  importPreset: (p, ctx) => REPETITIONS_IMPORT(p, ctx),
  css: '#events{height:88px;background:#e9ece2;touch-action:none}#times{width:min(100%,38em);box-sizing:border-box}#curveTools[hidden]{display:none}.msg:empty{display:none}#events:focus-visible{outline:2px solid var(--green);outline-offset:2px}#eventSelect{max-width:13em}#source{touch-action:none}'
});
