// ENVEL CURTAIL exposes all six combinations of endpoint and slope.
(() => {
  const {define, number, shape, timeType, timeValue} = ENVEL;
  const ends = [1, 4], lengths = [2, 5];
  // Converts a time field to seconds for the current mode (seconds, samples, or start plus duration).
  const seconds = (s, id, ctx) => {
    if (ctx.mode <= 3) return timeValue(s, id, ctx);
    if (ctx.mode === 5 && id === 'duration') return Math.min(ctx.d, s.start + s.duration);
    return s[id];
  };
  define('curtail', {
    intro: mode => mode <= 3
      ? 'Fade to zero at a chosen end time, after a chosen length, or at the source end.'
      : 'Fade with a double exponential slope. These modes use seconds.' +
        (mode === 5 ? ' CDP receives the calculated end time.' : ''),
    modes: ['Start and end times', 'Start and duration', 'Start to end of source',
      'Start and end times, double exponential', 'Start and duration, double exponential', 'Start to end of source, double exponential'].map(label => ({label})),
    params: [
      number('start', 'fadestart', 'Fade start', [0, d => d], d => d / 3, {unit: 's', rangeText: '0 to before source end in seconds', value: (s, c) => seconds(s, 'start', c)}),
      number('end', 'fadeend', 'Fade completion', [0, d => d], d => d * .8, {unit: 's', rangeText: 'after fade start to source end in seconds', modes: ends, value: (s, c) => seconds(s, 'end', c)}),
      number('duration', 'fade-dur', 'Fade duration', [0, d => d], d => d / 3, {unit: 's', rangeText: 'above 0 to source duration in seconds', modes: lengths, value: (s, c) => seconds(s, 'duration', c), common: 'duration'}),
      shape('envtype', 'envtype', 'Fade slope', {modes: [1, 2, 3]}), {...timeType, modes: [1, 2, 3]}
    ],
    argv: ['start', 'end', 'duration', 'envtype', 'times'],
    transformCommand(cmd, ctx) {
      if (ctx.mode > 3) cmd.argv.push('-t0');
      return cmd;
    },
    notes: [ENVEL_FAULTS.curtail, ENVEL_FAULTS.curtailLength],
    check(s, c) {
      if (s.start >= c.d) return 'Fade start must be before the source end.';
      if (ends.includes(c.mode) && s.end - s.start <= 256 / (c.rate * c.source.channels)) return 'Leave more than one CDP sector (256 samples) between fade start and end.';
      if (lengths.includes(c.mode) && s.duration <= 0) return 'Fade duration must be positive.';
      return '';
    }
  });
})();
