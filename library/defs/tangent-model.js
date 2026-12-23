// TANGENT event model (PI = 3.141592654 as in CDP's globcon.h, so positions match to the last digit): a port of new/tangent.c (tangent_param_preprocess, tangent, pancalc) that gives the
// mixfile's events, in the order CDP writes them, before any render. Used by the Tangent+ fly-by view.
// drand48 (jitter) = CDP's rand()/RAND_MAX (sfsys osbind.c); tangent never seeds it, so the engine's C library
// (musl) starts from its default state, the same as srand(1): the jitter sequence is the same on every run.
(() => {
  const PI = 3.141592654, RIGHT = PI / 2, ROOT2 = 1.4142136, FLTERR = 0.000002;
  // C (int) cast as compiled to wasm (saturating): NaN → 0.
  const toInt = v => Number.isNaN(v) ? 0 : Math.max(-2147483648, Math.min(2147483647, Math.trunc(v)));
  const wrap = s => s > 8 ? s - 8 : s < 1 ? s + 8 : s;
  function rng() {
    let s = 0n;   // musl: srand(1) sets seed 0
    return () => { s = BigInt.asUintN(64, 6364136223846793005n * s + 1n); return Number(s >> 33n) / 2147483647; };
  }
  // CDP pancalc: position −1 (left speaker) … 1 (right speaker) → [left gain, right gain].
  function pancalc(position) {
    const rel = Math.abs(position);
    if (rel <= 1) {
      const reldist = ROOT2 / Math.sqrt(1 + rel * rel), t = (position + 1) / 2;
      return [(1 - t) * reldist, t * reldist];
    }
    const reldist = Math.sqrt(rel * rel + 1) / ROOT2, inv = 1 / (reldist * reldist);
    return position < 0 ? [inv, 0] : [0, inv];
  }
  // Step lengths along the path (in inter-speaker units) and the extension count.
  function lengths(p, stepcnt) {
    const lens = [];
    let maxangle = 0;
    if (p.mode === 1) {
      const mang = Math.min(89, Math.max(46, p.maxangle - 45));
      maxangle = mang * PI / 180;
      const linear = Math.tan(maxangle) / stepcnt, angles = [];
      let sum = 0;
      for (let n = 1; n <= stepcnt; n++) { const a = RIGHT - sum - Math.atan(1 / (linear * n)); angles.push(a); sum += a; }
      if (Math.abs(p.slow - 1) > FLTERR) { sum = 0; for (let n = 0; n < stepcnt; n++) { angles[n] = Math.pow(angles[n], p.slow); sum += angles[n]; } }
      let tot = 0;
      for (let n = 0; n < stepcnt; n++) { lens[n] = angles[n] / sum; tot += lens[n]; }
      for (let n = 0; n < stepcnt; n++) lens[n] = lens[n] / tot * (maxangle / RIGHT) * 2;
    } else {
      const between = Math.floor(stepcnt * (1 - p.skew)), direct = 1 / between, sub = 2 * direct * Math.sin(PI / 8);
      let n = 0, tot = 0;
      for (; n < between; n++) lens[n] = direct;
      for (let m = 1; n < stepcnt; n++, m++) { lens[n] = sub / (1 + m * sub); tot += lens[n]; }
      for (n = between; n < stepcnt; n++) lens[n] /= tot;
    }
    return {lens, maxangle, extension: Math.max(1, toInt(Math.floor(1 / lens[0])))};
  }
  // p: {process: 'onefile'|'twofiles'|'list'|'sequence', mode: 1|2, dur, steps, maxangle, skew, dec, bal, foc, slow,
  //     recede, left, jitter: (t) => value, names: [...]}. Returns {events, timestep, extension, lens, focus}.
  // Each event: {time, l, r, lg, rg, pos, name, part: 'pre'|'path'|'post', index, second}.
  function model(p) {
    const multi = p.process === 'list' || p.process === 'sequence', two = p.process === 'twofiles';
    const stepcnt = multi ? p.names.length : p.steps;
    const {lens, maxangle, extension} = lengths(p, stepcnt);
    const foc = wrap(p.left ? p.foc - 1 : p.foc + 1);   // CDP moves the focus one speaker on, then extends back to it
    const timestep = p.dur / (stepcnt + extension), rand = rng(), events = [];
    let thistime = 0, swapped = false, l, r;
    // Event time with CDP's random jitter.
    const at = () => {
      let time = thistime;
      if (time > 0) { const j = p.jitter(thistime); if (j > 0) time += (rand() * 2 - 1) * j * timestep / 2; }
      return time;
    };
    // Stores one event with its pan gains.
    const push = (time, pos, name, g, part, index, second) => {
      const [lg, rg] = pancalc(pos);
      events.push({time, l, r, lg: lg * g, rg: rg * g, pos, name, part, index, second: !!second, gain: g});
    };
    let name = p.names[0];
    if (p.recede) {
      l = p.left ? wrap(foc + 1) : wrap(foc - 1); r = p.left ? wrap(l - 1) : wrap(l + 1);
      let pos = 0;
      for (let n = 0; n < extension; n++) { push(at(), pos * 2 - 1, name, 1, 'pre', n); thistime += timestep; pos += 1 / extension; }
      let fbal = 1, gain = 1, thispos = 0;
      l = foc; r = p.left ? wrap(l - 1) : wrap(l + 1);
      for (let n = 0; n < stepcnt; n++) {
        thispos += lens[n];
        let pos;
        if (thispos > 1) {
          if (!swapped) { l = r; r = p.left ? wrap(l - 1) : wrap(l + 1); swapped = true; }
          pos = (thispos - 1) * 2 - 1;
        } else pos = thispos * 2 - 1;
        const time = at();
        if (multi) name = p.names[n];
        push(time, pos, name, two ? gain * fbal : gain, 'path', n);
        if (two) push(time, pos, p.names[1], gain * Math.max(0, 1 - fbal), 'path', n, true);
        thistime += timestep; gain *= p.dec; if (two) fbal *= p.bal;
      }
    } else {
      let thispos = p.mode === 2 ? 2 : maxangle / RIGHT * 2;
      if (p.left) { l = wrap(foc - 1); r = wrap(l - 1); } else { l = wrap(foc + 1); r = wrap(l + 1); }
      let gain = Math.pow(p.dec, stepcnt - 1), fbal = two ? Math.pow(p.bal, stepcnt - 1) : 1;
      const dec = 1 / p.dec, bal = 1 / p.bal;
      for (let n = 0, m = stepcnt - 1; n < stepcnt; n++, m--) {
        let pos;
        if (thispos < 1) {
          if (!swapped) { if (p.left) { l = wrap(l + 1); r = wrap(r + 1); } else { l = wrap(l - 1); r = wrap(r - 1); } swapped = true; }
          pos = thispos * 2 - 1;
        } else pos = (thispos - 1) * 2 - 1;
        const time = at();
        if (multi) name = p.names[n];
        push(time, pos, name, gain, 'path', n);   // TANGENT-003: BAL is not applied to sound 1 when approaching
        if (two) push(time, pos, p.names[1], gain * Math.max(1 - fbal, 0), 'path', n, true);
        thispos -= lens[m]; thistime += timestep; gain *= dec; if (two) fbal *= bal;
      }
      l = foc; r = p.left ? wrap(l + 1) : wrap(l - 1);
      let pos = 1 / extension;
      for (let n = 0; n < extension; n++) { push(at(), pos * 2 - 1, name, 1, 'post', n); thistime += timestep; pos = Math.min(pos + 1 / extension, 1); }
    }
    return {events, timestep, extension, lens, focus: p.foc};
  }
  // CDP's mixfile text for the events (first line 8), for comparison with the engine's file.
  const mixfile = events => '8\n' + events.map(e => e.name + ' ' + e.time.toFixed(6) + ' 1 1:' + e.l + ' ' + e.lg.toFixed(6) + ' 1:' + e.r + ' ' + e.rg.toFixed(6) + '\n').join('');
  const api = {model, mixfile, pancalc};
  if (typeof module !== 'undefined') module.exports = api; else window.TANGENT_MODEL = api;
})();
