// WAVE-001 also affects NOISE and SILENCE, which share CDP8 do_synth().
// SILENCE-001: a short duration can round to zero frames with a success exit.
window.SYNTH_FAULTS = {
  check({sr, chans}, duration, silent = false) {
    const frames = Math.round(sr * duration);
    if (frames * chans > 0x7fffffff) return 'CDP fault WAVE-001: this duration, sample rate and channel count exceed the native sample-count limit.';
    if (silent && !frames) return 'CDP fault SILENCE-001: the duration rounds to zero output frames. Use at least ' + CDP.util.cdpNumber(.5 / sr) + ' s at this sample rate.';
    return '';
  }
};
