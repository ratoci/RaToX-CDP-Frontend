// SPIN model: the motion of the two image edges as science/spin.c computes it (calcgains, spindopl, spinwdopl,
// spinqdopl). No randomness, so it is exact up to the sampling of the drawing:
// - phase ch1pos advances by rate / srate per output sample (rate read from its curve every sample), wraps 0…1;
//   edge 1 (the source's left channel) is at pos = −cos(2π·ch1pos) (−1 left … 1 right), edge 2 at −pos;
// - "movingforward" flips at half and full cycles (and when the rate changes sign): it decides which edge passes in front;
// - levels on each speaker: gains() below (boost: the front edge × (1 + (1 − |pos|)·boost), the rear edge ÷ the same);
// - Doppler: the read step of edge 1 is 2^(pshift·(−rate)·pos) with pshift = (dopl/12) / (largest rate value), edge 2 reads
//   2 − that step (spin.c). SPIN-002: the scale uses the signed largest rate value, so a rate that is negative throughout
//   gives the clockwise sign, and a curve that goes further negative than positive shifts more than dopl.
// Checked against the engine (cdp-wasm 0.7.0): speaker levels of every mode match the render.
(() => {
  // CDP pancalc (−1 left … 1 right) → [left gain, right gain]
  function pancalc(position) {
    const ROOT2 = 1.4142136, rel = Math.abs(position);
    if (rel <= 1) { const d = ROOT2 / Math.sqrt(1 + rel * rel), t = (position + 1) / 2; return [(1 - t) * d, t * d]; }
    const d = Math.sqrt(rel * rel + 1) / ROOT2, inv = 1 / (d * d);
    return position < 0 ? [inv, 0] : [0, inv];
  }
  // Speaker gains of each edge, as spin.c writes them. Speakers are numbered from the centre channel: −2 … 2
  // (stereo mode 1: −1 = left, 1 = right). Returns one entry per input sound: {e1: [5 gains], e2: [5 gains]}, index = speaker + 2.
  // Wide modes: the centre gain is the mono mix level ((1 − |pos|)·(cmx − cmn) + cmn), counted in both edges.
  // Bare modes: edge 1 pans left–centre–right (quad sound 2: over all five), boost acts on the centre (and inner) gains only,
  // att is a fixed factor on the centre, and cmn adds the mono mix to the centre.
  function gains(p, pos, moving) {
    const near = 1 - Math.abs(pos), fwd = moving < 0, zero = () => [0, 0, 0, 0, 0];
    const boost = p.boost > 0 ? 1 + near * p.boost : 1, up = (g, k) => fwd ? g * k : g / k, down = (g, k) => fwd ? g / k : g * k;
    if (!p.bare) {
      let [lg, rg] = pancalc(pos);
      if (p.att > 0) { const a = 1 - near * p.att; lg *= a; rg *= a; }
      const centre = p.wide ? near * (p.cmx - p.cmn) + p.cmn : 0, out = [];
      for (let k = 1; k <= (p.quad ? 2 : 1); k++) {
        const e1 = zero(), e2 = zero();
        e1[2 - k] = up(lg, boost); e1[2 + k] = up(rg, boost); e2[2 - k] = down(rg, boost); e2[2 + k] = down(lg, boost);
        e1[2] = e2[2] = centre; out.push({e1, e2});
      }
      return out;
    }
    const att = 1 - p.att, three = pos <= 0 ? [...pancalc(pos * 2 + 1), 0] : [0, ...pancalc(pos * 2 - 1)];
    const e1 = [0, three[0], up(three[1], boost) * att + p.cmn, three[2], 0], e2 = [0, three[2], down(three[1], boost) * att + p.cmn, three[0], 0];
    const out = [{e1, e2}];
    if (p.quad) {   // sound 2 over five speakers (calcgains3); SPIN-004: the inner gains use boost / 2
      const q = pos * 4, five = zero(), half = boost / 2;
      if (pos <= -.5) { const [a, b] = pancalc(q + 3); five[0] = a; five[1] = b; }
      else if (pos <= 0) { const [a, b] = pancalc(q + 1); five[1] = a; five[2] = b; }
      else if (pos <= .5) { const [a, b] = pancalc(q - 1); five[2] = a; five[3] = b; }
      else { const [a, b] = pancalc(q - 3); five[3] = a; five[4] = b; }
      const h = p.boost > 0 ? half : 1, f1 = [five[0], up(five[1], h), up(five[2], boost) * att + p.cmn, up(five[3], h), five[4]],
        f2 = [five[4], down(five[3], h), down(five[2], boost) * att + p.cmn, down(five[1], h), five[0]];
      out.push({e1: f1, e2: f2});
    }
    return out;
  }
  const level = g => Math.hypot(...g);
  // p: {rate: t => cycles/s, maxrate, dopl, boost, att, cmn, cmx, wide, bare, quad, inframes (source length in frames), srate, step,
  //     carry (stereo mode 1 only: SPIN-003)}
  // Runs CDP's loop until both Doppler read pointers have passed the source's end (= the output length).
  // Returns {frames, length}: frames every `step` seconds {t, phase, pos, front (1: edge 1 in front, −1: edge 2), rate,
  // st1, st2 (Doppler in semitones), sounds (gains())}; length in seconds.
  function pass(p, flipped, keep) {
    const srate = p.srate || 44100, every = Math.max(1, Math.round((p.step || .01) * srate)), end = p.inframes;
    const pshift = (p.dopl / 12) / p.maxrate, frames = [];
    let ch1pos = 0, rate = p.rate(0), lastspin = rate, moving = rate >= 0 ? 1 : -1, il = 0, ir = 0, n = 0;
    for (; il < end || ir < end; n++) {
      rate = p.rate(n / srate);
      const incr = rate / srate;
      ch1pos += incr;
      if (incr > 0) {
        if (lastspin < 0) flipped = !flipped;
        if (!flipped && ch1pos > .5) { moving = -moving; flipped = true; }
        if (ch1pos > 1) { flipped = false; moving = -moving; ch1pos -= 1; }
        lastspin = rate;
      } else if (incr < 0) {
        if (lastspin > 0) flipped = !flipped;
        if (!flipped && ch1pos < .5) { moving = -moving; flipped = true; }
        if (ch1pos < 0) { flipped = false; moving = -moving; ch1pos += 1; }
        lastspin = rate;
      }
      const pos = -Math.cos(ch1pos * 2 * Math.PI), raw = Math.pow(2, pshift * (-rate) * pos), step1 = Number.isFinite(raw) ? raw : 1, step2 = 2 - step1;   // rate 0 throughout: 0/0, the engine reads at speed 1
      il += step1; ir += step2;
      if (!keep || n % every) continue;
      frames.push({t: n / srate, phase: ch1pos, pos, front: moving < 0 ? 1 : -1, rate,
        st1: 12 * Math.log2(step1), st2: step2 > 0 ? 12 * Math.log2(step2) : -Infinity, sounds: gains(p, pos, moving)});
    }
    return {frames, length: n / srate, flipped};
  }
  // SPIN-003: stereo mode 1 (spindopl) runs the loop twice (level scan, then write) and does not reset "flipped" before the
  // second pass, so the written pass starts with the first pass's final flip state. The other modes reset it.
  function model(p) {
    const start = p.carry ? pass(p, false, false).flipped : false;
    return pass(p, start, true);
  }
  const api = {model, pancalc, gains, level};
  if (typeof module !== 'undefined') module.exports = api; else window.SPIN_MODEL = api;
})();
