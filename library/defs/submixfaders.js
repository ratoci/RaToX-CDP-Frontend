(() => {
  const N = SUBMIX_PLAIN;
  N.process('faders', {
    intro: 'Mix time-varying shares of the input sounds. CDP scales the shares at each timepoint to sum to one. The overall gain can be constant or time-varying.',
    timeline: {init: d => d, sectionTitle: 'Mix gain timeline'}, dataPanel: true,
    params: [{id: 'envelope', native: 'envelope-data', desc: 'Overall mix gain', unit: '×', type: 'curve',
      range: [0, 256], init: 1, view: [0, 2], common: 'gain'}],
    modules: [N.many(), N.text('balance', 'Relative levels (balance-data, seconds from 0, one nonnegative gain per source, positive total)', '0 1 1\n1 1 0\n'),
      {use: 'multichannelMonitor'}],
    argv: ['@module:balance', 'envelope'],
    check(_s, ctx) {
      const rows = N.rows(ctx.command().tables['/balance.txt']);
      const width = ctx.module('labelledSources').list().length + 1;
      if (!rows.length) return 'No data in textdata file /balance.txt.';
      if (rows.some(row => row.length !== width || row.some(x => !Number.isFinite(x))))
        return 'Each balance timepoint must give one level per loaded sound.';
      if (rows[0][0] !== 0) return 'Data in balance file must begin at time zero.';
      for (let i = 0; i < rows.length; i++) {
        const [time, ...levels] = rows[i];
        if (i && time < rows[i - 1][0] + 1 / ctx.rate) return 'Times in balance file must increase by at least one source sample frame.';
        if (levels.some(v => v < 0)) return 'Negative gain values are not permitted in the balance file.';
        if (!levels.some(v => v > 0)) return 'All levels are zero at balance timepoint ' + (i + 1) + '.';
      }
      return '';
    },
    notes: [SUBMIX_COMMON.note('SUBMIX-008', 'submix/ap_mix.c reads the balance file plus a fixed gain or breakpoint file for envelope-data. FADERS mixes matched channel counts. Its text reader checks later times against the first time only; the editor asks for increasing timepoints.')]
  });
})();
