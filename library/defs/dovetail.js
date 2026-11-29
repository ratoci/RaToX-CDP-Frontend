// ENVEL DOVETAIL edits fade lengths in seconds and can export both native sample clocks.
(() => {
  const {define, number, shape, timeType, timeValue} = ENVEL;
  define('dovetail', {
    intro: 'Fade the start and end of a sound. The two fades use independent shapes in mode 1.',
    modes: [{label: 'Choose both slopes'}, {label: 'Double exponential'}],
    params: [
      number('start', 'infadedur', 'Fade in', [0, d => d], d => Math.min(.1, d / 3), {unit: 's', rangeText: '0 to source duration in seconds', value: (s, c) => timeValue(s, 'start', c)}),
      number('end', 'outfadedur', 'Fade out', [0, d => d], d => Math.min(.2, d / 3), {unit: 's', rangeText: '0 to source duration in seconds', value: (s, c) => timeValue(s, 'end', c)}),
      shape('intype', 'intype', 'Fade-in slope', {modes: [1]}),
      shape('outtype', 'outtype', 'Fade-out slope', {modes: [1]}),
      timeType
    ],
    argv: ['start', 'end', 'intype', 'outtype', 'times'],
    check(s, c) {
      if (!s.start && !s.end) return 'At least one fade must have a positive duration.';
      if (s.start + s.end > c.d) return 'The start and end fades must fit within the source.';
      return '';
    }
  });
})();
