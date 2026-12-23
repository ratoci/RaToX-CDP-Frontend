// DISTORT ENVEL · definition for cdp-lib
// CDP: distort envel 1-2 infile outfile         cyclecnt [-ttroughing] [-eexponent]
//      distort envel 3   infile outfile         cyclecnt troughing     [-eexponent]
//      distort envel 4   infile outfile envfile cyclecnt
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: cyclecnt "I", troughing and exponent "D";
// get_envfile_data in distort/ap_distort.c reads the envfile) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  const {$, clamp, el, fmt, line, surface} = CDP.util;
  const ENVFILE = '/envfile.txt', SUB = 16, PAD = 10;
  // Module: the mode 4 envelope drawn as breakpoints (process-specific). It writes the same envfile as the text option:
  // time–level pairs, the first time 0, times rising, levels 0–1. CDP stretches the times to each wavecycle group,
  // so the editor uses times 0 to 1. With Spline on, a monotone cubic (no overshoot, stays within 0–1) through the
  // points is written as SUB breakpoints per segment.
  CDP.modules.envelDraw = function (ctx) {
    let pts = [{t: 0, v: 0}, {t: .25, v: 1}, {t: 1, v: 0}], sel = null, dragging = null, spline = false, panel;
    const active = () => ctx.mode === 4 && ctx.state.envSrc === 0;
    // Fritsch–Carlson tangents: a monotone piece between two points never leaves their range.
    function tangents() {
      const n = pts.length, d = [], m = new Array(n).fill(0);
      for (let i = 0; i < n - 1; i++) d.push((pts[i + 1].v - pts[i].v) / (pts[i + 1].t - pts[i].t));
      m[0] = d[0]; m[n - 1] = d[n - 2];
      for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
      for (let i = 0; i < n - 1; i++) {
        if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
        const a = m[i] / d[i], b = m[i + 1] / d[i], r = a * a + b * b;
        if (r > 9) { const k = 3 / Math.sqrt(r); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
      }
      return m;
    }
    // Envelope rows sent to CDP. With the smooth option, each segment is sampled from the spline.
    function rows() {
      if (!spline || pts.length < 3) return pts.map(n => [n.t, n.v]);
      const m = tangents(), out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], h = b.t - a.t;
        for (let k = 0; k < SUB; k++) {
          const u = k / SUB, h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
          out.push([a.t + u * h, clamp(h00 * a.v + h10 * h * m[i] + h01 * b.v + h11 * h * m[i + 1], 0, 1)]);
        }
      }
      out.push([1, pts.at(-1).v]);
      return out;
    }
    const num = v => String(Number(v.toFixed(6)));
    const text = () => rows().map(([t, v]) => num(t) + ' ' + num(v)).join('\n') + '\n';
    function xy(t, v, w, h) { return [t * (w - 12) + 6, h - PAD - v * (h - 2 * PAD)]; }
    function draw() {
      const box = surface('envDraw'); if (!box) return; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      for (const q of [0, .25, .5, .75, 1]) line(c, 0, PAD + q * (h - 2 * PAD), w, PAD + q * (h - 2 * PAD), '#d6dbcf');
      for (const q of [.25, .5, .75]) line(c, xy(q, 0, w, h)[0], 0, xy(q, 0, w, h)[0], h, '#d6dbcf');
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50605c'; c.fillText('1', 2, PAD + 3); c.fillText('0', 2, h - PAD - 2);
      const r = rows();
      c.fillStyle = 'rgba(173,80,42,.12)'; c.beginPath(); r.forEach(([t, v], i) => { const [x, y] = xy(t, v, w, h); i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.lineTo(w - 6, h - PAD); c.lineTo(6, h - PAD); c.fill();
      c.strokeStyle = '#ad502a'; c.lineWidth = 2.2; c.beginPath(); r.forEach(([t, v], i) => { const [x, y] = xy(t, v, w, h); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      for (const n of pts) { const [x, y] = xy(n.t, n.v, w, h); c.fillStyle = '#ad502a'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); if (n === sel) { c.strokeStyle = '#172d31'; c.lineWidth = 1.5; c.stroke(); } }
    }
    // Updates the point fields; the two end points keep their times.
    function sync() {
      const i = pts.indexOf(sel), inner = i > 0 && i < pts.length - 1;
      $('envDrawV').disabled = !sel; $('envDrawT').disabled = !inner; $('envDrawDel').disabled = !inner;
      if (sel) { if (document.activeElement !== $('envDrawT')) $('envDrawT').value = fmt(sel.t, 4); if (document.activeElement !== $('envDrawV')) $('envDrawV').value = fmt(sel.v, 4); }
      else $('envDrawT').value = $('envDrawV').value = '';
      $('envDrawSpline').checked = spline;
      $('envDrawRead').textContent = pts.length + ' points' + (spline && pts.length > 2 ? ' · ' + rows().length + ' breakpoints written (spline)' : '');
      draw();
    }
    function changed() { sync(); ctx.markChanged(); ctx.update(); }
    // Pointer position in pixels and as time and value from 0 to 1.
    function pointer(e) {
      const b = $('envDraw').getBoundingClientRect(), w = b.width, h = b.height;
      return {px: e.clientX - b.left, py: e.clientY - b.top, w, h, t: clamp((e.clientX - b.left - 6) / (w - 12), 0, 1), v: clamp(1 - (e.clientY - b.top - PAD) / (h - 2 * PAD), 0, 1)};
    }
    const hitAt = p => pts.find(n => { const [x, y] = xy(n.t, n.v, p.w, p.h); return Math.hypot(x - p.px, y - p.py) < 9; });
    // Moves a point between its neighbours.
    function move(n, t, v) {
      const i = pts.indexOf(n); n.v = Math.round(clamp(v, 0, 1) * 1e4) / 1e4;
      if (i > 0 && i < pts.length - 1) n.t = Math.round(clamp(t, pts[i - 1].t + 1e-4, pts[i + 1].t - 1e-4) * 1e6) / 1e6;
    }
    function remove(n) { const i = pts.indexOf(n); if (i > 0 && i < pts.length - 1) { pts.splice(i, 1); sel = null; changed(); } }
    // Same rules as get_envfile_data() in distort/ap_distort.c; times are rescaled to 0–1 (CDP stretches them anyway).
    function parse(str) {
      const nums = (str.match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/gi) || []).map(Number);
      if (!nums.length) throw Error('No envelope values found.');
      if (nums.length % 2) throw Error('Envelope values are not in time–level pairs.');
      const p = []; for (let i = 0; i < nums.length; i += 2) p.push({t: nums[i], v: nums[i + 1]});
      if (p[0].t < 0) throw Error('Negative time ' + p[0].t + '.');
      if (p[0].t > 0) p.unshift({t: 0, v: p[0].v});
      for (let i = 1; i < p.length; i++) if (!(p[i].t > p[i - 1].t)) throw Error('Times out of sequence: ' + p[i - 1].t + ' then ' + p[i].t + '.');
      if (p.some(n => n.v < 0 || n.v > 1)) throw Error('Envelope levels must be between 0 and 1.');
      if (p.length < 2) throw Error('The editor needs at least two time–level pairs.');
      const L = p.at(-1).t; return p.map(n => ({t: n.t / L, v: n.v}));
    }
    function mount(holder) {
      panel = el('div', {class: 'data-text', id: 'envDrawPanel', html:
        '<p><b>User envelope (envfile), drawn</b> <span class="subtle">· time runs from 0 to 1 and is stretched to each group of cyclecnt wavecycles; level 0–1</span></p>' +
        '<div class="controls"><label>Point time (0–1) <input id="envDrawT" type="text" inputmode="decimal" size="7" disabled></label>' +
        '<label>Level (0–1) <input id="envDrawV" type="text" inputmode="decimal" size="7" disabled></label>' +
        '<button id="envDrawDel" disabled>Delete point</button><button id="envDrawClear" title="Remove every point between the first and the last">Clear points</button>' +
        '<label title="Draw a smooth curve through the points (monotone cubic, no overshoot) and write it as breakpoints"><input type="checkbox" id="envDrawSpline"> Spline</label>' +
        '<output id="envDrawRead" class="subtle"></output></div>' +
        '<canvas id="envDraw" class="canvas paper-plot" style="height:180px" tabindex="0" aria-label="User envelope. Click to add a point, drag to move it, double-click or press Delete to remove it"></canvas>' +
        '<p class="subtle">Click to add a point. Drag a point to move it. Double-click a point, or select it and press Delete, to remove it. The first and last points stay at times 0 and 1.</p>'});
      holder.append(panel);
      const cv = $('envDraw');
      // Pointer down: selects a point or adds one.
      cv.onpointerdown = e => {
        if (e.button !== 0) return; cv.focus(); const p = pointer(e), hit = hitAt(p);
        if (hit) sel = hit;
        else { if (p.t <= 1e-4 || p.t >= 1 - 1e-4) return; const n = {t: Math.round(p.t * 1e6) / 1e6, v: Math.round(p.v * 1e4) / 1e4}; pts.push(n); pts.sort((a, b) => a.t - b.t); sel = n; }
        cv.setPointerCapture(e.pointerId); dragging = e.pointerId; changed();
      };
      cv.onpointermove = e => { if (dragging !== e.pointerId || !sel) return; const p = pointer(e); move(sel, p.t, p.v); changed(); };
      cv.onlostpointercapture = () => { dragging = null; };
      cv.ondblclick = e => { const hit = hitAt(pointer(e)); if (hit) remove(hit); };
      cv.onkeydown = e => { if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); remove(sel); } };
      const num = id => { const v = Number($(id).value.trim()); return $(id).value.trim() && Number.isFinite(v) ? v : null; };
      $('envDrawT').onchange = () => { const v = num('envDrawT'); if (sel && v !== null) move(sel, v, sel.v); changed(); };
      $('envDrawV').onchange = () => { const v = num('envDrawV'); if (sel && v !== null) move(sel, sel.t, v); changed(); };
      $('envDrawDel').onclick = () => sel && remove(sel);
      $('envDrawClear').onclick = () => { pts = [pts[0], pts.at(-1)]; sel = null; changed(); };
      $('envDrawSpline').onchange = e => { spline = e.target.checked; changed(); };
      sync();
    }
    return {mount, update() { panel.hidden = !active(); if (active()) sync(); },
      problem: () => '',
      argument(tables) { if (!active()) return null; tables[ENVFILE] = text(); return ENVFILE; },
      // Data files panel: “Load into the editor” puts a pasted envfile into the drawing (or into the text option).
      loadText(name, str) {
        if (name !== ENVFILE || ctx.mode !== 4) return undefined;
        if (!active()) { ctx.module('textFile').setText(str); return 'text option'; }
        pts = parse(str); spline = false; sel = null; sync(); return pts.length + ' points, times rescaled to 0–1';
      },
      save: () => ({envDraw: {points: pts.map(n => [n.t, n.v]), spline}}),
      restore(p) {
        const d = p.envDraw;
        if (!d) return;   // presets saved before the drawn envelope existed keep the default drawing
        if (!Array.isArray(d.points) || d.points.length < 2 || typeof d.spline !== 'boolean' || d.points.some(q => !Array.isArray(q) || q.length !== 2 || !q.every(Number.isFinite) || q[1] < 0 || q[1] > 1) ||
          d.points[0][0] !== 0 || d.points.at(-1)[0] !== 1 || d.points.some((q, i) => i && !(q[0] > d.points[i - 1][0]))) throw Error('Invalid drawn envelope in the preset.');
        pts = d.points.map(([t, v]) => ({t, v})); spline = d.spline; sel = null;
      }};
  };
  CDP.process({
    key: 'distortenvel', ...DISTORT_CMD('distort', 'envel'), title: 'DISTORT ENVEL', processId: 'cdp.distort.envel',
    paths: D.paths('ENVEL', 'distort envel'), manual: 'distortenvel', dataPanel: true, timeline: D.timeline,
    intro: 'An envelope is placed over each group of cyclecnt wavecycles. Small groups change the timbre, larger groups give a granular or tremolo-like pattern that follows the irregular lengths of the wavecycles.',
    modes: [{label: 'Rising envelope'}, {label: 'Falling envelope'}, {label: 'Troughed envelope'}, {label: 'User-defined envelope'}],
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles under one envelope', 1, 1000, 4),
      {id: 'useTrof', type: 'switch', regroup: true, label: 'Set the trough depth (-t on/off; off = CDP default 0)', modes: [1, 2]},
      {id: 'trof', native: 'troughing', flag: m => m === 3 ? '' : '-t', type: 'curve', desc: 'Trough depth', range: [0, 1], rangeText: '0 = deepest trough, 1 = none', init: 0,
        modes: [1, 2, 3], activeWhen: (s, c) => c.mode === 3 || s.useTrof},
      {id: 'useExp', type: 'switch', regroup: true, label: 'Shape the rise or decay with an exponent (-e on/off; off = linear)', modes: [1, 2, 3]},
      {id: 'expon', native: 'exponent', flag: '-e', type: 'curve', desc: 'Exponent of the rise or decay', range: [.02, 50], rangeText: '0.02–50, < 1 starts fast, > 1 starts slowly', init: 1, view: [.02, 4],
        modes: [1, 2, 3], activeWhen: s => s.useExp},
      {id: 'envSrc', type: 'choice', label: 'User envelope (envfile)', options: ['Draw it as breakpoints', 'Write it as a text file'], init: 0, modes: [4]}
    ],
    modules: [{use: 'envelDraw'}, {use: 'textFile', modes: [4], activeWhen: s => s.envSrc === 1, file: '/envfile.txt', label: 'User envelope (envfile: time value pairs, value 0–1; times in any unit, stretched to each group)', init: '0 0\n1 1\n2 0\n'}],
    argv: m => m === 4 ? ['@module:envelDraw', '@module:textFile', 'cyclecnt'] : ['cyclecnt', 'trof', 'expon'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-004', text: 'Documentation. The manual writes the mode 1–2 options without brackets; both -t and -e are optional. The usage text spells the exponent as “If OMMITED envelope rise/decay is linear”: without -e CDP uses its linear envelope code.'}
    ]
  });
})();
