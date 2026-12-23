// PSOW FEATURES · definition for cdp-lib
// CDP: psow features 1-2 infile outfile pitch-brkpnt-data segcnt trans vibfrq vibdepth spectrans hoarseness attenuation
//      subharmno subharmamp fof-stretching [-a]
// "DiDDDDDdIDI" + flag a. Ranges (setup_psow_param_ranges_and_defaults): segcnt 1–256 (1), trans −48 to +96 semitones (0),
// vibfrq 0–20 (6.5), vibdepth 0–3 (0), spectrans −24 to +24 semitones (0), hoarseness 0–1 (0), attenuation 0–1 (1, fixed),
// subharmno 0–8 (0), subharmamp 0–1 (0.5), fof-stretching 1–4096 (1; the usage text says 1–512).
// psow.c case PSOW_FEATURES: chunks of segcnt grains (as STRETCH reads them). Each chunk is written at the write position;
// the position then moves on by chunk length ÷ 2^(trans/12), plus the vibrato shift and a random shift of up to
// ±hoarseness/2 × chunk length. Mode 2: while the write position is behind the end of the chunk in the source, n steps
// back one grain, so the last grain is written again (with segcnt > 1 the next chunk starts one grain earlier).
// subharmno k > 1: of every k chunks written, all but the first are scaled by 1 − subharmamp. spectrans resamples each
// chunk (not when fof-stretching > 1, PSOW-016). fof-stretching repeats a wave of the chunk (the one at its peak).
// All parameters are read at the output time of the chunk.
(function () {
  const P = window.PSOW_COMMON;
  // Chunks and output positions, computed as CDP does, including vibrato and subharmonic.
  function plan(cuts, c) {
    const r = c.source.rate, j = c.state.segcnt, vib = P.vibrato(r), segments = [], writes = {};
    let opos = 0, here = 0, end = 0, cnt = 0, steps = 0;
    const at = id => c.curves.valueAt(id, opos / r);
    for (let n = j - 1; n < cuts.length; n += j) {
      if (++steps > 200000) return {error: 'The transposition makes CDP write more than 200000 chunks; raise trans.'};
      let seglen = n < j ? cuts[n] : cuts[n] - cuts[n - j]; if (n < j) here = 0;
      const t = opos / r, trans = at('trans'), spec = at('spectrans'), fof = Math.round(at('fofstr')), sub = Math.round(at('subno'));
      const quiet = sub > 1 && cnt % sub !== 0; cnt++;
      const wlen = fof <= 1 && spec !== 0 ? Math.ceil((cuts[n] - here) / 2 ** (spec / 12)) : cuts[n] - here;
      segments.push({t0: t, t1: (opos + wlen) / r, quiet, src: [here, cuts[n]]});
      writes[n] = (writes[n] || 0) + 1;
      end = Math.max(end, opos + wlen);
      opos += seglen;
      if (trans !== 0) { const o = Math.round(seglen / 2 ** (trans / 12)); opos += o - seglen; seglen = o; if (c.mode === 2 && opos < cuts[n]) n--; }
      here = cuts[n];
      const vd = at('vibdepth'); if (vd > 0) opos += vib(seglen, at('vibfrq'), vd);
    }
    return {segments, end, writes};
  }
  CDP.process({
    key: 'psowfeatures', ...PSOW_CMD('psow', 'features'), title: 'PSOW FEATURES', processId: 'cdp.psow.features',
    paths: P.paths('FEATURES', 'psow features'), manual: 'psowfeatures', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Changes the voice while keeping its grains: transposition by moving the chunks closer together or further apart, vibrato, a transposed spectrum, hoarseness (random timing), a subharmonic (every k-th chunk louder) and stretched grains. Mode 1: transposing changes the duration. Mode 2: transposing up repeats grains to keep up with the source.',
    modes: [{label: 'Transposition changes the duration'}, {label: 'Transposition up repeats grains'}],
    groups: {musical: {'Pitch': ['trans', 'spectrans'], 'Vibrato': ['vibfrq', 'vibdepth'], 'Voice': ['hoarse', 'subno', 'subamp', 'fofstr']}},
    params: [
      P.segcnt(256),
      {id: 'trans', native: 'trans', type: 'curve', desc: 'Transposition by the spacing of the chunks', unit: 'semitones', range: [-48, 96], rangeText: '−48 to +96 semitones', init: 0, pitch: 'st', view: [-12, 12]},
      {id: 'vibfrq', native: 'vibfrq', type: 'curve', desc: 'Vibrato frequency', unit: 'Hz', range: [0, 20], rangeText: '0–20 Hz', init: 6.5, view: [0, 12]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 3], rangeText: '0–3 semitones', init: 0, view: [0, 3]},
      {id: 'spectrans', native: 'spectrans', type: 'curve', desc: 'Transposition of the spectrum (each grain resampled; not the fundamental)', unit: 'semitones', range: [-24, 24], rangeText: '−24 to +24 semitones; no effect while fof-stretching > 1', init: 0, pitch: 'st', view: [-12, 12]},
      {id: 'hoarse', native: 'hoarseness', type: 'curve', desc: 'Hoarseness (random shift of each chunk)', range: [0, 1], rangeText: '0–1; different on every render when above 0', init: 0, view: [0, 1]},
      {id: 'atten', native: 'attenuation', type: 'number', desc: 'Attenuation of the whole output', range: [0, 1], rangeText: '0–1', init: 1},
      {id: 'subno', native: 'subharmno', type: 'curve', integer: true, desc: 'Subharmonic: every k-th chunk at full level', range: [0, 8], rangeText: '0–8; 0 or 1 = no subharmonic', init: 0, view: [0, 8]},
      {id: 'subamp', native: 'subharmamp', type: 'curve', desc: 'Subharmonic level (the other chunks are scaled by 1 − subharmamp)', range: [0, 1], rangeText: '0–1', init: .5, view: [0, 1]},
      {id: 'fofstr', native: 'fof-stretching', type: 'curve', integer: true, desc: 'Grain stretch: one wave of each chunk written this many times', range: [1, 4096], rangeText: '1–4096; the output gets louder and its end longer', init: 1, view: [1, 16]},
      {id: 'alt', flag: '-a', type: 'switch', desc: 'Alternative fof-stretching: repeat only the wave at the peak (otherwise from the chunk start to the end of that wave)'}],
    modules: P.modules({
      chunks: (cuts, c) => { const p = plan(cuts, c), list = P.chunks(cuts, c.state.segcnt), w = p.writes || {};
        return list.map((ch, i) => { const k = w[(i + 1) * c.state.segcnt - 1] || 0; return k > 1 ? {...ch, label: '×' + k} : ch; }); },
      check: (cuts, c) => plan(cuts, c).error || '',
      // Predicted output with its length, compared with the source.
      predict: (list, c) => {
        const cuts = c.module('fofMap').cuts, p = plan(cuts, c), r = c.source.rate; if (p.error) return {segments: [], caption: p.error};
        const segs = p.segments.map(s => ({t0: s.t0, t1: s.t1, chunk: Math.max(0, list.findIndex(ch => ch.b >= s.src[1]))}));
        const quiet = p.segments.filter(s => s.quiet).length, fof = c.curves.highest('fofstr');
        return {segments: segs, caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s (source ' + Number(c.source.d.toFixed(4)) + ' s): ' + segs.length + ' chunks written' + (segs.length > list.length ? ', ' + (segs.length - list.length) + ' of them repeats' : '') + '.' +
          (quiet ? ' ' + quiet + ' chunks scaled by 1 − subharmamp (subharmonic).' : '') +
          (c.curves.highest('hoarse') > 0 ? ' Hoarseness moves each chunk at random, so the real positions differ on every render.' : '') +
          (fof > 1 ? ' fof-stretching lengthens each chunk by repeating one wave; the overlaps and the end of the output are longer than shown.' : '') +
          ' Computed with psow.c’s rule; CDP then removes very short events and smooths bad grain edges.'};
      }}),
    argv: ['@module:pitchTrace', 'segcnt', 'trans', 'vibfrq', 'vibdepth', 'spectrans', 'hoarse', 'atten', 'subno', 'subamp', 'fofstr', 'alt'],
    notes: [...P.NOTES,
      P.note('PSOW-016', 'Engine. spectrans has no effect while fof-stretching is above 1: psow.c applies either the grain stretch or the spectrum transposition to a chunk, never both.'),
      P.note('PSOW-017', 'Documentation. The usage text gives fof-stretching as 1–512 and says it “does NOT stretch sound”. CDP accepts 1–4096. The chunks keep their places, but each one is written longer, so the chunks overlap (the output gets louder; use attenuation) and the last chunk extends the end of the output: on the 1.3 s test voice, fof-stretching 4096 gives a 112 s file.'),
      P.note('FEATURES', 'Mode 2 repeats the last grain until the write position catches up with the source. With segcnt above 1 the next chunk then starts one grain earlier, not one chunk earlier, so the output can still end before the source. The Predicted output follows this rule and matched CDP’s output lengths to the sample on the test voice (hoarseness 0, fof-stretching 1).')]
  });
})();
