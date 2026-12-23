// ENGINE_FAULTS · ENVSPEAK engine-fault adaptation layer (CDP page only).
// MODIFIED EDITOR: these functions bend the clean syllable module (CDP.modules.syllables) to known envspeak.c
// faults so that the editor shows what CDP will actually play. Remove this file from EnvSpeak.html when the engine is
// fixed; RTX EnvSpeak does not load it. Register: CDP-interface-modules.md › CDP documentation discrepancy register ›
// ENVSPEAK-001…007. env = {mode, base(mode), repetVaries(), curveVaries(id)} from the module.
window.ENVSPEAK_FAULTS = {
  // ENVSPEAK-002: modes 8/9 copy ratio before reading the curves, so a syllable gets the ratio read at the end of
  // the previous syllable (the first processed syllable gets the value at time 0).
  readsAtStart: id => id === 'ratio',
  readTime: (id, i, off, b) => id === 'ratio' ? (i === off ? 0 : b[i]) : b[i + 1],
  // ENVSPEAK-001: modes 5/6 compute the shrink step len/repet before reading the curves. With repet as a curve the
  // first processed syllable is not repeated, and later syllables use the previous syllable's repet for the step,
  // so only min(current, previous) repeats are audible. A fixed repet is not affected.
  heard(env, id, i, off, v, val, b) {
    const bm = env.base(env.mode);
    if (id !== 'repet' || !(bm === 5 || bm === 6) || !env.repetVaries()) return v;
    return i === off ? 1 : Math.min(v, val(b[i]));
  },
  // Note shown when automation meets a known fault in this mode.
  note(env, bm) {
    if ((bm === 5 || bm === 6) && env.repetVaries()) return ' CDP fault with a repet curve in this mode: the first processed syllable is not repeated, and each repeat is shortened by the repet value of the previous syllable, so where repet rises a syllable repeats only as many times as the one before. The bars show the repeats you will hear. A fixed repet value works as described. RTX EnvSpeak avoids this fault.';
    if ((bm === 8 || bm === 9) && env.curveVaries('ratio')) return ' CDP fault: ratio takes effect one syllable late, so ratio points snap to the start of each syllable. RTX EnvSpeak applies ratio to the syllable it is set on.';
    return '';
  }
};
