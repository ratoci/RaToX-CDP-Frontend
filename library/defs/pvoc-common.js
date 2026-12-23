// PVOC and FTURANAL page conventions and analysis settings from CDP8.
(() => {
  const {cdpNumber} = CDP.util;
  // FFT points and overlap, shared by the PVOC pages. CDP's defaults are left out of the command.
  const fft = (rangeText = '2–32768, odd values round up to even') => [
    {id: 'points', flag: '-c', native: 'points', desc: 'FFT points', type: 'integer', range: [2, 32768], init: 1024,
      rangeText, omitWhen: s => s.points === 1024},
    {id: 'overlap', flag: '-o', native: 'overlap', desc: 'Overlap factor', type: 'integer', range: [1, 4], init: 3,
      omitWhen: s => s.overlap === 3}
  ];
  const actualPoints = value => value + value % 2;
  const number = (id, flag, desc, range, init, unit, extra) =>
    ({id, native: id, flag, desc, range, init, unit, type: 'number', value: s => cdpNumber(s[id]), ...extra});
  // Registers one PVOC page.
  const process = (program, argv0, key, def) => {
    const title = (program + ' ' + argv0).toUpperCase();
    CDP.process({key, title, processId: 'cdp.' + program + '.' + argv0, program, argv0, engine: [program],
      paths: {cdp: 'Spectral domain › PVOC › ' + (program === 'pvoc' ? argv0.toUpperCase() : title), command: program + ' ' + argv0}, manual: key, ...def});
  };
  window.PVOC_FIELDS = {fft, actualPoints, number, process};
})();
