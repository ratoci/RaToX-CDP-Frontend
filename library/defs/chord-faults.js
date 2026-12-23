// CHORD-002: the mode 3 buffer accounting skips intermediate chords.
window.CHORD_FAULTS = {
  // Blocks a mode 3 sequence with more than two chords, because CDP would drop the middle ones. A value below −99
  // separates chords.
  checkSequence(pitches) {
    if (pitches.filter(pitch => pitch < -99).length > 1) {
      return 'CDP fault: mode 3 accepts at most two chords here. With a longer sequence, CDP plays only the first and last chord.';
    }
    return '';
  }
};
