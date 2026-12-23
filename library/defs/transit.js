// TRANSIT · shared definition for the six TRANSIT pages (simple, filtered, doppler, doplfilt, sequence, list)
// CDP: transit simple   1-5 infile outmixfile focus dur steps max dec [-tthres -dlim -etlim -mmaxdur] [-l]
//      transit filtered 1-5 infile infile2 outmixfile focus dur steps max dec fdec [-t -d -e -m] [-l]
//      transit doppler  1-5 infile1 infile2 [infile3 …] outmixfile focus dur steps max dec [-t -d -e -m] [-l]
//      transit doplfilt 1-5 infil1 infil2 infil3 infil4 [infil5 …] outmixfile focus dur steps max dec fdec [-t -d -e -m] [-l]
//      transit sequence 1-5 infile infile2 infile3 [infile4 …] outmixfile focus dur max dec [-l]
//      transit list     1-5 intextfile outmixfile focus dur max dec [-l]
// Source: CDP8 dev/new/transit.c. Design: archive/working-papers/design-notes/transit-design.md.
// Facts used by the editor (transit.c):
//   The path is a straight line at right angles to the FOCUS direction, at distance 1, cos 22.5°, cos 45°, cos 67.5°
//   or 0 from the centre (modes 1–5; ring radius 1). STEPS events lead from the closest point outward, DUR/STEPS apart;
//   CDP mirrors them in time (2·STEPS − 1 events). Pan = direction seen from the centre (pancalc between a speaker
//   pair); level = DEC^n, n steps from the closest point. Output: an 8-channel mixfile, heard through
//   `newmix multichan`. The page computes the same mixfile (transitModel below, a line-by-line port of
//   transit_param_preprocess, get_position, ReorientData, calc_filters, insert_sounds, leftwards and transit()).
// The interface module `transit` (process-specific) holds the top view (path, beads, drag = focus and mode), the
// five mode drawings, the level and time view, the sources by role (loaded, or made with CDP's own modify speed and
// filter lohi) and the mixfile preview. Render = optional preparation steps, transit, newmix (custom worker job).
(() => {
  const {el, clamp, fmt, cdpNumber, surface, parseWave, download} = CDP.util;
  const PI = Math.PI, DIST = [1, Math.cos(PI / 8), Math.cos(PI / 4), Math.cos(3 * PI / 8), 0];
  const MODE_NAMES = ['Glancing', 'Edgewise', 'Crossing', 'Close', 'Central'];
  const SEQ = cmd => cmd === 'sequence' || cmd === 'list';
  const FILT = cmd => cmd === 'filtered' || cmd === 'doplfilt';
  const DOPL = cmd => cmd === 'doppler' || cmd === 'doplfilt';

  // ---------------------------------------------------------------- the event list and the mixfile (transit.c)
  // p: {focus, dur, steps, maxa, dec, fdec, thresh, declim, minlev, maxdur, left}; names: input files in CDP order.
  // Checked against cdp-wasm 0.7.0 on 1,494 random settings of all six commands and five modes (numbers within 1e-6).
  function transitModel(cmd, mode, p, names) {
    const DEG22 = PI / 8, DEG45 = PI / 4, DEG67 = 3 * PI / 8, DEG90 = PI / 2, DEG135 = 3 * PI / 4, ROOT2 = Math.SQRT2, MIN = 0.000016;
    const M = mode - 1, GLANCING = 0, EDGEWISE = 1, CROSSING = 2, CLOSE = 3, CENTRAL = 4;
    const seq = SEQ(cmd), filt = FILT(cmd), infilecnt = names.length, ext = !seq && p.thresh > 0;
    let focus = p.focus, ifocus;
    if (M % 2 === 0) { ifocus = Math.round(focus); focus = ifocus; }
    else { ifocus = Math.round(focus * 2); focus = ifocus / 2; if (focus <= 0) focus += 8; else if (focus > 8) focus -= 8; }
    const maxa = M !== CENTRAL ? p.maxa * PI / 180 : p.maxa;
    const stepcnt = seq ? Math.floor(infilecnt / 2) + 1 : p.steps;
    const steplen = M === CENTRAL ? maxa / stepcnt : Math.tan(maxa) * [1, Math.cos(DEG22), Math.cos(DEG45), Math.cos(DEG67)][M] / stepcnt;
    const timestep = p.dur / stepcnt;
    let cnt = stepcnt;   // the array size CDP allocates: a first pass with the same rules
    if (ext) {
      let inx = 0, atend = 0, dur = timestep, lev = 1, dec = p.dec; cnt = 1;
      while (dur < p.maxdur) {
        lev *= dec;
        if (inx && lev < p.minlev) break;
        if (inx || lev < p.thresh) { if (!atend) { const nd = dec + (1 - dec) / 2; if (nd >= p.declim) atend = 1; else dec = nd; } inx = 1; }
        dur += timestep; cnt++;
      }
    }
    const ringsize = cnt * 2 + 4;
    const pos = [], time = [], level = [], spkr = [], snd = [], bal = [];
    let skip006 = false, dec = p.dec, inx = 0, atend = 0, now = 0, lev = 1, second = 0, third = 0, dist = 0, q1 = 0, q2 = 0, s1 = 0, s2 = 0;
    time[0] = 0; level[0] = 1;
    const wrap = s => s > 8 ? s - 8 : s <= 0 ? s + 8 : s;
    switch (M) {
      case GLANCING: dist = 1; q1 = DEG45; q2 = DEG45; s1 = ifocus; s2 = wrap(s1 + 1); pos[0] = 0; break;
      case EDGEWISE: dist = Math.cos(DEG22); q1 = DEG22; q2 = DEG67; s1 = Math.floor(focus); s2 = wrap(s1 + 1); pos[0] = .5; break;
      case CROSSING: dist = Math.cos(DEG45); q1 = DEG45; q2 = DEG45; s1 = wrap(ifocus - 1); s2 = wrap(s1 + 2); pos[0] = .5; break;
      case CLOSE: dist = Math.cos(DEG67); q1 = DEG67; q2 = DEG45; s1 = wrap(Math.floor(focus) - 1); s2 = wrap(s1 + 3); pos[0] = .5; break;
      default: dist = 0; s1 = wrap(ifocus - 2); s2 = wrap(s1 + 4); pos[0] = .5;
    }
    spkr[0] = s1; spkr[1] = s2;
    const next = () => { s1 = s2; if (s1 > 8) s1 -= 8; if (++s2 > 8) s2 -= 8; };
    // Position of event n on the path of this mode, in speaker steps.
    function getPos(n) {
      let a, tp;
      switch (M) {
        case GLANCING:
          a = Math.atan(steplen * n / dist);
          if (a <= q1) tp = a / DEG45; else { if (!second) { next(); second = 1; } tp = (a - q1) / DEG45; }
          break;
        case EDGEWISE:
          a = Math.atan(steplen * n / dist);
          if (a <= q1) tp = (a + q1) / DEG45;
          else if (a <= q2) { if (!second) { next(); second = 1; } tp = (a - q1) / DEG45; }
          else { if (!third) { if (!second) skip006 = true; if (++s1 > 8) s1 -= 8; if (++s2 > 8) s2 -= 8; third = 1; } tp = (a - q2) / DEG45; }   // TRANSIT-006
          break;
        case CROSSING:
          a = Math.atan(steplen * n / dist);
          if (a <= q1) tp = (a + q1) / DEG90; else { if (!second) { next(); second = 1; } tp = (a - q1) / DEG45; }
          break;
        case CLOSE:
          a = Math.atan(steplen * n / dist);
          if (a <= q1) tp = (a + q1) / DEG135; else { if (!second) { next(); second = 1; } tp = (a - q1) / DEG45; }
          break;
        default:   // CENTRAL: the position is the distance travelled (TRANSIT-001)
          dist += steplen;
          if (dist > 1) { s1 = s2; tp = 1; } else tp = dist;
      }
      if (tp > 1) throw Error('CDP stops: position calculation error.');
      return tp;
    }
    let n = 1, m = 2;
    for (; n < stepcnt; n++, m += 2) {
      pos[n] = getPos(n); spkr[m] = s1; spkr[m + 1] = s2;
      now += timestep; lev *= dec; level[n] = lev; time[n] = now;
      if (ext) {
        if (inx || lev < p.thresh) { if (!atend) { const nd = dec + (1 - dec) / 2; if (nd >= p.declim) atend = 1; else dec = nd; } inx = 1; }
        if (inx && lev < p.minlev) break;
      }
    }
    if (ext) {
      while (now < p.maxdur) {
        lev *= dec;
        if (inx && lev < p.minlev) break;
        pos[n] = getPos(n); spkr[m] = s1; spkr[m + 1] = s2;
        now += timestep; level[n] = lev; time[n] = now; n++; m += 2;
      }
    }
    let itemcnt = n;
    const total = itemcnt * 2 - 1;   // ReorientData: mirror the receding events into the approach
    if (total > ringsize) throw Error('CDP stops: “Error in calculating array sizes”. Change the tail settings.');
    for (let k = total - 1, i = itemcnt - 1; i >= 0; i--, k--) { pos[k] = pos[i]; level[k] = level[i]; time[k] = time[i]; }
    for (let k = itemcnt - 2, i = itemcnt; k >= 0; k--, i++) { pos[k] = pos[i]; level[k] = level[i]; time[k] = -time[i]; }
    const off = -time[0];
    for (let i = 0; i < total; i++) time[i] = Math.max(0, time[i] + off);
    for (let k = total - 1, i = itemcnt - 1; i >= 0; i--, k--) { spkr[k * 2] = spkr[i * 2]; spkr[k * 2 + 1] = spkr[i * 2 + 1]; }
    if (M === CENTRAL) {
      for (let k = itemcnt - 2, i = itemcnt; k >= 0; k--, i++) {
        const kk = k * 2, nn = i * 2;
        if (spkr[nn] !== spkr[nn + 1]) { spkr[kk] = spkr[nn + 1]; spkr[kk + 1] = spkr[nn]; }
        else { spkr[kk] = spkr[nn] - 4; if (spkr[kk] <= 0) spkr[kk] += 8; spkr[kk + 1] = spkr[kk]; }
      }
    } else {
      const atSpk = M % 2 === 0;
      // Speaker number mirrored about the focus, for the approach half of the path.
      const mirror = (v, secondOfPair) => {
        let r;
        if (atSpk) { let d = v - ifocus; if (secondOfPair ? d > 0 : d > 4) d -= 8; r = ifocus - d; }
        else { let d = v - focus; if (d > 4) d -= 8; const t = focus - d; r = t > 0 ? Math.round(t) : -Math.round(-t); }
        return r > 8 ? r - 8 : r < 1 ? r + 8 : r;
      };
      for (let k = itemcnt - 2, i = itemcnt; k >= 0; k--, i++) { spkr[k * 2] = mirror(spkr[i * 2], false); spkr[k * 2 + 1] = mirror(spkr[i * 2 + 1], true); }
    }
    itemcnt = total;
    const centre = Math.floor(itemcnt / 2);
    if (filt) {   // calc_filters: share of the unfiltered sound per event
      let exclude = 0;
      if (cmd === 'doplfilt') { exclude = infilecnt - 4; if (exclude > 0) exclude += 2; }
      if (M === GLANCING) {
        let lc = centre, rc = centre;
        if (exclude > 0) { lc = centre - Math.floor(exclude / 2); rc = centre + Math.floor(exclude / 2); }
        if (lc < 0) lc = 0; if (rc >= itemcnt) rc = itemcnt - 1;
        for (let i = lc; i <= rc; i++) bal[i] = 1;
        let b = 1; for (let i = rc + 1; i < itemcnt; i++) { b *= p.fdec; bal[i] = b; }
        b = 1; for (let i = lc - 1; i >= 0; i--) { b *= p.fdec; bal[i] = b; }
      } else {
        let mm = centre * 2; const cs = spkr[mm];
        while (spkr[mm] === cs) { mm += 2; if (mm >= itemcnt * 2) break; }
        mm = Math.floor(mm / 2);
        if (exclude > 0) { const xs = exclude - ((mm - centre) * 2 - 1); if (xs > 0) mm = Math.min(itemcnt, mm + xs); }
        let uc = 0, i = centre;
        for (; i <= mm; i++) { bal[i] = 1; uc++; }
        let b = 1; for (; i < itemcnt; i++) { b *= p.fdec; bal[i] = b; }
        i = centre - 1; for (let k = 1; k < uc; k++, i--) bal[i] = 1;
        b = 1; for (; i >= 0; i--) { b *= p.fdec; bal[i] = b; }
      }
    }
    if (DOPL(cmd)) {   // insert_sounds: approach sound, departure sound, in-between sounds around the closest point
      const base = cmd === 'doplfilt' ? 4 : 2, dep = cmd === 'doplfilt' ? 2 : 1, de = infilecnt - base;
      let lc, rc;
      if (de > 0) { lc = centre - Math.floor(de / 2); rc = de % 2 ? centre + Math.floor(de / 2) : centre + de / 2 - 1; }
      else { lc = centre; rc = centre - 1; }
      for (let i = lc, k = 0; i <= rc; i++, k++) if (i >= 0 && i < itemcnt) snd[i] = base + k;
      for (let i = lc - 1; i >= 0; i--) snd[i] = 0;
      for (let i = rc + 1; i < itemcnt; i++) snd[i] = dep;
    } else for (let i = 0; i < itemcnt; i++) snd[i] = seq ? i : 0;
    if (p.left) {   // leftwards: swap the speaker pairs around the centre
      for (let i = centre - 1, j = centre + 1; i >= 0; i--, j++) {
        const a = spkr[i * 2], b = spkr[i * 2 + 1]; spkr[i * 2] = spkr[j * 2]; spkr[i * 2 + 1] = spkr[j * 2 + 1]; spkr[j * 2] = a; spkr[j * 2 + 1] = b;
      }
    }
    // CDP's stereo pan law, extended beyond the speaker pair.
    function pancalc(x) {
      const r = Math.abs(x);
      if (r <= 1) { const rd = ROOT2 / Math.sqrt(1 + r * r), t = (x + 1) / 2; return [(1 - t) * rd, t * rd]; }
      const inv = 1 / ((r * r + 1) / 2);
      return x < 0 ? [inv, 0] : [0, inv];
    }
    const f6 = v => v.toFixed(6), doplbas = cmd === 'doplfilt' ? 4 : cmd === 'filtered' ? 2 : 0;
    const lines = ['8'], events = [];
    for (let i = 0; i < itemcnt; i++) {
      const s = snd[i], tp = pos[i], ls = spkr[i * 2], rs = spkr[i * 2 + 1];
      let L, R;
      if (M === CENTRAL && Math.abs(tp) >= 1) [L, R] = (tp >= 1) !== !!p.left ? [0, 1] : [1, 0];
      else [L, R] = pancalc(tp * 2 - 1);
      const hasF = cmd === 'filtered' || (cmd === 'doplfilt' && s < doplbas), b = hasF ? bal[i] : 1;
      const ev = {i, t: time[i], level: level[i], pos: tp, l: ls, r: rs, snd: s, bal: hasF ? b : null, parts: [], side: Math.sign(i - centre)};
      // Writes one mixfile line; a side below the minimum level is left out.
      const line = (sn, lg, rg) => {
        if (!(lg > MIN || rg > MIN)) return;
        let t = names[sn] + ' ' + f6(time[i]);
        if (lg > MIN) t += ' 1 1:' + ls + ' ' + f6(lg);
        if (rg > MIN) t += ' 1:' + rs + ' ' + f6(rg);
        lines.push(t); ev.parts.push({snd: sn, lg: lg > MIN ? lg : 0, rg: rg > MIN ? rg : 0, short: !(lg > MIN)});
      };
      line(s, L * b * level[i], R * b * level[i]);
      if (hasF) line(s + 1, L * (1 - b) * level[i], R * (1 - b) * level[i]);
      events.push(ev);
    }
    return {events, text: lines.join('\n') + '\n', stepcnt, timestep, steplen, centre, focus, extended: ext, skip006};
  }
  window.TRANSIT_MODEL = transitModel;

  // ---------------------------------------------------------------- engine faults (separate, removable layer)
  // TRANSIT-002: a mixfile line whose left gain is zero is written without the input channel count
  // (“name time 1:spk gain” in place of “name time 1 1:spk gain”); newmix then refuses the whole mixfile.
  // The page adds the missing count before newmix. CDP's own mixfile is kept for download unchanged.
  const ENGINE_FAULTS = {
    'TRANSIT-002': text => text.split('\n').map(l => /^\S+ \S+ \d+:/.test(l) ? l.replace(/^(\S+ \S+) /, '$1 1 ') : l).join('\n'),
    count002: text => text.split('\n').filter(l => /^\S+ \S+ \d+:/.test(l)).length
  };

  // ---------------------------------------------------------------- geometry of the top view
  // Speaker k at (k − 1)·45° clockwise from the front (top of the view).
  const dir = a => [Math.sin(a), -Math.cos(a)];
  const spkAngle = k => (k - 1) * PI / 4;
  const squash = r => r <= 1 ? r : 1 + .8 * (1 - 1 / r);   // far part of the path drawn compressed

  // MODULE: Transit editor. Shared by the six TRANSIT pages: top view of the path, level curve and the extra sounds.
  CDP.modules.transit = function (ctx, opts) {
    const cmd = opts.cmd, S = ctx.state, P = 'tr';
    const q = id => document.getElementById(P + id);
    // sources by role: each extra sound is made by CDP from the source (make) or loaded (file)
    let roles = {far: {make: true, file: null}, dep: {make: true, file: null}, depfar: {make: true, file: null}};
    let shift = -3, pass = 1000, stop = 1500, mids = 1, midsMake = true, midFiles = [];
    let uid = 3, cards = [{kind: 'src', id: 0}, {kind: 'shift', st: 3, id: 1}, {kind: 'shift', st: 7, id: 2}];
    let lastMix = null, lastRepaired = 0, playRaf = 0, playT = null, drag = null, hover = null, msg = '';
    const rr = v => Math.round(v * 1000) / 1000;

    // ---- the input files in CDP order: [{name, role, bytes | null (made by a CDP step), make}]
    function inputs() {
      const src = {name: '/in.wav', role: cmd === 'doppler' || cmd === 'doplfilt' ? 'Approach sound' : 'Source', bytes: ctx.source?.bytes || null};
      const role = (key, name, label, from) => roles[key].make ? {name, role: label, bytes: null, make: key, from} : {name, role: label, bytes: roles[key].file?.bytes || null, file: roles[key].file};
      const midList = () => midsMake ? Array.from({length: mids}, (_, k) => ({name: '/mid' + (k + 1) + '.wav', role: 'In-between ' + (k + 1), bytes: null, make: 'mid', st: rr(shift * (k + 1) / (mids + 1))}))
        : midFiles.map((f, k) => ({name: '/mid' + (k + 1) + '.wav', role: 'In-between ' + (k + 1), bytes: f.bytes, file: f}));
      switch (cmd) {
        case 'simple': return [src];
        case 'filtered': return [src, role('far', '/far.wav', 'Filtered copy', '/in.wav')];
        case 'doppler': return [src, role('dep', '/dep.wav', 'Departure sound'), ...midList()];
        case 'doplfilt': return [src, role('far', '/far.wav', 'Approach, filtered', '/in.wav'), role('dep', '/dep.wav', 'Departure sound'), role('depfar', '/depfar.wav', 'Departure, filtered', '/dep.wav'), ...midList()];
        default: return cards.map((c, i) => c.kind === 'src' ? {...src, role: 'Card ' + (i + 1) + ' · source'}
          : c.kind === 'shift' ? {name: '/t' + c.id + '.wav', role: 'Card ' + (i + 1) + ' · source ' + (c.st > 0 ? '+' : '') + c.st + ' st', bytes: null, make: 'card', st: c.st}
          : {name: '/c' + c.id + '.wav', role: 'Card ' + (i + 1) + ' · ' + c.file.name, bytes: c.file.bytes, file: c.file});
      }
    }
    const names = () => inputs().map(f => f.name);
    // preparation steps: real CDP commands, run before transit
    function prepSteps() {
      const steps = [], lohi = (from, out) => ({prog: 'filter', argv: ['lohi', '1', from, out, '-60', cdpNumber(pass), cdpNumber(stop)], out});
      const speed = (out, st) => ({prog: 'modify', argv: ['speed', '2', '/in.wav', out, cdpNumber(st)], out});
      for (const f of inputs()) {
        if (f.make === 'dep') steps.push(speed('/dep.wav', shift));
        if (f.make === 'mid' || f.make === 'card') steps.push(speed(f.name, f.st));
      }
      for (const f of inputs()) if (f.make === 'far' || f.make === 'depfar') steps.push(lohi(f.from, f.name));
      return steps;
    }
    // what the model needs from the settings
    function params() {
      const m = ctx.mode;
      return {focus: m % 2 ? S.focus : S.focush, dur: S.dur, steps: S.steps, maxa: m < 5 ? S.maxa : S.maxd, dec: S.dec, fdec: S.fdec,
        thresh: S.tail ? S.thresh : 0, declim: S.tail ? S.declim : 0, minlev: S.tail ? S.minlev : 0, maxdur: S.tail ? S.maxdur : 0, left: !!S.left};
    }
    let cache = {key: '', r: null, err: ''};
    // The predicted mixfile; computed again only when an input has changed.
    function model() {
      const p = params(), key = JSON.stringify([ctx.mode, p, names()]);
      if (cache.key !== key) {
        cache.key = key;
        try { cache.r = transitModel(cmd, ctx.mode, p, names()); cache.err = ''; } catch (e) { cache.r = null; cache.err = e.message; }
      }
      return cache;
    }
    // ---- sound colours by role
    function colour(s, a = 1) {
      const n = names().length;
      if (SEQ(cmd)) return 'hsla(' + [190, 30, 120, 290, 55, 340, 170, 260, 90, 10][s % 10] + ',70%,62%,' + a + ')';
      if (cmd === 'filtered') return s ? 'hsla(215,25%,55%,' + a + ')' : 'hsla(175,55%,62%,' + a + ')';
      const base = cmd === 'doplfilt' ? 4 : 2;
      if (s >= base) { const k = (s - base + 1) / (n - base + 1); return 'hsla(' + Math.round(175 - 145 * k) + ',65%,62%,' + a + ')'; }
      if (cmd === 'doppler') return s ? 'hsla(30,80%,62%,' + a + ')' : 'hsla(175,55%,62%,' + a + ')';
      return ['hsla(175,55%,62%,', 'hsla(195,25%,52%,', 'hsla(30,80%,62%,', 'hsla(30,25%,52%,'][s] + a + ')';
    }
    // heard direction of an event: gain-weighted sum of its speaker directions
    function heard(ev) {
      let x = 0, y = 0;
      for (const p of ev.parts) { const [ax, ay] = dir(spkAngle(ev.l)), [bx, by] = dir(spkAngle(ev.r)); x += p.lg * ax + p.rg * bx; y += p.lg * ay + p.rg * by; }
      return Math.atan2(x, -y);
    }
    // geometric distance of event i from the centre (ring radius 1)
    function radius(r, ev) {
      const m = ctx.mode, n = Math.abs(ev.i - r.centre), along = r.steplen * n;
      return m === 5 ? along : Math.hypot(DIST[m - 1], along);
    }
    const gain = ev => ev.parts.reduce((s, p) => s + p.lg + p.rg, 0);

    // ---- drawing: top view
    function drawTop() {
      const s = surface(q('top')); if (!s) return; const {ctx: c, w, h} = s, {r} = model();
      const R = Math.min(w, h) * .3, cx = w / 2, cy = h / 2, P2 = ([x, y], k = 1) => [cx + x * R * k, cy + y * R * k];
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#3b5a5d'; c.setLineDash([3, 4]); c.beginPath(); c.arc(cx, cy, R, 0, 2 * PI); c.stroke(); c.setLineDash([]);
      c.font = '12px ui-monospace,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let k = 1; k <= 8; k++) { const [x, y] = P2(dir(spkAngle(k))); c.fillStyle = '#d8e2dc'; c.beginPath(); c.arc(x, y, 7, 0, 2 * PI); c.fill(); c.fillStyle = '#172e31'; c.fillText(k, x, y + .5); }
      const m = ctx.mode, fp = params().focus, phi = (fp - 1) * PI / 4, d = DIST[m - 1], C = dir(phi), sign = S.left ? -1 : 1, T = dir(phi + sign * PI / 2);
      // legal closest points while dragging
      if (drag?.top) for (let mm = 1; mm <= 4; mm++) for (let k = 0; k < 8; k++) { const f = 1 + k + (mm % 2 ? 0 : .5), [x, y] = P2(dir((f - 1) * PI / 4), DIST[mm - 1]); c.strokeStyle = '#5f8580'; c.beginPath(); c.arc(x, y, 4, 0, 2 * PI); c.stroke(); }
      // the path: sampled, far part compressed
      c.strokeStyle = '#e9d8a6'; c.lineWidth = 2; c.beginPath();
      for (let u = -40; u <= 40; u += .05) { const x = C[0] * d + T[0] * u, y = C[1] * d + T[1] * u, rad = Math.hypot(x, y), k = rad ? squash(rad) / rad : 1, [X, Y] = P2([x, y], k); u === -40 ? c.moveTo(X, Y) : c.lineTo(X, Y); }
      c.stroke(); c.lineWidth = 1;
      // arrow at the leaving end
      { const u = 2.2, x = C[0] * d + T[0] * u, y = C[1] * d + T[1] * u, rad = Math.hypot(x, y), [X, Y] = P2([x, y], squash(rad) / rad), a = Math.atan2(T[1], T[0]);
        c.fillStyle = '#e9d8a6'; c.beginPath(); c.moveTo(X + 9 * Math.cos(a), Y + 9 * Math.sin(a)); c.lineTo(X + 7 * Math.cos(a + 2.4), Y + 7 * Math.sin(a + 2.4)); c.lineTo(X + 7 * Math.cos(a - 2.4), Y + 7 * Math.sin(a - 2.4)); c.fill(); }
      // closest point handle
      { const [x, y] = P2(C, d); c.strokeStyle = '#e9d8a6'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, 2 * PI); c.stroke(); c.lineWidth = 1; }
      if (!r) return;
      const now = activeEvent(r), maxG = Math.max(...r.events.map(gain), 1e-9);
      for (const ev of r.events) {
        const g = gain(ev); if (!(g > 0)) continue;
        const rad = squash(radius(r, ev)), a = heard(ev), [x, y] = P2(dir(a), rad), size = 2.5 + 7 * Math.sqrt(g / maxG);
        c.fillStyle = colour(ev.snd, now && now !== ev ? .45 : 1); c.beginPath(); c.arc(x, y, size, 0, 2 * PI); c.fill();
        if (ev.bal !== null && ev.bal < 1) { c.strokeStyle = colour(ev.snd + 1); c.lineWidth = 1 + 3 * (1 - ev.bal); c.stroke(); c.lineWidth = 1; }
        if (ev === now) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, size + 3, 0, 2 * PI); c.stroke(); c.lineWidth = 1; }
      }
      c.fillStyle = '#9fb3ad'; c.textAlign = 'left'; c.textBaseline = 'top';
      c.textBaseline = 'bottom'; c.fillText('mode ' + m + ' · ' + MODE_NAMES[m - 1] + ' · focus ' + fmt(fp, 1) + (S.left ? ' · leftwards' : ''), 8, h - 6);
    }
    // ---- drawing: level and time
    const LT = {l: 34, r: 10, t: 12, b: 22};
    // Scales of the level view.
    function ltScale(r, w, h) {
      const end = Math.max(...r.events.map(e => e.t)) + (srcDur(0) || 0), T = Math.max(end, 1e-3);
      return {x: t => LT.l + t / T * (w - LT.l - LT.r), y: v => h - LT.b - v * (h - LT.t - LT.b), t: x => (x - LT.l) / (w - LT.l - LT.r) * T, v: y => (h - LT.b - y) / (h - LT.t - LT.b), T};
    }
    // Level view: the level of each event, with draggable limits.
    function drawLevel() {
      const s = surface(q('level')); if (!s) return; const {ctx: c, w, h} = s, {r, err} = model();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (!r) { c.fillStyle = '#f0a35e'; c.font = '13px system-ui'; c.fillText(err, 12, 24); return; }
      const sc = ltScale(r, w, h), ct = r.events[r.centre].t;
      c.strokeStyle = '#2f4a4d'; c.fillStyle = '#9fb3ad'; c.font = '11px ui-monospace,monospace';
      for (const v of [0, .5, 1]) { c.beginPath(); c.moveTo(LT.l, sc.y(v)); c.lineTo(w - LT.r, sc.y(v)); c.stroke(); c.fillText(v, 4, sc.y(v) + 4); }
      const step = sc.T > 60 ? 10 : sc.T > 20 ? 5 : sc.T > 8 ? 2 : 1;
      for (let t = 0; t <= sc.T; t += step) c.fillText(t + ' s', sc.x(t) - 8, h - 6);
      // tail shading
      const outer = r.timestep * (r.stepcnt - 1);
      if (r.extended) { c.fillStyle = 'rgba(233,216,166,.07)'; c.fillRect(LT.l, LT.t, Math.max(0, sc.x(ct - outer) - LT.l), h - LT.t - LT.b); c.fillRect(sc.x(ct + outer), LT.t, w - LT.r - sc.x(ct + outer), h - LT.t - LT.b); }
      const vline = (t, ink, dash) => { c.strokeStyle = ink; c.setLineDash(dash || []); c.beginPath(); c.moveTo(sc.x(t), LT.t); c.lineTo(sc.x(t), h - LT.b); c.stroke(); c.setLineDash([]); };
      const hline = (v, ink, label) => { c.strokeStyle = ink; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(LT.l, sc.y(v)); c.lineTo(w - LT.r, sc.y(v)); c.stroke(); c.setLineDash([]); c.fillStyle = ink; c.fillText(label, w - LT.r - 70, sc.y(v) - 4); };
      vline(ct, '#e9d8a6', [2, 3]);
      vline(ct + S.dur * (r.stepcnt - 1) / r.stepcnt, '#7fd1c4', [6, 4]); vline(ct - S.dur * (r.stepcnt - 1) / r.stepcnt, '#7fd1c4', [6, 4]);
      if (S.tail && !SEQ(cmd)) { hline(S.thresh, '#f0a35e', 'THRESH'); hline(S.minlev, '#c97b84', 'TLIM'); vline(Math.min(sc.T, ct + S.maxdur), '#c97b84', [6, 4]); }
      const now = activeEvent(r);
      for (const ev of r.events) {
        const x = sc.x(ev.t), y = sc.y(ev.level);
        c.strokeStyle = colour(ev.snd, .5); c.beginPath(); c.moveTo(x, sc.y(0)); c.lineTo(x, y); c.stroke();
        if (ev.bal !== null) { c.strokeStyle = colour(ev.snd + 1); c.lineWidth = 3; c.beginPath(); c.moveTo(x, sc.y(0)); c.lineTo(x, sc.y(ev.level * (1 - ev.bal))); c.stroke(); c.lineWidth = 1; }
        c.fillStyle = colour(ev.snd); c.beginPath(); c.arc(x, y, ev === now ? 6 : 4, 0, 2 * PI); c.fill();
      }
      // DEC handle on the first event after the closest point
      const d1 = r.events[r.centre + 1];
      if (d1) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(sc.x(d1.t) - 6, sc.y(d1.level) - 6, 12, 12); c.lineWidth = 1; c.fillStyle = '#fff'; c.fillText('DEC', sc.x(d1.t) + 9, sc.y(d1.level) - 6); }
      if (playT !== null) vline(playT, '#ffffff');
    }
    // Length of sound k; a made sound changes length with its transposition.
    function srcDur(k) {
      const f = inputs()[k]; if (!f) return 0;
      if (f.bytes) return f.file ? f.file.d : ctx.source?.d || 0;
      return (ctx.source?.d || 0) / 2 ** ((f.st ?? (f.make === 'dep' ? shift : 0)) / 12);
    }
    // The event that is playing now.
    function activeEvent(r) {
      if (playT === null) return null;
      let best = null; for (const ev of r.events) if (ev.t <= playT + 1e-9 && (!best || ev.t >= best.t)) best = ev;
      return best && playT < best.t + srcDur(best.snd) ? best : null;
    }
    function redraw() { drawTop(); drawLevel(); summary(); }

    // ---- interaction: top view (turn = focus, in/out = mode)
    function setMode(m) {
      if (m === ctx.mode) return;
      const old = ctx.mode, f = old % 2 ? S.focus : S.focush;
      if (m % 2) S.focus = clamp(Math.floor(f), 1, 8); else S.focush = f + .5 > 8.5 ? 1.5 : f + .5;
      if (m < 5 && old === 5) S.maxa = Math.max(S.maxa ?? 85, [22.5, 22.5, 45, 67.5][m - 1]);
      if (m === 3 && S.maxa < 45) S.maxa = 45; if (m === 4 && S.maxa < 67.5) S.maxa = 67.5;
      ctx.setMode(m);
    }
    // Pointer on the top view: choose a path and its focus.
    function wireTop(cv) {
      const at = e => { const b = cv.getBoundingClientRect(), R = Math.min(b.width, b.height) * .3; return [(e.clientX - b.left - b.width / 2) / R, (e.clientY - b.top - b.height / 2) / R]; };
      // The path (mode) and focus nearest to the pointer.
      const pick = ([x, y]) => {
        const rad = Math.hypot(x, y), ang = Math.atan2(x, -y), f = ((ang / (PI / 4)) % 8 + 8) % 8 + 1;
        if (rad < (DIST[3]) / 2) return {m: 5, f: ((Math.round(f) - 1) % 8) + 1};
        let best = null;
        for (let mm = 1; mm <= 4; mm++) for (let k = 0; k < 8; k++) {
          const ff = 1 + k + (mm % 2 ? 0 : .5), [px, py] = dir((ff - 1) * PI / 4).map(v => v * DIST[mm - 1]), dd = Math.hypot(px - x, py - y);
          if (!best || dd < best.dd) best = {m: mm, f: ff, dd};
        }
        return best;
      };
      // Applies the chosen path and focus.
      const apply = p => {
        if (p.m !== ctx.mode) setMode(p.m);
        if (p.m % 2) S.focus = p.f; else S.focush = p.f;
        ctx.sync(); ctx.markChanged(); ctx.update();
      };
      cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); drag = {top: true}; apply(pick(at(e))); };
      cv.onpointermove = e => { if (drag?.top) apply(pick(at(e))); };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; redraw(); };
    }
    // ---- interaction: level and time (DUR, DEC, THRESH, TLIM, MAXDUR)
    function wireLevel(cv) {
      // What the pointer can drag in the level view.
      const grab = e => {
        const {r} = model(); if (!r) return null;
        const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, sc = ltScale(r, b.width, b.height), ct = r.events[r.centre].t;
        const d1 = r.events[r.centre + 1], edge = S.dur * (r.stepcnt - 1) / r.stepcnt;
        const near = (a, b2) => Math.abs(a - b2) < 8;
        if (d1 && near(x, sc.x(d1.t)) && near(y, sc.y(d1.level))) return {k: 'dec', sc};
        if (S.tail && !SEQ(cmd)) {
          if (near(y, sc.y(S.thresh))) return {k: 'thresh', sc};
          if (near(y, sc.y(S.minlev))) return {k: 'minlev', sc};
          if (near(x, sc.x(ct + S.maxdur))) return {k: 'maxdur', sc, ct};
        }
        if (near(x, sc.x(ct + edge)) || near(x, sc.x(ct - edge))) return {k: 'dur', sc, ct, side: Math.sign(x - sc.x(ct)) || 1, ratio: r.stepcnt / (r.stepcnt - 1)};
        return null;
      };
      cv.onpointerdown = e => { const g = grab(e); if (!g) return; cv.setPointerCapture(e.pointerId); drag = {level: g}; };
      // Drags a level or time limit.
      cv.onpointermove = e => {
        if (!drag?.level) { const g = grab(e); cv.style.cursor = g ? (g.k === 'dec' || g.k === 'thresh' || g.k === 'minlev' ? 'ns-resize' : 'ew-resize') : 'default'; return; }
        const g = drag.level, b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
        if (g.k === 'dec') S.dec = rr(clamp(g.sc.v(y), 0, 1));
        if (g.k === 'thresh') S.thresh = rr(clamp(g.sc.v(y), .001, 1));
        if (g.k === 'minlev') S.minlev = rr(clamp(g.sc.v(y), .001, Math.max(.001, S.thresh - .001)));
        if (g.k === 'maxdur') S.maxdur = rr(Math.max(S.dur + .01, g.sc.t(x) - g.ct));
        if (g.k === 'dur') S.dur = rr(Math.max(minDur(), Math.abs(g.sc.t(x) - g.ct) * g.ratio));
        ctx.sync(); ctx.markChanged(); ctx.update();
      };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    }
    const minDur = () => 2 * (srcDur(0) || 0);

    // ---- playback cursor: only while the result plays, at most 30 frames a second
    function wirePlay() {
      const out = document.getElementById('outAudio'); if (!out || out.dataset.transit) return; out.dataset.transit = '1';
      let last = 0;
      // One animation step, limited to about 30 redraws a second.
      const tick = ts => {
        if (out.paused) { playT = null; redraw(); playRaf = 0; return; }
        if (ts - last > 33) { playT = out.currentTime; drawTop(); drawLevel(); last = ts; }
        playRaf = requestAnimationFrame(tick);
      };
      out.addEventListener('play', () => { if (!playRaf) playRaf = requestAnimationFrame(tick); });
    }

    // ---- the page section
    function modeIcon(m) {
      const d = DIST[m - 1] * 13, pts = Array.from({length: 8}, (_, k) => { const [x, y] = dir(spkAngle(k + 1)); return '<circle cx="' + (20 + 13 * x).toFixed(1) + '" cy="' + (20 + 13 * y).toFixed(1) + '" r="1.6"/>'; }).join('');
      const rot = m % 2 ? 0 : 22.5;
      return '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor">' + pts + '</g><g transform="rotate(' + rot + ' 20 20)"><line x1="1" x2="39" y1="' + (20 - d).toFixed(1) + '" y2="' + (20 - d).toFixed(1) + '" stroke="currentColor" stroke-width="1.6"/><path d="M39 ' + (20 - d).toFixed(1) + 'l-4 -2.5v5z" fill="currentColor"/></g></svg>';
    }
    // HTML of the rows for the extra sounds.
    function rolesHTML() {
      // One extra sound: made from the source by CDP, or loaded.
      const fileBox = (key, label) => '<div class="controls" id="' + P + key + 'Row"><strong style="min-width:11em">' + label + '</strong>' +
        '<label><input type="radio" name="' + P + key + '" value="make" id="' + P + key + 'Make"> <span id="' + P + key + 'MakeText"></span></label>' +
        '<label><input type="radio" name="' + P + key + '" value="file" id="' + P + key + 'Own"> my own file</label>' +
        '<label class="button">Load WAV<input type="file" id="' + P + key + 'File" accept=".wav,audio/wav"></label><span class="subtle" id="' + P + key + 'Read" role="status"></span></div>';
      if (cmd === 'simple') return '';
      let h = '<h3>Sources</h3><div class="controls"><strong style="min-width:11em">' + (DOPL(cmd) ? 'Approach sound' : SEQ(cmd) ? '' : 'Source') + '</strong>' + (SEQ(cmd) ? '' : '<span class="subtle">the loaded source (infile 1)</span>') + '</div>';
      if (FILT(cmd)) h += fileBox('far', cmd === 'doplfilt' ? 'Approach, filtered' : 'Filtered copy (infile 2)');
      if (DOPL(cmd)) h += fileBox('dep', 'Departure sound');
      if (cmd === 'doplfilt') h += fileBox('depfar', 'Departure, filtered');
      if (DOPL(cmd)) h += '<div class="controls"><strong style="min-width:11em">In-between sounds</strong><label><input type="radio" name="' + P + 'mid" id="' + P + 'midMake"> make <input type="number" id="' + P + 'mids" min="0" max="15" step="1" style="width:4em"> transposed copies, evenly between the two pitches</label>' +
        '<label><input type="radio" name="' + P + 'mid" id="' + P + 'midOwn"> my own files</label><label class="button">Load WAVs<input type="file" id="' + P + 'midFiles" accept=".wav,audio/wav" multiple></label><span class="subtle" id="' + P + 'midRead" role="status"></span></div>';
      if (DOPL(cmd) || SEQ(cmd)) h += '<div class="controls" id="' + P + 'shiftRow"><label>' + (SEQ(cmd) ? 'New card: source transposed by' : 'Departure transposition (modify speed 2)') + ' <input type="number" id="' + P + 'shift" min="-96" max="96" step="0.5" style="width:5em"> semitones</label></div>';
      if (FILT(cmd)) h += '<div class="controls"><span class="subtle">Filtered copies are made with</span><label>pass-band <input type="number" id="' + P + 'pass" min="10" step="10" style="width:6em"> Hz</label><label>stop-band <input type="number" id="' + P + 'stop" min="20" step="10" style="width:6em"> Hz</label><span class="subtle">(filter lohi 1, −60 dB)</span></div>';
      if (SEQ(cmd)) h += '<div class="trcards" id="' + P + 'cards"></div><div class="controls"><button id="' + P + 'addShift">Add transposed copy</button><label class="button">Add WAVs<input type="file" id="' + P + 'cardFiles" accept=".wav,audio/wav" multiple></label>' +
        '<span class="subtle">Drag a card to move it. CDP needs an odd number (3 or more); the middle card plays at the closest point.</span></div>';
      return h;
    }
    function mount(holder) {
      const css = el('style', {text: '.transit canvas{background:#172e31}.transit .tr-grid{display:grid;grid-template-columns:minmax(260px,1fr) minmax(300px,1.6fr);gap:10px}@media(max-width:700px){.transit .tr-grid{grid-template-columns:1fr}}' +
        '.transit .trtop{height:340px;cursor:crosshair}.transit .trlevel{height:340px}.transit .trmodes{display:flex;gap:6px;flex-wrap:wrap}.transit .trmodes button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 8px;font-weight:500}' +
        '.transit .trmodes button[aria-pressed=true]{background:var(--ink);color:var(--on-ink)}.transit .trcards{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.transit .trcard{border:1px solid var(--edge);border-radius:4px;padding:5px 8px;background:var(--field);cursor:grab;font-size:13px;display:flex;gap:6px;align-items:center}' +
        '.transit .trcard.mid{outline:2px solid var(--orange)}.transit .trcard i{width:10px;height:10px;border-radius:50%;display:inline-block}.transit pre{max-height:16em;overflow:auto;background:var(--soft);padding:6px;font-size:12px}'});
      holder.append(css, el('div', {class: 'filterbank transit', html:
        '<h3>Path</h3><div class="trmodes" id="' + P + 'modes">' + MODE_NAMES.map((n, i) => '<button data-mode="' + (i + 1) + '" title="Mode ' + (i + 1) + ': ' + n + '">' + modeIcon(i + 1) + '<small>' + (i + 1) + ' ' + n + '</small></button>').join('') + '</div>' +
        '<div class="tr-grid"><div><div class="lanehead"><strong>Top view</strong><small>drag: turning sets FOCUS, in/out picks the mode · far part compressed</small></div><canvas id="' + P + 'top" class="canvas trtop" aria-label="Path past the 8-speaker ring, with the events as beads"></canvas></div>' +
        '<div><div class="lanehead"><strong>Level and time</strong><small>drag DEC, the DUR lines' + (SEQ(cmd) ? '' : ' and, with the longer tail, THRESH, TLIM and MAXDUR') + '</small></div><canvas id="' + P + 'level" class="canvas trlevel" aria-label="Event levels over time"></canvas></div></div>' +
        '<div class="mono readout" id="' + P + 'summary" role="status"></div>' + rolesHTML() +
        '<details id="' + P + 'mixBox"><summary>Mixfile CDP will write (preview)</summary><div class="controls"><button id="' + P + 'saveMix">Download CDP’s mixfile (.mmx)</button><span class="subtle" id="' + P + 'mixMsg" role="status"></span></div><pre id="' + P + 'mix"></pre></details>'}));
      q('modes').onclick = e => { const b = e.target.closest('button[data-mode]'); if (!b) return; setMode(Number(b.dataset.mode)); ctx.sync(); ctx.markChanged(); ctx.update(); };
      wireTop(q('top')); wireLevel(q('level'));
      // Connects one of these rows.
      const wireRole = key => {
        if (!q(key + 'Make')) return;
        q(key + 'Make').onchange = () => { roles[key].make = true; changed(); };
        q(key + 'Own').onchange = () => { roles[key].make = false; changed(); };
        q(key + 'File').onchange = async e => { const f = await readWav(e.target.files[0]); e.target.value = ''; if (f) { roles[key].file = f; roles[key].make = false; } changed(); };
      };
      ['far', 'dep', 'depfar'].forEach(wireRole);
      if (q('midMake')) {
        q('midMake').onchange = () => { midsMake = true; changed(); }; q('midOwn').onchange = () => { midsMake = false; changed(); };
        q('mids').onchange = e => { mids = clamp(Math.round(Number(e.target.value) || 0), 0, 15); midsMake = true; changed(); };
        q('midFiles').onchange = async e => { const list = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true})); midFiles = []; for (const f of list) { const w = await readWav(f); if (w) midFiles.push(w); } e.target.value = ''; midsMake = false; changed(); };
      }
      if (q('shift')) q('shift').onchange = e => { const v = clamp(Number(e.target.value), -96, 96); if (Number.isFinite(v)) shift = v; changed(); };
      if (q('pass')) { q('pass').onchange = e => { pass = Math.max(10, Number(e.target.value) || pass); changed(); }; q('stop').onchange = e => { stop = Math.max(20, Number(e.target.value) || stop); changed(); }; }
      if (q('cards')) {
        q('addShift').onclick = () => { cards.push({kind: 'shift', st: shift, id: uid++}); changed(); };
        q('cardFiles').onchange = async e => { for (const f of [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}))) { const w = await readWav(f); if (w) cards.push({kind: 'file', file: w, id: uid++}); } e.target.value = ''; changed(); };
        wireCards(q('cards'));
      }
      q('saveMix').onclick = () => download('transit-' + cmd + '.mmx', lastMix ?? model().r?.text ?? '', 'text/plain');
      new ResizeObserver(() => redraw()).observe(q('top'));
      wirePlay(); syncRoles();
    }
    // Reads a WAV and reports an error in words.
    async function readWav(f) {
      if (!f) return null;
      try { const bytes = new Uint8Array(await f.arrayBuffer()), w = parseWave(bytes); return {name: f.name, bytes, channels: w.channels, d: w.d, rate: w.rate}; }
      catch (err) { msg = f.name + ': ' + err.message; return null; }
    }
    function changed() { cache.key = ''; syncRoles(); ctx.markChanged(); ctx.update(); }
    // Updates these rows.
    function syncRoles() {
      for (const key of ['far', 'dep', 'depfar']) {
        if (!q(key + 'Make')) continue;
        q(key + 'Make').checked = roles[key].make; q(key + 'Own').checked = !roles[key].make;
        q(key + 'MakeText').textContent = key === 'dep' ? 'make: source transposed by ' + fmt(shift, 2) + ' semitones' : 'make: ' + (key === 'far' ? 'source' : 'departure sound') + ', low-pass filtered';
        const f = roles[key].file; q(key + 'Read').textContent = f ? f.name + ' · ' + fmt(f.d, 3) + ' s' + (f.channels !== 1 ? ' · not mono' : '') : 'no file loaded';
      }
      if (q('midMake')) { q('midMake').checked = midsMake; q('midOwn').checked = !midsMake; q('mids').value = mids; q('midRead').textContent = midFiles.length ? midFiles.map(f => f.name).join(', ') : 'no files loaded'; }
      if (q('shift')) q('shift').value = shift;
      if (q('pass')) { q('pass').value = pass; q('stop').value = stop; }
      if (q('cards')) drawCards();
    }
    // Cards for the ordered sounds of the sequence modes.
    function drawCards() {
      const box = q('cards'), list = inputs(), mid = (list.length - 1) / 2;
      box.replaceChildren(...list.map((f, i) => {
        const c = el('div', {class: 'trcard' + (list.length % 2 && i === mid ? ' mid' : ''), draggable: 'true', 'data-i': String(i), title: list.length % 2 && i === mid ? 'Plays at the closest point' : ''});
        c.append(el('i', {style: 'background:' + colour(i)}), el('span', {text: f.role}));
        if (cards[i].kind === 'shift') { const inp = el('input', {type: 'number', value: String(cards[i].st), step: '0.5', min: '-96', max: '96', style: 'width:4.5em', 'aria-label': 'Transposition of card ' + (i + 1)}); inp.onchange = () => { const v = Number(inp.value); if (Number.isFinite(v)) cards[i].st = clamp(v, -96, 96); changed(); }; c.append(inp, el('span', {class: 'subtle', text: 'st'})); }
        if (cards[i].kind !== 'src') c.append(el('button', {text: '×', title: 'Remove card', onclick: () => { cards.splice(i, 1); changed(); }}));
        return c;
      }));
    }
    // Cards can be reordered by dragging.
    function wireCards(box) {
      let from = null;
      box.ondragstart = e => { from = Number(e.target.closest('.trcard')?.dataset.i); };
      box.ondragover = e => e.preventDefault();
      box.ondrop = e => { e.preventDefault(); const to = Number(e.target.closest('.trcard')?.dataset.i); if (from === null || !Number.isInteger(to) || to === from) return; const [c] = cards.splice(from, 1); cards.splice(to, 0, c); from = null; changed(); };
    }
    // Text about the prediction.
    function summary() {
      const {r, err} = model(), out = q('summary'); if (!out) return;
      if (!r) { out.textContent = err; return; }
      const end = Math.max(...r.events.map(e => e.t)), n002 = ENGINE_FAULTS.count002(r.text);
      out.textContent = r.events.length + ' events · ' + (r.text.split('\n').length - 2) + ' mixfile lines · closest point at ' + fmt(r.events[r.centre].t, 3) + ' s · last event at ' + fmt(end, 3) + ' s' +
        (ctx.mode === 5 && r.events[r.centre + 1]?.l !== r.events[r.centre + 1]?.r ? ' · after the closest point the sound restarts near speaker ' + r.events[r.centre].l : '') +
        (r.skip006 ? ' · the first step passes 67.5°, so CDP pans the outer events one speaker short' : '') +
        (n002 ? ' · ' + n002 + ' line' + (n002 > 1 ? 's' : '') + ' without a channel count, repaired before newmix' : '');
      q('mix').textContent = r.text;
      q('mixMsg').textContent = lastMix === null ? 'Preview computed by the page. After a render, the download is CDP’s own file.' : lastMix === r.text ? 'CDP’s mixfile is identical to the preview.' : 'CDP’s mixfile (from the last render)' + (sameNumbers(lastMix, r.text) ? ' matches the preview within 0.000001.' : ' differs from the preview: settings changed since the render?');
      for (const b of q('modes').children) b.setAttribute('aria-pressed', String(Number(b.dataset.mode) === ctx.mode));
    }
    function sameNumbers(a, b) { const A = a.split(/\s+/), B = b.split(/\s+/); return A.length === B.length && A.every((x, i) => x === B[i] || Math.abs(Number(x) - Number(B[i])) < 2e-6); }
    function update() { if (!q('top')) return; if (cache.key && cache.key !== JSON.stringify([ctx.mode, params(), names()])) lastMix = lastMix; redraw(); }

    function problem() {
      const {err} = model(); if (err) return err;
      const list = inputs();
      if (SEQ(cmd) && (list.length < 3 || list.length % 2 === 0)) return 'CDP needs an odd number of sounds, 3 or more: ' + list.length + ' cards.';
      for (const f of list) {
        if (f.make) continue;
        if (!f.bytes) return f.role + ': load a WAV file, or let the page make it.';
        if (f.file && f.file.channels !== 1) return f.role + ' (' + f.file.name + ') must be mono.';
        if (f.file && ctx.source && f.file.rate !== ctx.source.rate) return f.role + ' (' + f.file.name + ') must have the sample rate of the source (' + ctx.source.rate + ' Hz).';
      }
      if (S.dur < 2 * srcDur(0) - 1e-9) return 'dur must be at least twice the length of the first sound (' + fmt(2 * srcDur(0), 3) + ' s).';
      if (FILT(cmd) && list.some(f => f.make === 'far' || f.make === 'depfar') && !(stop > pass && pass > 0)) return 'For a low-pass copy the stop-band must be above the pass-band.';
      return '';
    }
    // The render job: the made sounds first, then TRANSIT, then the multichannel mix.
    function renderJob() {
      const {argv, tables} = ctx.command(), prep = prepSteps(), list = inputs();
      const inputsOut = {}; for (const f of list) if (f.bytes) inputsOut[f.name] = f.bytes;
      if (!inputsOut['/in.wav'] && ctx.source) inputsOut['/in.wav'] = ctx.source.bytes;   // made sounds start from the source
      const r = model().r, repair = r ? ENGINE_FAULTS.count002(r.text) > 0 : false;
      const text = prep.map(s => s.prog + ' ' + s.argv.join(' ')).concat('transit ' + argv.join(' '), (repair ? '(page adds the missing channel counts)\n' : '') + 'newmix multichan /out.mmx /out.wav').join('\n');
      return {message: {custom: 'transit', argv, tables, inputs: inputsOut, prep, repair}, commandText: text, tables};
    }
    // Keeps the mixfile CDP wrote and the number of repaired lines.
    function rendered(data) {
      if (typeof data.mmx !== 'string') return;
      lastMix = data.mmx; lastRepaired = data.repaired || 0; summary();
    }
    // list: CDP reads the names from a text file in place of the sound arguments
    function transform(c) {
      if (cmd !== 'list') return c;
      const n = names().length, argv = [...c.argv.slice(0, 2), '/list.txt', ...c.argv.slice(2 + n)];
      return {...c, argv, tables: {...c.tables, '/list.txt': names().join('\n') + '\n'}};
    }
    const save = () => ({transit: {roles: Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, {make: v.make}])), shift, pass, stop, mids, midsMake, cards: cards.filter(c => c.kind !== 'file').map(c => ({...c}))}});
    function restore(p) {
      const t = p.transit; if (!t) return;
      for (const k of Object.keys(roles)) if (t.roles?.[k]) roles[k].make = !!t.roles[k].make;
      if (Number.isFinite(t.shift)) shift = t.shift; if (Number.isFinite(t.pass)) pass = t.pass; if (Number.isFinite(t.stop)) stop = t.stop;
      if (Number.isInteger(t.mids)) mids = clamp(t.mids, 0, 15); if (typeof t.midsMake === 'boolean') midsMake = t.midsMake;
      if (Array.isArray(t.cards) && t.cards.length) { cards = t.cards.map(c => ({...c})); uid = Math.max(...cards.map(c => c.id)) + 1; }
      cache.key = ''; lastMix = null; if (q('top')) syncRoles();
    }
    return {mount, update, problem, inputFiles: () => Object.fromEntries(inputs().map(f => [f.name, f.bytes])), renderJob, rendered, save, restore, transform,
      get model() { return model().r; }, get names() { return names(); }, get prep() { return prepSteps(); }, faults: ENGINE_FAULTS};
  };

  // ---------------------------------------------------------------- the six pages
  const MODES = ['Glancing: the path touches the ring at the FOCUS speaker', 'Edgewise: the path passes just inside the ring, between two speakers',
    'Crossing: the path cuts across the ring at half the distance', 'Close: the path passes near the centre, between two speakers', 'Central: the path goes through the centre'];
  const INTRO = {
    simple: 'Repetitions of a mono sound travel along a straight path past an 8-speaker ring: they come in from far away, pass closest to the listener, and leave on the other side. The output is a mixfile; the page plays it through CDP’s newmix.',
    filtered: 'As TRANSIT SIMPLE, with a filtered copy of the sound mixed in more and more as the sound moves away, to suggest distance. The page can make the filtered copy with CDP’s filter lohi.',
    doppler: 'As TRANSIT SIMPLE, but the sound changes to a second, transposed sound after the closest point (a doppler shift). In-between sounds can sit around the closest point. The page can make them with CDP’s modify speed.',
    doplfilt: 'Doppler shift and distance filtering together: approach sound, its filtered copy, departure sound, its filtered copy, and optional in-between sounds. The page can make all of them from the source with CDP.',
    sequence: 'A sequence of different mono sounds, one per event, travels along the path past the ring. CDP needs an odd number of sounds; the middle one plays at the closest point.',
    list: 'As TRANSIT SEQUENCE, with the sounds named in a text file. The page writes the text file from the cards.'
  };
  const ENGINES = {simple: ['transit', 'newmix'], filtered: ['transit', 'newmix', 'filter'], doppler: ['transit', 'newmix', 'modify'], doplfilt: ['transit', 'newmix', 'modify', 'filter'], sequence: ['transit', 'newmix', 'modify'], list: ['transit', 'newmix', 'modify']};
  const tail = SEQ;
  // Registers one of the six TRANSIT pages.
  window.TRANSIT_PAGE = cmd => {
    const seq = SEQ(cmd), ext = !tail(cmd);
    CDP.process({
      key: 'transit' + cmd, processId: 'cdp.multichannel.transit.' + cmd, title: 'TRANSIT ' + cmd.toUpperCase(), program: 'transit', argv0: cmd, engine: ENGINES[cmd],
      paths: {cdp: 'Time domain › MULTICHANNEL › TRANSIT › ' + cmd.toUpperCase(), command: 'transit ' + cmd}, manual: 'transit' + cmd, mono: true, dataPanel: cmd === 'list', commonBeforeModules: true,
      intro: INTRO[cmd], modes: MODES.map(label => ({label})), outputPath: () => '/out.mmx', downloadSuffix: 'transit-' + cmd,
      params: [
        {id: 'focus', native: 'focus', type: 'integer', desc: 'Focus: the speaker the path faces', range: [1, 8], rangeText: 'speaker 1–8 (whole speakers in modes 1, 3, 5)', init: 1, modes: [1, 3, 5]},
        {id: 'focush', native: 'focus', type: 'number', desc: 'Focus: between two speakers', range: [1.5, 8.5], rangeText: '1.5, 2.5 … 8.5 (half values in modes 2 and 4)', init: 1.5, modes: [2, 4]},
        {id: 'dur', native: 'dur', type: 'number', desc: 'Time from the edge to the closest point', unit: 's', range: [d => 2 * d, 32767], rangeText: 'at least twice the source length, up to 32767 s', init: d => Math.max(8, Math.ceil(4 * d))},
        ...(seq ? [] : [{id: 'steps', native: 'steps', type: 'integer', desc: 'Events from the edge to the closest point', range: [2, 32767], rangeText: '2–32767', init: 24}]),
        {id: 'maxa', native: 'max', type: 'number', desc: 'Largest angle reached from the centre line', unit: '°', range: [22.5, 90], rangeText: 'mode 1–2: 22.5–90°, mode 3: 45–90°, mode 4: 67.5–90°', init: 85, modes: [1, 2, 3, 4]},
        {id: 'maxd', native: 'max', type: 'number', desc: 'Largest distance from the centre (ring radius = 1)', range: [1, 1000], rangeText: '1–1000', init: 10, modes: [5]},
        {id: 'dec', native: 'dec', type: 'number', desc: 'Level kept from one event to the next', range: [0, 1], rangeText: '0–1', init: .9},
        ...(FILT(cmd) ? [{id: 'fdec', native: 'fdec', type: 'number', desc: 'Unfiltered share kept per step (mix-in of the filtered copy)', range: [0, 1], rangeText: '0–1', init: .9}] : []),
        ...(ext ? [
          {id: 'tail', type: 'switch', label: 'Longer tail: the level falls faster and faster after a threshold (shows -t thresh, -d lim, -e tlim, -m maxdur)'},
          {id: 'thresh', native: 'thresh', flag: '-t', type: 'number', desc: 'Level at which the fall starts to speed up', range: [0, 1], rangeText: '0–1', init: .3, activeWhen: s => !!s.tail},
          {id: 'declim', native: 'lim', flag: '-d', type: 'number', desc: 'Largest level step after the threshold', range: [0, 1], rangeText: '0–1, above dec', init: .97, activeWhen: s => !!s.tail},
          {id: 'minlev', native: 'tlim', flag: '-e', type: 'number', desc: 'Level at which the events stop', range: [0, 1], rangeText: '0–1, below thresh', init: .05, activeWhen: s => !!s.tail},
          {id: 'maxdur', native: 'maxdur', flag: '-m', type: 'number', desc: 'Longest time from the edge to the closest point', unit: 's', range: [d => 2 * d, 32767], rangeText: 'more than dur', init: d => Math.max(24, Math.ceil(12 * d)), activeWhen: s => !!s.tail}
        ] : []),
        {id: 'left', flag: '-l', type: 'switch', desc: 'Path runs leftwards'}
      ],
      check(s, ctx) {
        const m = ctx.mode;
        if (m === 3 && s.maxa < 45) return 'In mode 3 the largest angle must be at least 45°.';
        if (m === 4 && s.maxa < 67.5) return 'In mode 4 the largest angle must be at least 67.5°.';
        if ((m === 2 || m === 4) && !Number.isInteger(s.focush - .5)) return 'In modes 2 and 4 the focus lies between two speakers: 1.5, 2.5 … 8.5.';
        if (ext && s.tail) {
          if (!(s.thresh > 0 && s.declim > 0 && s.minlev > 0)) return 'With the longer tail, thresh, lim and tlim must all be above 0.';
          if (s.declim <= s.dec) return 'lim must be greater than dec.';
          if (s.minlev >= s.thresh) return 'tlim must be less than thresh.';
          if (s.maxdur <= s.dur) return 'maxdur must be greater than dur.';
        }
        return '';
      },
      transformCommand: (c, ctx) => ctx.module('transit').transform(c),
      modules: [{use: 'transit', cmd}, {use: 'multichannelMonitor'}],
      argv: ['focus', 'focush', 'dur', 'steps', 'maxa', 'maxd', 'dec', 'fdec', 'thresh', 'declim', 'minlev', 'maxdur', 'left'],
      workerCode: function (CUSTOM) {
        // transit: optional preparation steps (modify speed, filter lohi), transit (→ mixfile), newmix multichan.
        // Each step loads only its own side module.
        CUSTOM.transit = async (data, run, stdout) => {
          const step = (prog, argv, inputs, tables, out) => cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, stdout, stdout, out);
          const files = {...data.inputs};
          for (const s of data.prep) {
            const [o] = await step(s.prog, s.argv, files, {}, new RegExp('^' + s.out.slice(1).replace('.', '\\.') + '$'));
            files[s.out] = o.bytes;
          }
          const [mix] = await step('transit', data.argv, files, data.tables, /^out\.mmx$/);
          const mmx = new TextDecoder().decode(mix.bytes);
          // TRANSIT-002 fault layer: add the missing input channel count, so that newmix accepts the file.
          const fixed = data.repair ? mmx.split('\n').map(l => /^\S+ \S+ \d+:/.test(l) ? l.replace(/^(\S+ \S+) /, '$1 1 ') : l).join('\n') : mmx;
          const repaired = mmx.split('\n').filter(l => /^\S+ \S+ \d+:/.test(l)).length;
          const outs = await step('newmix', ['multichan', '/out.mmx', '/out.wav'], {...files, '/out.mmx': new TextEncoder().encode(fixed)}, {}, /^out\.wav$/);
          return {outs, mmx, repaired};
        };
      },
      notes: [
        {id: 'TRANSIT-001', text: 'Engine fault (mode 5, central; verified by render). After the closest point CDP uses the distance travelled (0 to 1) as the position between the two speakers, where it should use 0.5 + distance/2 (get_position, transit.c). The departing sound therefore restarts near the first speaker of the pair instead of continuing from the middle: it jumps back across the room at the closest point, and the approach crosses the room the wrong way. The top view and the mixfile preview show what CDP does.'},
        {id: 'TRANSIT-002', text: 'Engine fault (verified by render). When an event has no level on the left speaker of its pair, CDP writes the mixfile line without the input channel count (“name time 1:3 0.9” in place of “name time 1 1:3 0.9”); newmix then refuses the whole mixfile (“not of correct type”). This happens in mode 5 whenever the path leaves the ring (max above 1, the default is 10). MODIFIED STEP: before newmix the page adds the missing count “1”; CDP’s own mixfile is kept unchanged for download. The status line counts the repaired lines.'},
        {id: 'TRANSIT-003', text: 'Documentation. The usage text says MAXDUR must be at least DUR; CDP refuses MAXDUR equal to DUR (“Maximum Duration either not set, or less than Duration”). The usage text lists MAXA and MAXD, the command line calls both max. DUR and MAXDUR must be at least twice the length of the first input sound (CDP’s range check).'},
        {id: 'TRANSIT-004', text: 'Behaviour. The distance of an event changes only its level (DEC per step), never its pan: each event is panned by its direction seen from the centre, between the two speakers on either side. Modes 1–4 use the same sequence of directions; the mode changes where it starts, and which speaker pairs carry the events near the closest point. In modes 2–4 near the closest point CDP pans between speakers that are not neighbours (for example 8 and 2 in mode 3).'},
        {id: 'TRANSIT-006', text: 'Engine fault (mode 2, edgewise; from the source, checked with the preview against CDP’s mixfile). The direction is split into three zones, each panned on its own speaker pair. When the first step after the closest point already lies beyond 67.5° (few events or a large max, as is usual with SEQUENCE and LIST), CDP moves on one speaker pair instead of two, so the outer events are panned 45° (one speaker) short of their direction. With 3 sounds, max 85° and focus 1.5, the last sound plays between speakers 2 and 3 instead of 3 and 4. The top view places each bead where CDP pans it.'},
        {id: 'TRANSIT-005', text: 'Engine fault (from the source, not seen in tests). With the longer tail CDP counts the events twice; the first count speeds up the level fall for longer than the second, so the second can find more events than the arrays hold. CDP then stops with “Error in calculating array sizes”. The page reports this before rendering.'}
      ]
    });
  };
})();
