// CHORD-002: the mode 3 buffer accounting skips intermediate chords.
window.CHORD_FAULTS = {
  checkSequence(pitches) {
    if (pitches.filter(pitch => pitch < -99).length > 1) {
      return 'CDP fault CHORD-002: mode 3 accepts at most two chords here. With a longer sequence, CDP plays only the first and last chord.';
    }
    return '';
  }
};
