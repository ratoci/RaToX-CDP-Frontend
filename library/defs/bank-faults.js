// FILTER BANK · engine-fault layer. Separate from the definition so the faithful page shows what CDP does.
// BANK-003: in mode 4 a negative offset can put bands below 0 Hz. CDP's resonator for a negative frequency has a pole
// outside the unit circle: the output is clipped noise (cdp-wasm 0.7.0: 312,090 overflows for lofrq 100, offset −250).
window.BANK_FAULTS = {
  check(ctx) {
    if (ctx.mode !== 4) return '';
    const {hz, problem} = window.BANK_FRQS(4, ctx.state.lof, ctx.state.hif, ctx.state.offset); if (problem) return '';
    const i = hz.findIndex(h => h < 0); if (i < 0) return '';
    const lof = Math.min(ctx.state.lof, ctx.state.hif);
    return 'CDP fault BANK-003: band ' + (i + 1) + ' would lie at ' + CDP.util.fmt(hz[i], 4) + ' Hz (lofrq × ' + (i + 1) + ' + offset). CDP filters a negative frequency with an unstable resonator and writes clipped noise. Use an offset of at least ' + CDP.util.fmt(-2 * lof, 4) + ' Hz (−2 × lofrq).';
  }
};
