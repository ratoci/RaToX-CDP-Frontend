// MODIFY CONVOLVE · definition for cdp-lib
// CDP: modify convolve 1 insndfile1 insndfile2 outsndfile
//      modify convolve 2 insndfile1 insndfile2 outsndfile transposfile
// transposfile: "D" in cdp2k/parstruct.c (number or time–semitone breakpoint file), −48 to 48 semitones (tklib1.c).
// convolve_pconsistency() in modify/ap_modify.c: insndfile2 must not be longer than insndfile1; in mode 2 it divides
// the length of insndfile2 by the lowest transposition value, read in semitones (CONVOLVE-001).
(function () {
  const D = window.MODIFY_COMMON;
  // CDP's mode 2 check, reproduced exactly: the lowest semitone value is used as if it were a speed ratio.
  function lowest(c) { return Math.min(...c.curves.rows('trans').map(n => n.v)); }
  CDP.process({
    key: 'convolve', ...MODIFY_CMD('modify', 'convolve'), title: 'CONVOLVE', processId: 'cdp.modify.convolve',
    paths: D.paths('CONVOLVE', 'modify convolve'), manual: 'convolve', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Convolves the first sound with the second: every sample of the first sound starts a copy of the second sound, scaled by that sample. The second sound must not be longer than the first. Convolution in the time domain is slow; FASTCONV does the same job faster.',
    modes: [{label: 'Convolve'}, {label: 'Convolve with time-varying transposition of the second sound'}],
    params: [
      {id: 'trans', native: 'transposfile', type: 'curve', desc: 'Transposition of the second sound', unit: 'semitones', range: [-48, 48], rangeText: '−48 to 48 semitones', init: 1, view: [-12, 12], pitch: 'st', glissando: true, rollTransitions: true, modes: [2]}
    ],
    modules: [
      {use: 'labelledSources', roles: ['Sound to convolve (insndfile1)', 'Convolving sound (insndfile2, not longer than insndfile1)'], swap: true, title: 'Input sounds',
        check: ([a, b], ctx) => {
          if (a.channels !== b.channels) return 'Both sounds must have the same channel count.';
          const n = f => Math.round(f.d * f.rate) * f.channels;
          if (ctx.mode === 1 && n(b) > n(a)) return 'The convolving sound (insndfile2) cannot be longer than the sound to convolve (insndfile1).';
          if (ctx.mode === 2) {
            const m = lowest(ctx);
            if (n(b) / m > n(a)) return 'CDP refuses this: “Convolving file, at lowest transposition, cannot be larger than file to be convolved.” CDP divides by the lowest semitone value (' + m + '), so a lowest value of 0 always fails (CONVOLVE-001).';
          }
          return '';
        }},
      {use: 'transposeCurve', semitones: 'trans'}
    ],
    argv: ['trans'],
    notes: [
      D.note('CONVOLVE-001', 'Engine. In mode 2 CDP checks the length of the second sound against the lowest transposition, but divides by the semitone value as if it were a speed ratio. A lowest value of 0 semitones always fails; a negative lowest value always passes; a positive value v passes when the second sound is no longer than v times the first. The page applies the same check so that the message appears before rendering.'),
      D.note('CONVOLVE-002', 'Both sounds must have the same channel count and sample rate.')
    ]
  });
})();
