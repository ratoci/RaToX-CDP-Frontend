REPITCH_PLAIN.pitch('interp', {
  modes: SPECTRAL.modes('Glide between valid pitches', 'Hold the previous valid pitch'),
  intro: 'Replace noise or silence with pitch from the neighbouring pitched windows.',
  notes: [{id: 'Interpolation', text: 'repitch.c remove_pitch_zeros: mode 1 interpolates linearly in Hz, not semitones. Mode 2 holds the previous valid pitch across each gap. Leading and trailing gaps receive the nearest valid pitch in both modes. CDP refuses a track with no pitched data.'}]
});
