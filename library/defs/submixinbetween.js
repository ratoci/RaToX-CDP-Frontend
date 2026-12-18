(() => {
  const N = SUBMIX_PLAIN;
  N.process('inbetween', {
    intro: 'Produce a series of weighted mixes of the two sources. Each ratio specifies the contribution of the second sound.',
    modes: [{label: 'Evenly spaced ratios'}, {label: 'Ratios from a text file'}],
    params: [{...N.count, modes: [1]}], dataPanel: true,
    modules: [SUBMIX_COMMON.sources(([a, b]) => a.channels === b.channels ? '' : 'Both input sounds must have the same channel count.'),
      {...N.text('ratios', 'Second-source ratios (ratios, 1–999 values from 0 to 1)', '0.25\n0.5\n0.75\n'), modes: [2]},
      {use: 'numberedWavs'}, {use: 'multichannelMonitor'}],
    argv: ['count', '@module:ratios'],
    outPattern: N.numbered,
    check(_s, ctx) {
      if (ctx.mode !== 2) return '';
      const ratios = N.rows(ctx.command().tables['/ratios.txt']).flat();
      if (!ratios.length || ratios.length > 999) return 'Supply between 1 and 999 inbetween ratios.';
      if (ratios.some(v => !Number.isFinite(v) || v < 0 || v > 1)) return 'Inbetween value out of range (0–1).';
      return '';
    },
    notes: [SUBMIX_COMMON.note('SUBMIX-009', 'submix/ap_mix.c reads a file in mode 2. A single ratio is a one-value file. Odd counts and custom ordering work; output files follow the supplied order.')]
  });
})();
