// FILTER ITERATED · engine-fault layer (see docs/CDP-interface-modules.md, FILTER ITERATED findings).
// ITERATED-001: create_fltiter_buffer() (ap_filter.c) takes the buffer size from CDP_MEMORY_BBSIZE
// (osbind.c: kilobytes, default 1024, at most 20480) and subtracts what the source needs from an unsigned
// size_t. If the source needs more, the value wraps and the read fails ("Failed to read all of source file").
// The page sets CDP_MEMORY_BBSIZE for the run when the default is too small: a CDP-supported fix that
// leaves the output unchanged (identical samples where the default works).
// ITERATED-002: a delay under half a sample rounds to 0 samples and CDP never finishes.
window.ITERATED_FAULTS = {
  DEFAULT_KB: 1024, MAX_KB: 20 * 1024, SAFETY: 512,
  // Floats the buffer must hold: two copies of the source plus the overflow buffer (create_fltiter_buffer).
  floatsNeeded(src, pshift) {
    const chans = src.channels, insams = Math.round(src.d * src.rate) * chans;
    const space = insams + (pshift > 0 ? chans : 0);
    const ovflw = pshift > 0 ? Math.round((insams / chans) * 2 ** (pshift / 12)) * chans + chans + this.SAFETY : space + this.SAFETY;
    return 2 * space + ovflw;
  },
  fits(src, pshift, kb) { return this.floatsNeeded(src, pshift) <= Math.floor(kb * 1024 / 4); },
  // The environment for the run: none when CDP's default works.
  env(src, pshift) { return !src || this.fits(src, pshift, this.DEFAULT_KB) ? null : {CDP_MEMORY_BBSIZE: String(this.MAX_KB)}; },
  // Longest source, in seconds, that fits the largest buffer CDP allows.
  maxSeconds(src, pshift) {
    const floats = Math.floor(this.MAX_KB * 1024 / 4), k = pshift > 0 ? 2 ** (pshift / 12) : 1;
    return (floats - 3 * this.SAFETY) / ((2 + k) * src.channels) / src.rate;
  },
  check(s, ctx) {
    const src = ctx.source; if (!src) return '';
    if (Math.round(s.delay * src.rate) < 1) return 'CDP fault: a delay of ' + Number(s.delay.toPrecision(3)) + ' s is ' + CDP.util.fmt(s.delay * src.rate, 3) + ' samples, under half a sample. CDP rounds it to 0 samples and never finishes. Use a longer delay.';
    if (!this.fits(src, s.pshift, this.MAX_KB)) return 'CDP fault: the source is too long for FILTER ITERATED. Even with the largest buffer CDP allows (CDP_MEMORY_BBSIZE 20480), it fails above about ' + CDP.util.fmt(this.maxSeconds(src, s.pshift), 3) + ' s for this source' + (s.pshift > 0 ? ' and pitch shift' : '') + '. Use a shorter source' + (s.pshift > 0 ? ' or a smaller pitch shift' : '') + '.';
    return '';
  },
  transform(cmd, ctx) { const env = this.env(ctx.source, ctx.state.pshift); return env ? {...cmd, env} : cmd; }
};
