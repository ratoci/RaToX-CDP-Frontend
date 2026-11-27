// TSOSCIL-001 · ts_oscil leaves its interpolation pointer at the end after peak measurement.
window.TSOSCIL_FAULTS = {
  check(state, ctx) {
    if (!state.cubic || !state.force || !ctx.curves) return '';
    const lane = ctx.curves.snapshot().parameters.downsample;
    if (lane.value > 0 || (lane.curve && lane.points.length)) {
      return 'CDP fault TSOSCIL-001: cubic interpolation with forced looping can overrun the engine buffer. Turn off cubic interpolation or looping.';
    }
    return '';
  }
};
