// SYNTH CLICKS · preflight for unsafe score inputs in dev/synth/ap_synthesis.c.
window.CLICKS_FAULTS = {
  // Text added to CDP's error when the failure matches a known fault.
  errorHint(state, mode, error) {
    const offset = mode === 1 ? state.startTime > 0 : state.startLine > 1;
    const memoryTrap = /out of bounds|memory access|unreachable/i.test(error);
    const lineTimesError = state.lineTimes && /Anomaly in data about timing of data lines/i.test(error);
    if (lineTimesError) return '\nCDP fault: turn off Print score line times or move the start earlier.';
    if (offset && memoryTrap) return '\nCDP fault: render from the beginning of the score.';
    return '';
  },
  check(text, state, mode) {
    const {zero} = state;
    const lines = text.split('\n');
    const rows = lines.filter(line => line.trim() && !line.trimStart().startsWith(';'));
    // CLICKS-001: the reader dereferences an unallocated array when it finds no data.
    if (!rows.length) return 'Enter at least one numbered score line.';
    // CLICKS-004: fgets and the default accent pattern use 200-byte buffers.
    const encoder = new TextEncoder();
    if (lines.some(line => encoder.encode(line).length > 198 || line.includes('\0'))) {
      return 'CDP fault: use at most 198 bytes per score line and omit NUL characters.';
    }
    if (rows.some(line => Number(line.match(/^\s*\S+\s+\S+\s+(\d+):/)?.[1]) > 199)) {
      return 'CDP fault: keep the meter numerator at or below 199.';
    }
    // CLICKS-004: line offsets index the score time array without a bounds check.
    if (zero !== null && zero > rows.length) return 'Music start (-z zero) must refer to a numbered line in this score.';
    // CLICKS-002: gen_clicktrack advances the allocated click-data pointer when skipping early clicks.
    if (mode === 1 ? state.startTime > 0 : state.startLine > 1) {
      return 'CDP fault: use start time 0 or start line 1 to avoid a memory trap.';
    }
    return '';
  }
};
