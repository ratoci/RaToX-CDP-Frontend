// CLICKNEW native faults in CDP8 dev/standnew/clicknew.c.
window.CLICKNEW_FAULTS = {
  check({sr, float}, onsets) {
    // CLICKNEW-001: float output contains NaNs and samples scaled as 16-bit integers.
    if (float) return 'CDP fault CLICKNEW-001: float output contains invalid samples. Choose 16-bit PCM.';
    // CLICKNEW-002: overlapping pulses overwrite earlier samples and can address a previous buffer.
    if (onsets.some((time, i) => i && Math.round(time * sr) - Math.round(onsets[i - 1] * sr) < 21)) {
      return 'CDP fault CLICKNEW-002: consecutive clicks need at least 21 frames between them at the selected sample rate.';
    }
    return '';
  }
};
