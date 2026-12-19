(() => {
  const S = SPECTRAL, N = SPECNU_PLAIN;
  const half = (...args) => Math.floor(S.bins(...args) / 2);
  const halfNyq = (...args) => S.nyq(...args) / 2;
  const semitones = (...args) => 12 * Math.log2(S.nyq(...args) / S.width(...args));
  const result = N.analysisSet('Spectral slice', '^ou(?:t|[0-9]+)\\.(ana|pvx)$');
  S.process('SPECNU', 'specnuslice', 'specnu', 'slice', {
    ...result,
    intro: 'Divide frequency channels, frequency bands, pitch bands or harmonics into separate analysis files. Mode 5 inverts frequencies about a centre.',
    modes: S.modes('Interleaved channel groups', 'Interleaved bands in Hz', 'Interleaved bands in semitones',
      'Harmonics of a pitch breakpoint trace', 'Invert around a frequency'),
    params: [
      S.integer('bandcnt', 'Slice count', [2, half], 2, '', {modes: [1, 2, 3], rangeText: '2 to half the analysis channels'}),
      S.curve('widthChannels', 'Group width', [1, half], 1, 'channels',
        {native: 'chanwidth', modes: [1], integer: true, rangeText: '1 to half the analysis channels'}),
      S.curve('widthHz', 'Band width', [S.width, halfNyq], S.width, 'Hz',
        {native: 'chanwidth', modes: [2], rangeText: 'one analysis channel to half Nyquist'}),
      S.curve('widthSt', 'Band width', [.5, (...args) => semitones(...args) / 2], 12, 'semitones',
        {native: 'chanwidth', modes: [3], rangeText: '0.5 semitones to half the logarithmic frequency span'}),
      S.curve('invertaroundfrq', 'Inversion centre', [S.width, (...args) => S.nyq(...args) - S.width(...args)], halfNyq, 'Hz',
        {modes: [5], rangeText: 'one channel width to Nyquist minus one channel width'})
    ],
    modules: [...result.modules, {...S.textFile('pitch', 'Pitch data (pitchdata, time from 0 s, 0 to Nyquist in Hz)',
      '0 440\n1 440\n'), modes: [4]}],
    argv: ['bandcnt', 'widthChannels', 'widthHz', 'widthSt', '@module:pitch', 'invertaroundfrq'],
    check(s, ctx) {
      if (!ctx.source) return '';
      if (ctx.mode === 4) {
        const rows = N.rows(ctx.command().tables['/pitch.txt']);
        return rows.length < 2 || rows.some(([t, f, extra], i) => extra !== undefined || !Number.isFinite(t) || !Number.isFinite(f) ||
          f <= 0 || f > ctx.source.rate / 2 || (i === 0 ? t !== 0 : t <= rows[i - 1][0])) ?
          'Use increasing time and positive frequency pairs starting at 0 s.' : '';
      }
      if (ctx.mode === 5) return '';
      const args = [ctx.d, ctx.rate, ctx.source.channels, ctx.source];
      const width = ['widthChannels', 'widthHz', 'widthSt'][ctx.mode - 1];
      const limit = [S.bins(...args), S.nyq(...args), semitones(...args)][ctx.mode - 1];
      if (s.bandcnt * N.extreme(ctx, width, Math.max) >= limit)
        return ctx.mode === 1 ? 'Insufficient channels to accomodate your parameters.' : 'Insufficient bandwidth to accomodate your parameters.';
      return '';
    },
    notes: [{id: 'SPECNU-002', text: 'standalone/specnu.c reads text time/Hz breakpoints in mode 4. Modes 2 and 3 require at least two bands despite the usage text. Mode 5 writes a single inverted analysis.'}]
  });
})();
