// PULSERSYNTH-001 · Mode 1 in the shipped WebAssembly engine divides by zero.
window.PULSERSYNTH_FAULTS = {
  // Text added to CDP's error when the fixed-spectrum fault is the likely cause.
  errorHint(ctx, error) {
    return ctx.mode === 1 && !ctx.module('pulserFixedSpectrum').enabled && /divide by zero|memory|bounds|unreachable/i.test(error) ?
      '\nCDP fault: enable Render fixed spectrum through mode 2.' : '';
  },
  // Fault layer: a fixed spectrum is sent through mode 2, which renders it without the fault.
  transform({argv, tables}, ctx) {
    if (ctx.mode !== 1 || !ctx.module('pulserFixedSpectrum').enabled) return null;
    const {rowsIn, cdpNumber} = SYNTH_FIELDS;
    const spectrum = rowsIn(ctx, 'fixed').map(line => line.split(/\s+/).join(' ')).join(' ');
    const file = '/fixed.txt';
    return {argv: [argv[0], '2', ...argv.slice(2)],
      tables: {...tables, [file]: '0 ' + spectrum + '\n' + cdpNumber(ctx.duration) + ' ' + spectrum + '\n'}};
  },
  // Checks the fixed spectrum: partial number and level on each row.
  fixedProblem(ctx) {
    const rows = SYNTH_FIELDS.rowsIn(ctx, 'fixed').map(line => line.split(/\s+/).map(Number));
    if (!rows.length || rows.some(([partial, level, ...rest]) =>
      rest.length || !(partial >= 1 && partial <= 64) || !Number.isFinite(level) || Math.abs(level) > 1)) {
      return 'Enter one partial (1–64) and signed level (−1 to 1) per row.';
    }
    return '';
  }
};

// MODULE: fault switch. Lets the user turn the mode 2 route off and hear CDP's own result.
CDP.modules.pulserFixedSpectrum = function (ctx) {
  const {el} = CDP.util;
  const input = el('input', {type: 'checkbox', checked: true});
  const label = el('label', {}, input, ' Render fixed spectrum through mode 2');
  input.onchange = () => { ctx.markChanged(); ctx.update(); };
  return {
    mount(holder) { holder.append(label); },
    update() { label.hidden = ctx.mode !== 1; },
    get enabled() { return input.checked; },
    save: () => ({fixedSpectrumThroughMode2: input.checked}),
    restore(preset) { input.checked = preset.fixedSpectrumThroughMode2 !== false; }
  };
};
