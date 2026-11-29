// REVERB engine fault layer. Keep the original native options and validate values CDP can silently misread.
const REVERB_FAULTS = {
  check(ctx) {
    const text = ctx.command().tables['/times.txt'];
    if (text === undefined) return '';
    const values = text.trim().split(/\s+/).map(Number);
    return values.length !== 10 || values.some(value => !Number.isFinite(value) || value <= 0)
      ? 'REVERB-001: Enter exactly ten positive delay times in milliseconds. CDP may otherwise continue with the preset delays or initialise an invalid filter.'
      : '';
  },
  notes: [
    {id: 'REVERB-001', text: 'The delay-time file reader continues when it cannot read ten numbers and does not check the lengths it does read. The page checks six comb and four all-pass delays before rendering.'},
    {id: 'REVERB-002', text: 'The manual describes a dry proportion up to 1. CDP rejects 1, and a zero predelay flag leaves the first reflection at its preset or file time. Set a positive predelay to move the reflections.'}
  ]
};
