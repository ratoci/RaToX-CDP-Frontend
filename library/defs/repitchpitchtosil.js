REPITCH_PLAIN.pitch('pitchtosil', {
  intro: 'Replace pitched windows with silence (−2), leaving unpitched windows (−1) in place.',
  notes: [{id: 'Native refusal', text: 'repitch.c pitch_to_silence sets every window other than NOT_PITCH (−1) to NOT_SOUND (−2), including windows already marked silent. Only a file consisting entirely of unpitched windows gives “No silence inserted.”'}]
});
