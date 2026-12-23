// PSOW SUSTAIN · definition for cdp-lib
// CDP: psow sustain infile outfile pitch-brkpnt-data time dur segcnt vibfrq vibdepth transpos gain [-s]
// "DddiDDDD" + flag s. Ranges (setup_psow_param_ranges_and_defaults): time 0–duration (0), dur source duration–32767,
// segcnt 1–256 (1), vibfrq 0–20 (6.5), vibdepth 0–3 semitones (0), transpos −48 to +24 semitones (0), gain 0–10 (1).
// case PSOW_EXTEND: the cut list gets a cut at 0 and at the end; chunks of segcnt grains run from cut 0. The chunk that
// is held is the one BEFORE the chunk containing time (PSOW-009). It is written round((dur − source duration) ÷ chunk
// length) times, each copy chunk length ÷ 2^(transpos/12) after the previous one, until the write position passes
// time + dur − source duration; then the rest of the sound follows. vibrato() shifts every chunk, held or not (PSOW-010).
// vibfrq, vibdepth and gain are read at the output time; transpos at the time from the start of the held chunk.
(function () {
  const P = window.PSOW_COMMON;
  // Grain boundaries including the start and end of the sound.
  function grid(cuts, c) {
    const N = c.source.samples.length, g = [0, ...cuts]; if (g.at(-1) !== N) g.push(N);
    return g;
  }
  // Chunks of segcnt grains.
  function chunkList(cuts, c) {
    const g = grid(cuts, c), j = c.state.segcnt, out = [];
    for (let n = j; n < g.length; n += j) out.push({a: g[n - j], b: g[n], end: n});
    return out;
  }
  // The port of the PSOW_EXTEND loop. Returns {held: index in chunkList, list, copies, end, error}.
  function plan(cuts, c) {
    const r = c.source.rate, g = grid(cuts, c), j = c.state.segcnt, srcd = c.source.samples.length / r, dur = c.curves.duration;
    const ss = Math.round(c.state.time * r); let n;
    for (n = j; n < g.length; n += j) if (g[n] >= ss) { if (g[n] === ss) n += j; break; }
    n -= j;
    if (n + j >= g.length) return {error: 'The chunk at time is too close to the end to hold ' + j + (j > 1 ? ' grains' : ' grain') + ' (CDP: “Segment cut too close to end”).'};
    const repets = Math.round((dur - srcd) * r / (g[n + j] - g[n]));
    if (repets <= 1) return {error: 'dur adds ' + Number((dur - srcd).toFixed(4)) + ' s to the source, but the held chunk is ' + Number(((g[n + j] - g[n]) / r).toFixed(4)) + ' s long, so CDP would write it only ' + repets + ' time' + (repets === 1 ? '' : 's') + ' (“File will not be extended”). Make dur at least two chunk lengths longer than the source.'};
    const startz = n, limit = Math.round((c.state.time + dur - srcd) * r), list = chunkList(cuts, c), segments = [];
    let opos = 0, end = 0, done = false, copies = 0, held = -1, vval = 0, vpos = 0;
    // Vibrato: the change in length of one repeat, with its phase carried on.
    const vib = (len, t) => {
      const vf = c.curves.valueAt('vibfrq', t), vd = c.curves.valueAt('vibdepth', t); if (!(vd > 0)) return 0;
      const L = Math.round(r / vf); let adv = vval === 0 ? 0 : len / L; vpos = (vpos + adv * 2 * Math.PI) % (2 * Math.PI);
      vval += len; return Math.round(Math.sin(vpos) * (2 ** (vd / 12) - 1) * len);
    };
    list.forEach((ch, i) => {
      const len = ch.b - ch.a;
      if (ch.end < startz || done) { const t = opos / r; segments.push({t0: opos / r, t1: (opos + len) / r, chunk: i}); opos += len; end = Math.max(end, opos); opos += vib(len, t); return; }
      held = i; let time = opos / r, ingrain = 0;
      for (let k = 0; k < repets; k++) {
        const t = time, step = Math.floor(len / 2 ** (c.curves.valueAt('transpos', ingrain) / 12)); opos -= len - step;
        ingrain += step / r; time += step / r;
        if (opos > limit) break;
        segments.push({t0: opos / r, t1: (opos + len) / r, chunk: i}); opos += len; end = Math.max(end, opos); copies++;
        opos += vib(step, t);
      }
      done = true;
    });
    return {held, list, copies, end, segments};
  }
  CDP.process({
    key: 'psowsustain', ...PSOW_CMD('psow', 'sustain'), title: 'PSOW SUSTAIN', processId: 'cdp.psow.sustain',
    paths: P.paths('SUSTAIN', 'psow sustain'), manual: 'psowsustain', dataPanel: true, mono: true,
    timeline: P.holdTimeline,
    intro: 'Plays the sound up to a chunk of segcnt grains, holds that chunk by writing it again and again until the output is dur long, then plays the rest. dur is the length of the whole result, so it must be longer than the source; it is set to source + 2 s when you load a sound. Vibrato, transposition and a gain contour can be added; -s smooths the held chunk with a sine window.',
    groups: {musical: {'Vibrato': ['vibfrq', 'vibdepth'], 'Pitch': ['transpos'], 'Level': ['gain']}},
    params: [
      {id: 'time', native: 'time', type: 'number', desc: 'Time of the chunk to hold', unit: 's', range: [0, d => d], rangeText: '0 to source duration; click the waveform', init: d => d / 2},
      P.segcnt(256),
      {id: 'vibfrq', native: 'vibfrq', type: 'curve', desc: 'Vibrato frequency', unit: 'Hz', range: [0, 20], rangeText: '0–20 Hz', init: 6.5, view: [0, 12]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 3], rangeText: '0–3 semitones', init: 0, view: [0, 3]},
      {id: 'transpos', native: 'transpos', type: 'curve', desc: 'Transposition of the held chunk (time 0 = start of the held chunk)', unit: 'semitones', range: [-48, 24], rangeText: '−48 to +24 semitones', init: 0, pitch: 'st', view: [-12, 12]},
      {id: 'gain', native: 'gain', type: 'curve', desc: 'Gain contour of the whole output', range: [0, 10], rangeText: '0–10', init: 1, view: [0, 2]},
      {id: 'smooth', flag: '-s', type: 'switch', desc: 'Smooth the held chunk (sine window)'}],
    markers: [P.marker('time', 'time')],
    modules: P.modules({
      chunks: (cuts, c) => { const p = plan(cuts, c), list = chunkList(cuts, c); return list.map((ch, i) => i === p.held ? {...ch, label: 'held ×' + p.copies} : ch); },
      select: (list, c) => { const i = list.findIndex(ch => /^held/.test(ch.label || '')); return i >= 0 ? i : null; },
      check: (cuts, c) => plan(cuts, c).error || '',
      // Predicted output: the sound up to the chunk, the held chunk, then the rest.
      predict: (list, c) => {
        const cuts = c.module('fofMap').cuts, p = plan(cuts, c); if (p.error) return {segments: [], caption: p.error};
        const r = c.source.rate, held = list[p.held], tz = c.state.time;
        return {segments: p.segments, caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s: the sound to ' + P.secs(c, held.a) + ', chunk ' + (held.i + 1) + ' (' + P.secs(c, held.a) + '–' + P.secs(c, held.b) + ') written ' + p.copies + ' times, then the rest.' +
          (held.b <= Math.round(tz * r) ? ' CDP holds the chunk before the one that contains time ' + Number(tz.toFixed(4)) + ' s.' : '') + ' Computed with psow.c’s rule, vibrato included; CDP then smooths bad grain edges, which this view does not show.'};
      }}),
    argv: ['@module:pitchTrace', 'time', '@duration', 'segcnt', 'vibfrq', 'vibdepth', 'transpos', 'gain', 'smooth'],
    check: (s, c) => P.durProblem(c),
    notes: [...P.NOTES,
      P.note('PSOW-009', 'Engine. CDP holds the chunk before the one that contains time: the loop that writes the chunks compares the end of each chunk with the start of the chunk it found. With time inside the first chunk it holds the first chunk. The FOF map marks the chunk CDP holds.'),
      P.note('PSOW-010', 'Engine. The usage text says the vibrato is “added only to expanded grain”; psow.c shifts every chunk of the sound by the vibrato, before and after the held chunk too. The Predicted output includes it.'),
      P.note('SUSTAIN', 'The output can be a little longer than dur: CDP writes the held chunk until the write position passes time + (dur − source duration), counted from time, not from the start of the held chunk. vibfrq, vibdepth and gain are read at the output time; transpos is read from the start of the held chunk.')]
  });
})();
