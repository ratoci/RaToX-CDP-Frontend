// SWEEPING_FAULTS · FILTER SWEEPING engine-fault layer (CDP page only).
// MODIFIED EDITOR: blocks settings that make CDP write a broken file. Remove this file from Sweeping.html when the
// engine is fixed. Uses the VARIABLE-002 stability limit (defs/variable-faults.js): SWEEPING runs the same
// state-variable filter, and its frequency moves along the sweep path (defs/filter-response.js, SWEEP_PATH).
// Checked with cdp-wasm 0.7.0: acuity 0.0001, sweep 100–15000 Hz writes 115,385 NaN samples; 100–13000 Hz is clean.
window.SWEEPING_FAULTS = {
  check(ctx, path) {
    if (!window.VARIABLE_FAULTS || !path || ctx.curves.problem()) return '';
    for (let k = 0; k < path.times.length; k++) {
      const t = path.times[k], q = ctx.curves.valueAt('acuity', t), f = path.frq[k];
      if (window.VARIABLE_FAULTS.unstable(q, Math.abs(f), ctx.rate)) return 'CDP fault SWEEPING-003: at ' + CDP.util.seconds(t) + ' the sweep reaches ' + CDP.util.fmt(f, 6) + ' Hz, above the stable limit of ' + Math.floor(window.VARIABLE_FAULTS.limitHz(q, ctx.rate)) + ' Hz for acuity ' + CDP.util.fmt(q, 4) + ' (VARIABLE-002). CDP would write invalid samples. Lower hifrq or the acuity.';
    }
    return '';
  }
};
