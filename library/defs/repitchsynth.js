// REPITCH SYNTH · definition for cdp-lib
// CDP: repitch synth binarypitchfile outanalfile harmonics-data
// No modes (get_maxmode P_SYNTH = 0). harmonics-data: a text file of amplitudes, one per harmonic from harmonic 1 upwards,
// each 0–1 (PITCH_SPECTRUM, cdp2k/special.c; read with get_and_count_data_from_textfile, checked in ap_repitch.c).
// The page edits it with the Spectrum editor (untimed). The editor's text is "harmonic level" pairs; before the render
// the page writes CDP's plain list: harmonics 1 … highest, a missing harmonic at level 0.
(() => {
  const R = REPITCH, S = SPECTRAL;
  const rows = text => text.split(/\r?\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).map(l => l.split(/\s+/).map(Number));
  // One level per harmonic; harmonics that are not listed get 0.
  function levels(text) {
    const r = rows(text), top = Math.max(0, ...r.map(([h]) => h)), out = new Array(top).fill(0);
    for (const [h, l] of r) out[h - 1] = l;
    return out.map(v => String(v)).join('\n') + '\n';
  }
  const result = S.result('Synthesised analysis');
  R.process('repitchsynth', 'synth', {
    sourceFile: R.source, dataPanel: true, ...result,
    intro: 'Make an analysis file whose pitch follows the pitch file, with the harmonic levels you set. Unpitched windows become noise and silent windows silence. Play the result through PVOC SYNTH.',
    params: [],
    argv: ['@module:harmonics'],
    check(_s, ctx) {
      const m = ctx.module('harmonics'); if (!m) return '';
      const r = rows(m.text());
      if (!r.length) return 'Set the level of at least one harmonic.';
      const frac = r.find(([h]) => !Number.isInteger(h) || h < 1);
      if (frac) return 'Harmonic ' + frac[0] + ' is not a whole number from 1 up. REPITCH SYNTH reads one level per harmonic, in order, so it cannot make detuned partials.';
      const lvl = r.find(([, l]) => !(l >= 0 && l <= 1));
      if (lvl) return 'Level ' + lvl[1] + ' (harmonic ' + lvl[0] + ') is outside 0–1, the range CDP accepts.';
      return '';
    },
    transformCommand: (cmd, ctx) => {
      const c = result.transformCommand(cmd, ctx), t = c.tables || {};
      return t['/harmonics.txt'] === undefined ? c : {...c, tables: {...t, '/harmonics.txt': levels(t['/harmonics.txt'])}};
    },
    modules: [
      {use: 'pitchView'},
      {use: 'spectrum', key: 'harmonics', file: '/harmonics.txt', native: 'harmonics-data', timed: false, partialMin: 1, unipolar: true, levelRange: [0, 1],
        title: 'Harmonic levels (harmonics-data)', init: '1 1\n2 0.5\n3 0.33\n4 0.25\n5 0.2\n',
        label: 'Harmonic levels (harmonics-data: one level 0–1 per harmonic, from harmonic 1 upwards)',
        help: 'Whole harmonic numbers only. CDP reads a plain list of levels, harmonic 1 first: the render writes that list (see Data files), with level 0 for a harmonic you leave out.'},
      ...result.modules],
    notes: [{id: 'REPITCH-010', text: 'Engine. In pitched windows CDP sets every channel amplitude to 0 but leaves the channel frequencies as they were in its buffer (repitch.c, the SYNTH branch of the test-tone loop), so channels without a harmonic carry leftover frequencies at zero amplitude. They are inaudible, but two renders of the same settings can differ byte for byte. Unpitched windows (−1) are filled with noise from an unseeded random generator.'}]
  });
})();
