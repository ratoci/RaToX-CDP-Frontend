(() => {
  const S = SPECTRAL;
  const nonNyq = (...args) => Math.floor(S.bins(...args) / 2) * 2;
  S.process('SPECNU', 'specgrids', 'specgrids', 'specgrids', {
    ...SPECNU_PLAIN.analysisSet('Analysis grid', '^out[0-9]+\\.(ana|pvx)$'),
    intro: 'Partition the channel sequence into interleaved groups and write one analysis file per grid.',
    params: [
      S.integer('outfilecnt', 'Output file count', [2, nonNyq], 2, '', {rangeText: '2 to channel count rounded down to an even number'}),
      S.integer('changrouping', 'Adjacent channels in a group', [1, (...args) => nonNyq(...args) / 2], 1, '',
        {rangeText: '1 to half the analysis channels'})
    ],
    argv: ['outfilecnt', 'changrouping'],
    notes: [
      {id: 'Grid divisibility', text: 'specgrids.c setup_specgrids_param_ranges_and_defaults and check_specgrids_param_validity_and_consistency: for N equal to the analysis channel count rounded down to an even integer, outfilecnt × changrouping must divide N exactly. CDP refuses other combinations.'},
      {id: 'Native files', text: 'specgrids.c spec_grids copies groups of adjacent amplitude/frequency pairs into successive interleaved grids and zeroes the remaining pairs, including the uppermost odd channel. Each numbered analysis retains the input window structure. Select an analysis to listen to it or download the set as a ZIP.'}
    ],
    check(s, {source}) {
      const channels = Math.floor((source?.bins ?? 0) / 2) * 2;
      return channels % (s.outfilecnt * s.changrouping) ?
        'Product of parameters must be an exact divisor of inputfile channel-count (' + channels + ').' : '';
    }
  });
})();
