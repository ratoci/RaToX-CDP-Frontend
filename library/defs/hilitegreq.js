(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitegreq', 'hilite', 'greq', {
    ...S.result('HiliteGreq analysis'),
    intro: "Pass or reject frequency bands with a shared width or individual widths.",
    params: [S.toggle('reject', '-r', 'Reject the selected bands')],
    argv: ['@module:filtfile', 'reject'],
    modes: S.modes('Shared bandwidth', 'Individual bandwidths'), dataPanel: true,
    modules: [...S.result('Graphic EQ analysis').modules,
      {...S.textFile('filtfile', 'Filter bands (filtfile, bandwidth in octaves, centre in Hz)', ''),
        initFor: mode => mode === 1 ? '0.5\n400\n1000\n2500\n' : '400 0.5\n1000 1\n2500 0.5\n'}]
  });
})();
