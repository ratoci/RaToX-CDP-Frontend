// REPITCH VOWELS · definition for cdp-lib
// CDP: repitch vowels infile outfile vowel-data halfwidth curve pk_range fweight foffset
// No modes (get_maxmode P_VOWELS = 0). vowel-data: one vowel, or a text file of time/vowel pairs, times from 0 and
// increasing (get_the_vowels, cdp2k/tklib3.c; a first time above 0 is moved to 0 with a warning). CDP glides the formants
// linearly from one timepoint to the next (generate_vowels, repitch/repitch.c). get_vowel accepts 20 names: the 15 of the
// usage text and oo, oa, m, r, th (include/vowels.h). halfwidth 0.01–10, curve 0.1–10, pk_range 0–1 (fixed); fweight and
// foffset 0–1, time-varying (tklib1.c P_VOWELS; parstruct.c "dddDD").
(() => {
  const R = REPITCH, S = SPECTRAL, {el, surface, line, fmt, clamp} = CDP.util;
  const VOWELS = [['ee', 'heat'], ['i', 'hit'], ['ai', 'hate'], ['aii', 'Scottish e'], ['e', 'pet'], ['a', 'pat'], ['ar', 'heart'],
    ['o', 'hot'], ['or', 'taught'], ['u', 'hood'], ['uu', 'Scottish you'], ['ui', 'Scottish could'], ['x', 'herb (neutral)'],
    ['xx', 'Southern English hub'], ['n', 'mean, can, done'], ['oo', 'not in the usage text'], ['oa', 'not in the usage text'],
    ['m', 'not in the usage text'], ['r', '“r” on the neutral vowel'], ['th', 'not in the usage text']];
  const NAMES = VOWELS.map(v => v[0]);
  // Reads the vowel text: one vowel or 'time vowel' pairs.
  const parse = text => {
    const words = text.split(/\r?\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).join(' ').split(/\s+/).filter(Boolean);
    if (words.length === 1) return {single: words[0], rows: [[0, words[0]]]};
    const rows = []; for (let i = 0; i + 1 < words.length; i += 2) rows.push([Number(words[i]), words[i + 1]]);
    return {rows, odd: words.length % 2 === 1};
  };
  const write = rows => rows.map(([t, v]) => fmt(t, 4) + ' ' + v).join('\n') + '\n';

  // ---- MODULE: Vowel lane (REPITCH VOWELS, process-specific). Timepoints with a vowel on the pitch file's time axis,
  // kept in sync with the vowel-data text (module 'vowels'). Click an empty place to add a timepoint with the chosen
  // vowel, drag a timepoint to move it, click one to select it, then pick a vowel to change it; Option-click removes it.
  // The first timepoint stays at 0. Between timepoints the bar shades from one vowel to the next: CDP glides the formants.
  CDP.modules.vowelLane = ctx => {
    let canvas, pick, sel = -1, drag = null;
    const text = () => ctx.module('vowels');
    const D = () => ctx.source?.d || Math.max(1, ...rows().map(([t]) => t + .5));   // no source yet: fit the timepoints
    const rows = () => { const p = parse(text()?.text() || ''); return p.rows.filter(([t, v]) => Number.isFinite(t) && NAMES.includes(v)); };
    const set = r => { r.sort((a, b) => a[0] - b[0]); text().setText(r.length === 1 && r[0][0] === 0 ? r[0][1] + '\n' : write(r)); };
    function draw() {
      const g = canvas && surface(canvas); if (!g) return;
      const {ctx: c, w, h} = g, r = rows(), x = t => t / D() * w;
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '12px ui-monospace,monospace';
      r.forEach(([t, v], i) => {
        const x0 = x(t), x1 = i + 1 < r.length ? x(r[i + 1][0]) : w;
        const grad = c.createLinearGradient(x0, 0, x1, 0); grad.addColorStop(0, '#2f5d63'); grad.addColorStop(1, i + 1 < r.length ? '#5b4a7a' : '#2f5d63');
        c.fillStyle = grad; c.fillRect(x0, 10, x1 - x0, h - 20);
        line(c, x0, 0, x0, h, i === sel ? '#ffd27a' : '#c1d4b5');
        c.fillStyle = i === sel ? '#ffd27a' : '#e8f0e0'; c.fillText(v, x0 + 4, h / 2 + 4);
      });
    }
    const near = px => { const b = canvas.getBoundingClientRect(), r = rows(); return r.findIndex(([t]) => Math.abs(t / D() * b.width - px) < 6); };
    return {
      mount(holder) {
        canvas = el('canvas', {class: 'canvas', style: 'width:100%;height:70px', 'aria-label': 'Vowel lane: vowel timepoints on the pitch file time axis'});
        pick = el('select', {id: 'vowelPick', 'aria-label': 'Vowel for new or selected timepoint'}, ...VOWELS.map(([v, w]) => el('option', {value: v, text: v + ' · ' + w})));
        pick.onchange = () => { const r = rows(); if (r[sel]) { r[sel][1] = pick.value; set(r); } };
        // Click adds a vowel, drag moves one, Option-click removes one.
        canvas.onpointerdown = e => {
          const b = canvas.getBoundingClientRect(), px = e.clientX - b.left, i = near(px), r = rows();
          if (i >= 0 && e.altKey) { if (i > 0) { r.splice(i, 1); sel = Math.max(0, i - 1); set(r); } return; }
          if (i >= 0) { sel = i; pick.value = r[i][1]; drag = i > 0 ? i : null; draw(); canvas.setPointerCapture(e.pointerId); return; }
          const t = clamp(px / b.width * D(), 0, D()); r.push([r.length ? t : 0, pick.value]); set(r);
          sel = rows().findIndex(([u]) => Math.abs(u - (r.length > 1 ? t : 0)) < 1e-6); draw();
        };
        // A moved vowel stays between its neighbours.
        canvas.onpointermove = e => {
          if (drag === null) return; const b = canvas.getBoundingClientRect(), r = rows();
          const lo = r[drag - 1][0] + .001, hi = drag + 1 < r.length ? r[drag + 1][0] - .001 : D();
          r[drag][0] = clamp((e.clientX - b.left) / b.width * D(), lo, hi); set(r);
        };
        canvas.onpointerup = () => { drag = null; };
        holder.append(el('div', {}, el('h3', {text: 'Vowel lane (vowel-data)'}), canvas,
          el('div', {class: 'controls'}, el('label', {text: 'Vowel '}, pick),
            el('span', {class: 'subtle', text: 'Click to add a timepoint, drag to move it, Option-click to remove it. CDP glides the formants from one vowel to the next; to hold a vowel, place it twice.'}))));
        new ResizeObserver(draw).observe(canvas);
      },
      update: draw, sourceLoaded: draw
    };
  };

  const result = S.result('Vowel analysis');
  const fixed = (id, desc, range, init, rangeText) => ({id, native: id, type: 'number', desc, range, init, rangeText});
  const varying = (id, desc, init) => ({id, native: id, type: 'curve', desc, range: [0, 1], init, rangeText: '0–1', view: [0, 1]});
  R.process('repitchvowels', 'vowels', {
    sourceFile: R.source, dataPanel: true, ...result, timeline: {sourceClock: true, sectionTitle: 'Pitch-file timeline'},
    intro: 'Make an analysis file whose pitch follows the pitch file, with vowel formants. Place vowels in time on the vowel lane; CDP glides the formants from one vowel to the next. Unpitched windows become noise, silent windows silence. Play the result through PVOC SYNTH.',
    params: [
      fixed('halfwidth', 'Formant half-width, as a fraction of the formant centre frequency', [.01, 10], .25, '0.01–10'),
      fixed('curve', 'Steepness of the formant peaks', [.1, 10], 1, '0.1–10'),
      fixed('pk_range', 'Amplitude range of the formant peaks, as a fraction of the total range', [0, 1], .75, '0–1'),
      varying('fweight', 'Weight of the fundamental', .5),
      varying('foffset', 'Scatter of the harmonics from their true frequencies', 0)
    ],
    argv: ['@module:vowels', 'halfwidth', 'curve', 'pk_range', 'fweight', 'foffset'],
    modules: [
      {use: 'pitchView'},
      {use: 'vowelLane'},
      {use: 'textFile', key: 'vowels', native: 'vowel-data', file: '/vowels.txt', loadFromPanel: true, init: '0 ee\n1 a\n2 o\n',
        label: 'Vowels (vowel-data: one vowel, or time and vowel pairs from time 0: ' + NAMES.join(' ') + ')',
        inline: raw => { const p = parse(raw); return p.single || null; },
        check: (raw, ctx) => {
          const p = parse(raw);
          if (!p.rows.length) return 'Enter a vowel, or time and vowel pairs.';
          if (p.single) return NAMES.includes(p.single) ? '' : '“' + p.single + '” is not a vowel CDP knows.';
          if (p.odd) return 'Enter a time and a vowel for every timepoint.';
          let last = -1;
          for (const [t, v] of p.rows) {
            if (!NAMES.includes(v)) return '“' + v + '” is not a vowel CDP knows.';
            if (!Number.isFinite(t) || t < 0) return 'Vowel times must be numbers from 0.';
            if (t <= last) return 'Vowel times must increase.';
            last = t;
          }
          return '';
        }},
      ...result.modules]
  });
})();
