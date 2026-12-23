(() => {
  const R = REPITCH;
  const {el, $, clamp, line, surface} = CDP.util;
  const mirror = '-96 96\n0 0\n96 -96\n';
  const unmapped = text => text.trim() === '0';
  // CDP reads consecutive decimal values as pairs, then sorts by the input interval.
  function readMap(text) {
    if (unmapped(text)) return [];
    const tokens = text.split(/\r?\n/).flatMap(row => row.split(';')[0].trim().split(/\s+/).filter(Boolean));
    if (!tokens.length || tokens.length % 2 || tokens.some(value => !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || Math.abs(Number(value)) > 96)) return null;
    const pairs = [];
    for (let i = 0; i < tokens.length; i += 2) pairs.push([Number(tokens[i]), Number(tokens[i + 1])]);
    return pairs.sort((a, b) => a[0] - b[0]);
  }

  // MODULE: INVERT interval map. The graph and the native text file edit the same interval pairs.
  CDP.modules.invertIntervalMap = ctx => {
    const file = () => ctx.module('map');
    const inset = 24;
    let canvas, geometry, gesture;
    const round = value => Math.round(clamp(value, -96, 96) * 100) / 100;
    const write = pairs => file().setText(pairs.length ? pairs.map(pair => pair.join(' ')).join('\n') + '\n' : '0');
    function draw() {
      const area = canvas && surface(canvas);
      if (!area || !file()) return;
      const {ctx: c, w, h} = area, width = w - 2 * inset, height = h - 2 * inset;
      if (width <= 0 || height <= 0) return;
      const x = value => inset + (value + 96) * width / 192, y = value => inset + (96 - value) * height / 192;
      geometry = {x, y, width, height};
      c.fillStyle = '#172e31';
      c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace,monospace';
      for (const v of [-96, -48, 0, 48, 96]) {
        const ink = v === 0 ? '#758f8d' : '#39565a';
        line(c, x(v), y(96), x(v), y(-96), ink);
        line(c, x(-96), y(v), x(96), y(v), ink);
        c.fillStyle = '#aec4bd';
        c.fillText(String(v), x(v) - 8, h - 8);
        c.fillText(String(v), 3, y(v) - 3);
      }
      const pairs = gesture?.pairs || readMap(file().text());
      if (!pairs) return;
      c.save();
      c.beginPath();
      c.rect(inset, inset, width, height);
      c.clip();
      const anchors = pairs.length ? pairs : [[0, 0]];
      // CDP mirrors the difference from the nearest input anchor, switching at each midpoint.
      anchors.forEach(([a, b], i) => {
        const start = i ? (anchors[i - 1][0] + a) / 2 : -96;
        const end = i + 1 < anchors.length ? (a + anchors[i + 1][0]) / 2 : 96;
        line(c, x(start), y(b + a - start), x(end), y(b + a - end), pairs.length ? '#bfcf83' : '#819d95', 2);
      });
      c.restore();
      pairs.forEach(([a, b]) => {
        c.fillStyle = '#ffb178';
        c.beginPath();
        c.arc(x(a), y(b), 4, 0, 2 * Math.PI);
        c.fill();
      });
    }
    // Pointer position in pixels.
    function position(e) {
      const box = canvas.getBoundingClientRect();
      return [e.clientX - box.left, e.clientY - box.top];
    }
    const values = ([x, y]) => [round((x - inset) * 192 / geometry.width - 96), round(96 - (y - inset) * 192 / geometry.height)];
    // Selects, adds or (with Option) removes a pair of the interval map.
    function start(e) {
      const pairs = readMap(file().text());
      if (e.button !== 0 || !geometry || !pairs) return;
      const p = position(e);
      const index = pairs.findIndex(([a, b]) => Math.hypot(geometry.x(a) - p[0], geometry.y(b) - p[1]) <= 9);
      if (e.altKey) {
        if (index >= 0) { pairs.splice(index, 1); write(pairs); }
        return;
      }
      if (index < 0) pairs.push(values(p));
      gesture = {pointer: e.pointerId, pairs, index: index < 0 ? pairs.length - 1 : index, added: index < 0};
      canvas.setPointerCapture(e.pointerId);
      draw();
    }
    return {
      mount(holder) {
        canvas = el('canvas', {id: 'invertMapPlot', class: 'canvas', style: 'width:100%;height:230px;touch-action:none',
          'aria-label': 'Interval map: input semitones horizontally, output semitones vertically'});
        canvas.onpointerdown = start;
        // Dragging moves the pair.
        canvas.onpointermove = e => {
          if (gesture?.pointer !== e.pointerId) return;
          gesture.pairs[gesture.index] = values(position(e));
          gesture.moved = true;
          draw();
        };
        // Writes the sorted pairs back to the text file.
        canvas.onpointerup = e => {
          if (gesture?.pointer !== e.pointerId) return;
          const {pairs, added, moved} = gesture;
          gesture = null;
          if (added || moved) write(pairs.sort((a, b) => a[0] - b[0]));
        };
        canvas.onlostpointercapture = () => { gesture = null; draw(); };
        holder.append(el('div', {}, el('h3', {text: 'Interval map (map, −96 to 96 semitones on each axis)'}), canvas,
          el('p', {class: 'subtle', text: 'Input left to right, output bottom to top. Click to add, drag to move, or Option-click to remove a point. CDP mirrors around the nearest map entry.'}),
          el('div', {class: 'controls'},
            el('button', {text: 'No map', onclick: () => write([])}),
            el('button', {text: 'Mirror', onclick: () => file().setText(mirror)}))));
        new ResizeObserver(draw).observe(canvas);
      },
      update() {
        const load = $('loadDataText-map');
        load.parentElement.firstChild.textContent = 'Load map file';
        draw();
      }
    };
  };

  R.contour('invert', {
    dataPanel: 'editor',
    intro: 'Invert the contour around its mean pitch, or supply a mean pitch. Add an interval map to change how individual intervals invert.',
    params: [
      {id: 'use_mean', native: '-m', type: 'switch', desc: 'Set the mean pitch', init: false},
      {id: 'meanpch', native: 'meanpch', flag: '-m', type: 'curve', desc: 'Mean pitch', unit: 'MIDI', range: R.midiRange,
        init: 60, view: [36, 84], pitch: 'midi', glissando: true, rollTransitions: true, activeWhen: s => s.use_mean},
      {id: 'bot', native: 'bot', flag: '-b', type: 'number', desc: 'Bottom pitch', unit: 'MIDI', range: R.midiRange,
        init: 0, omitWhen: s => s.bot === 0},
      {id: 'top', native: 'top', flag: '-t', type: 'number', desc: 'Top pitch', unit: 'MIDI', range: R.midiRange,
        init: 127, omitWhen: s => s.top === 127}
    ],
    argv: ['@module:map', 'meanpch', 'bot', 'top'],
    modules: [{use: 'invertIntervalMap'},
      {use: 'textFile', key: 'map', file: '/map.txt', label: 'Interval pairs (map, input and output in −96 to 96 semitones)',
        init: '0', inline: text => unmapped(text) ? '0' : null, loadFromPanel: true,
        check: text => readMap(text) === null ? 'Enter input and output intervals in semitone pairs from −96 to 96, or choose No map.' : ''}],
    readout: (s, ctx) => '/meanpch.txt' in ctx.command().tables ?
      'CDP does not follow the mean-pitch curve. Use a fixed mean pitch for a predictable inversion.' : '',
    errorHint: (s, ctx, error) => /mean values in brkpntfile/.test(error) && '/meanpch.txt' in ctx.command().tables && '/map.txt' in ctx.command().tables ?
      ' (try a fixed mean pitch when combining a map and pitch limits.)' : '',
    notes: [
      {id: 'REPITCH-007', text: 'Engine. With a map and a mean-pitch curve, CDP validates pitch limits using the curve’s time column and the number of interval pairs. It can reject a valid limit. A fixed mean pitch avoids this check on the curve.'},
      {id: 'REPITCH-008', text: 'Engine. INVERT captures the mean pitch before reading the table and does not update it from the breakpoint values. In a pitch-file render, a moving mean can collapse the traced pitches to the engine minimum (10 Hz). The page sends the curve as entered and warns to use a fixed mean.'}
    ]
  }, {mean: 'meanpch', meanOn: c => c.state.use_mean,
    bounds: [{id: 'bot', label: 'Bottom', colour: '#8ec1ae'}, {id: 'top', label: 'Top', colour: '#8ec1ae'}],
    help: 'Drag the top or bottom line to set a MIDI limit. Blue: the supplied mean pitch. Gold: the rendered inversion.'});
})();
