// CREATE: edit the native time/[e]level text through a breakpoint graph.
(() => {
  const {el, surface, line, clamp, fmt} = CDP.util;
  const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  const maximumTime = 32767, minimumGap = .010001;

  // Reads 'time level' pairs. A level that starts with 'e' marks an exponential segment. Returns null when the text
  // is incomplete.
  function readPoints(text) {
    const words = text.match(/\S+/g) || [], points = [];
    if (words.length % 2) return null;
    for (let i = 0; i < words.length; i += 2) {
      const [time, level] = [words[i], words[i + 1]];
      const exponential = level.startsWith('e');
      const suffix = level.match(/(?:dB|DB|db)$/)?.[0] || '';
      const value = level.slice(exponential ? 1 : 0, suffix ? -suffix.length : undefined);
      const t = Number(time), v = Number(value);
      if (!number.test(time) || !number.test(value) || !Number.isFinite(t) || !Number.isFinite(v) ||
          t < 0 || t > maximumTime || (points.length && t <= points.at(-1).t + .01) ||
          v > (suffix ? 0 : 1) || (!suffix && v < 0)) return null;
      const gain = suffix ? v <= -96 ? 0 : 10 ** (v / 20) : v;
      points.push({t, gain, time, level, exponential, suffix});
    }
    return points;
  }

  // CDP samples its e segments at up to 16 intervals, with a minimum interval of 5 ms.
  function segment(a, b) {
    const count = b.exponential && b.gain !== a.gain ? Math.max(1, Math.floor(Math.min(16, (b.t - a.t) / .005))) : 1;
    return Array.from({length: count}, (_, i) => {
      const f = (i + 1) / count;
      const u = count === 1 ? f : b.gain > a.gain ? f ** 1.7 : 1 - (1 - f) ** 1.7;
      return [a.t + f * (b.t - a.t), a.gain + u * (b.gain - a.gain)];
    });
  }

  // MODULE: Create envelope. A drawn view of the native envelope text; every edit rewrites that text.
  CDP.modules.createEnvelope = (ctx, {file, editor}) => {
    const nativeEditor = () => ctx.module(editor);
    let points = [], raw, span = 1, selected = -1, drag = null, override;
    let graph, spanField, status, deleteButton, clearButton;
    const bounds = (w, h) => ({left: 35, right: w - 12, top: 9, bottom: h - 19});

    function draw() {
      const g = surface(graph);
      if (!g) return;
      const {ctx: c, w, h} = g, {left, right, top, bottom} = bounds(w, h);
      const x = t => left + (right - left) * t / span;
      const y = v => bottom - (bottom - top) * v;
      c.fillStyle = '#bbd0cb';
      c.font = '11px ui-monospace, monospace';
      for (const v of [0, .5, 1]) {
        line(c, left, y(v), right, y(v), '#3f5555', 1);
        c.fillText(String(v), 7, y(v) + 4);
      }
      c.fillText('0 s', left, h - 4);
      const end = fmt(span, 6) + ' s';
      c.fillText(end, right - c.measureText(end).width, h - 4);
      if (!points?.length) return;
      c.beginPath();
      c.moveTo(x(points[0].t), y(points[0].gain));
      for (let i = 1; i < points.length; i++) {
        for (const [t, v] of segment(points[i - 1], points[i])) c.lineTo(x(t), y(v));
      }
      c.strokeStyle = '#a4d2d1'; c.lineWidth = 1.5; c.stroke();
      points.forEach((point, i) => {
        c.beginPath();
        c.arc(x(point.t), y(point.gain), i === selected ? 5 : 3.5, 0, Math.PI * 2);
        c.fillStyle = i === selected ? '#ffb178' : '#d8ffff'; c.fill();
      });
    }

    function update() {
      const editorText = nativeEditor().text();
      const effective = ctx.command().tables[file];
      override = effective !== editorText;
      if (raw !== effective) {
        raw = effective;
        points = readPoints(raw);
        if (!points || selected >= points.length) selected = -1;
        span = Math.max(span, points?.at(-1)?.t || 0);
        spanField.value = span;
      }
      const available = !override && points !== null;
      deleteButton.disabled = !available || selected < 0;
      clearButton.disabled = override || !raw.trim();
      const point = points?.[selected];
      status.textContent = override ? 'Pasted render text is active. Use “Load into the editor” to edit its points.' :
        !points ? 'Enter increasing time and level pairs with more than 10 ms between points.' :
        point ? fmt(point.t, 6) + ' s · ' + point.level : '';
      graph.setAttribute('aria-disabled', String(!available));
      draw();
    }

    // Writes the points back to the text panel, one 'time level' pair per line.
    function write(next) {
      const text = next.map(p => p.time + ' ' + p.level).join('\n');
      nativeEditor().setText(text ? text + '\n' : '');
    }
    // Deletes the selected point. The button is disabled when no point is selected or pasted text is active.
    function deletePoint() {
      if (deleteButton.disabled) return;
      const next = points.filter((_, i) => i !== selected);
      selected = -1;
      write(next);
    }
    // Pointer position as time and gain, limited to the drawing area.
    function pointer(e) {
      const rect = graph.getBoundingClientRect(), box = bounds(rect.width, rect.height);
      const dx = clamp(e.clientX - rect.left, box.left, box.right) - box.left;
      const dy = clamp(e.clientY - rect.top, box.top, box.bottom) - box.top;
      return {t: dx * span / (box.right - box.left), gain: 1 - dy / (box.bottom - box.top),
        width: box.right - box.left, height: box.bottom - box.top};
    }
    // A valid point between two neighbours for this pointer position, or null when there is no room. Keeps the
    // point's notation (dB, exponential).
    function pointAt(cursor, previous, next, old) {
      const lo = previous ? previous.t + minimumGap : 0;
      const hi = next ? next.t - minimumGap : span;
      if (lo > hi) return null;
      const t = Number(fmt(clamp(cursor.t, lo, hi), 7)), gain = Number(fmt(cursor.gain, 6));
      const level = old?.suffix && gain >= 10 ** (-96 / 20)
        ? fmt(20 * Math.log10(gain), 6) + old.suffix : fmt(gain, 6);
      return {time: fmt(t, 7), level: (old?.exponential ? 'e' : '') + level};
    }
    // Pointer down: selects the nearest point, or adds one where there is none.
    function start(e) {
      if (e.button !== 0 || !points || override) return;
      graph.focus();
      const cursor = pointer(e);
      selected = -1;
      let best = 9;
      points.forEach((p, i) => {
        const distance = Math.hypot((cursor.t - p.t) / span * cursor.width, (cursor.gain - p.gain) * cursor.height);
        if (distance < best) { best = distance; selected = i; }
      });
      if (selected === -1) {
        const index = points.findIndex(p => p.t > cursor.t), i = index === -1 ? points.length : index;
        const point = pointAt(cursor, points[i - 1], points[i]);
        if (!point) { update(); return; }
        selected = i;
        write([...points.slice(0, i), point, ...points.slice(i)]);
      }
      drag = e.pointerId;
      graph.setPointerCapture(drag);
      update();
    }

    return {
      mount(holder) {
        graph = el('canvas', {class: 'canvas wave create-envelope-graph', id: 'create-envelope-graph',
          tabindex: 0, 'aria-label': 'Envelope breakpoints', 'aria-describedby': 'create-envelope-help'});
        spanField = el('input', {type: 'number', min: .02, max: maximumTime, step: 'any', value: span});
        status = el('output', {class: 'subtle', 'aria-live': 'polite'});
        deleteButton = el('button', {text: 'Delete point', disabled: true, onclick: deletePoint});
        clearButton = el('button', {text: 'Clear envelope', onclick: () => { selected = -1; write([]); }});
        const help = el('div', {class: 'subtle', id: 'create-envelope-help', text: 'Click to add a point. Drag to move it.'});
        holder.classList.add('create-envelope-editors');
        holder.append(el('section', {class: 'graph', 'aria-label': 'Envelope graph'},
          el('div', {class: 'controls'}, el('label', {}, 'View span (s) ', spanField), deleteButton, clearButton),
          help, graph, status));
        // Changes the visible time span, never to less than the last point.
        spanField.onchange = () => {
          span = clamp(spanField.valueAsNumber || span, Math.max(.02, points?.at(-1)?.t || 0), maximumTime);
          spanField.value = span;
          draw();
        };
        graph.onpointerdown = start;
        // Dragging moves the selected point between its neighbours.
        graph.onpointermove = e => {
          if (drag !== e.pointerId || selected < 0 || override) return;
          const next = points.slice();
          const moved = pointAt(pointer(e), next[selected - 1], next[selected + 1], next[selected]);
          if (!moved) return;
          next[selected] = moved;
          write(next);
        };
        graph.onpointerup = graph.onpointercancel = graph.onlostpointercapture = () => { drag = null; };
        graph.onkeydown = e => {
          if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deletePoint(); }
        };
        new ResizeObserver(draw).observe(graph);
      },
      update,
      problem: () => !raw.trim() ? 'Add at least one envelope breakpoint.' : ''
    };
  };
})();
