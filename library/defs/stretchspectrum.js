(() => {
  const S = SPECTRAL;
  S.process('STRETCH', 'stretchspectrum', 'stretch', 'spectrum', {
    ...S.result('StretchSpectrum analysis'),
    intro: 'Stretch the frequencies of the spectrum above or below a dividing frequency.',
    params: [
      S.number('frq_divide', 'Dividing frequency', [5, S.nyq], 440, 'Hz', {rangeText: '5 Hz to Nyquist'}),
      S.number('maxstretch', 'Transposition ratio of the topmost component', [(d, r) => 10 / (r / 2), (d, r) => (r / 2) / 10], 1.4, '×',
        {rangeText: '10 Hz/Nyquist to Nyquist/10, not 1', note: '1 is refused: no change'}),
      S.number('exponent', 'Stretch exponent', [0.02, 50], 1, '', {note: '1 is a linear stretch'}),
      S.curve('depth', 'Depth', [0, 1], 1, '', {flag: '-d', note: '0 no effect, 1 full effect'})],
    argv: ['frq_divide', 'maxstretch', 'exponent', 'depth'],
    modes: S.modes('Stretch above the dividing frequency', 'Stretch below the dividing frequency'),
    // check_viability_and_compatibility_of_stretch_params() in CDP8 dev/stretch/ap_stretch.c
    check: (s, c) => {
      if (Math.abs(s.maxstretch - 1) < 1e-6) return 'A transposition ratio of 1 makes no change. CDP refuses it.';
      const bins = c.source?.bins; if (!bins) return '';
      const width = (c.rate / 2) / (bins - 1), fdcno = Math.floor((s.frq_divide + width / 2) / width), shift = s.maxstretch;
      const bad = c.mode === 1
        ? (shift > 1 ? Math.round((bins - 1) / shift) < fdcno : Math.round((bins - 1) * shift) < fdcno)
        : (shift >= fdcno || (shift <= 1 && 1 / shift >= fdcno));
      return bad ? 'This transposition ratio does not fit the dividing frequency (CDP: “Maxstretch incompatible with frq_split”).' : '';
    }
  });
})();
