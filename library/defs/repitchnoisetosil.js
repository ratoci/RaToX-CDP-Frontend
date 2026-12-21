REPITCH_PLAIN.pitch('noisetosil', {
  intro: 'Replace unpitched windows (−1) with silence (−2).',
  notes: [{id: 'Native refusal', text: 'repitch.c unpitch_to_silence changes only windows marked NOT_PITCH (−1), preserving pitch and existing silence. When none of those windows exist, CDP refuses the operation with “No silence inserted.”'}]
});
