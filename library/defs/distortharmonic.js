// DISTORT HARMONIC · definition for cdp-lib
// CDP: distort harmonic infile outfile harmonics-file [-ppre_attenuation]
// Ranges from the CDP8 source (cdp2k/tklib1.c; get_harmonic_data in distort/ap_distort.c; -p "d", FLTERR to 200) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortharmonic', ...DISTORT_CMD('distort', 'harmonic'), title: 'DISTORT HARMONIC', processId: 'cdp.distort.harmonic',
    paths: D.paths('HARMONIC', 'distort harmonic'), manual: 'distortharmonic', dataPanel: true,
    intro: 'For each line of the harmonics file, CDP squeezes each wavecycle to 1 ÷ harmonic of its length, repeats it to fill the wavecycle and adds it at the given amplitude. CDP does not rescale the sum: lower the input gain to avoid overload.',
    params: [
      {id: 'pre', native: 'pre_attenuation', flag: '-p', type: 'number', desc: 'Gain applied to the source first', range: [.000002, 200], rangeText: '0.000002–200', note: 'CDP default 1', init: .5, omitWhen: s => s.pre === 1}
    ],
    // Spectrum editor (shared module, untimed): one bar per harmonic, kept in sync with the harmonics-file text.
    modules: [{use: 'spectrum', key: 'harmonics', file: '/harmonics.txt', native: 'harmonics-file', timed: false, partialMin: 2, unipolar: true, compact: true,
      title: 'Harmonics (harmonics-file)', init: '2 0.5\n3 0.25\n',
      label: 'Harmonics (harmonics-file: one ratio and one level per line; ratio = whole harmonic number 2–1024, level 0.000031–32, source = harmonic 1 at level 1)',
      help: 'CDP adds the harmonics to the source without rescaling: lower the input gain to avoid overload. Only whole-number ratios work (DISTORT-023).'}],
    argv: ['@module:harmonics', 'pre'],
    sourceCheck: D.mono,
    // CDP reads each ratio with %d (get_harmonic_data): only whole harmonic numbers. A decimal ratio is not refused but misread.
    check(_s, ctx) {
      const m = ctx.module('harmonics'); if (!m) return '';
      const rows = m.text().split(/\r?\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).map(l => l.split(/\s+/).map(Number));
      const frac = rows.find(([q]) => Number.isFinite(q) && !Number.isInteger(q));
      if (frac) return 'Ratio ' + frac[0] + ' is not a whole harmonic number. DISTORT HARMONIC adds copies of each wavecycle squeezed by a whole number, so it cannot make detuned partials, and CDP would misread this line (DISTORT-023).';
      const big = rows.find(([q]) => q > 1024);
      if (big) return 'Ratio ' + big[0] + ' is above 1024, the highest harmonic CDP accepts.';
      // Levels 0–32 (get_harmonic_data). The editor view scales to the levels used, so the range is checked here.
      const lvl = rows.find(([, l]) => l < 0 || l > 32);
      if (lvl) return 'Level ' + lvl[1] + ' (ratio ' + lvl[0] + ') is outside 0–32: CDP refuses negative levels and levels above 32.';
      return '';
    },
    notes: [
      {id: 'DISTORT-023', text: 'Harmonic numbers. CDP reads each line with sscanf("%d%lf") (get_harmonic_data in distort/ap_distort.c), so only whole harmonic numbers 2–1024 work: the process squeezes each wavecycle to 1/N of its length and repeats it N times, which has no meaning for a decimal ratio. A line such as “2.5 0.3” is not refused: CDP reads harmonic 2 at level 0.5 (the “.5” left over) and ignores 0.3. The page blocks decimal ratios. Detuned (inharmonic) partials are not possible with this process. CDP also skips, without a message, every harmonic at or above a quarter of the wavecycle length in samples (foldover guard in distorth.c). The level check casts its limits to int, so CDP accepts any level from 0 to 32 although the documented minimum is 0.000031; the page follows the engine.'}
    ]
  });
})();
