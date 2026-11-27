// WAVE-001: do_synth() in CDP8 dev/synth/wave.c stores the interleaved
// sample count in a signed int. Stop that combination before calling CDP.
window.WAVE_FAULTS = {
  check({sr, chans}, duration) {
    const samples = Math.round(sr * duration) * chans;
    return samples > 0x7fffffff ? 'CDP fault WAVE-001: this duration, sample rate and channel count exceed the native sample-count limit.' : '';
  }
};
