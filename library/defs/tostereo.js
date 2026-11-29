(() => {
  const {define, field, integer} = HOUSEKEEP;
  const time = {unit: 's', rangeText: '0 to source duration in seconds'};
  const span = [0, duration => duration];
  define('tostereo', {
    program: 'tostereo', refreshInitials: true,
    intro: 'Move a stereo WAV from a mono mix to stereo between two source positions. Reverse their order to converge from stereo to mono. With more than two output channels, a centre channel can fork to its two neighbours.',
    params: [
      field('start', 'start', 'Start of divergence', span, 0, time),
      field('end', 'end', 'End of divergence', span, duration => duration, time),
      integer('channels', 'ochans', 'Output channels', [2, 16], 2, {flag: '-o', common: 'channels', omitWhen: s => s.channels === 2}),
      integer('left', 'leftchan', 'Left or centre output', [0, 16], 0, {flag: '-l', rangeText: 'unset (0) or 1–16, within output count', omitWhen: s => !s.left}),
      integer('right', 'rightchan', 'Right output', [0, 16], 0, {flag: '-r', rangeText: 'unset (0) or 1–16, within output count', omitWhen: s => !s.right}),
      field('mix', 'mixlev', 'Level of each channel in mono', [0, 1], 0, {flag: '-m', unit: 'linear', rangeText: '0 for automatic, or 0.5–1', omitWhen: s => !s.mix})
    ],
    argv: ['start', 'end', 'channels', 'left', 'right', 'mix'],
    markers: ['start', 'end'].map(id => ({id, get: s => s[id], set: (s, t) => { s[id] = t; }, scale: (s, k) => { s[id] *= k; }})),
    sourceCheck: (_s, {source}) => source.channels !== 2 ? 'Load a stereo WAV.' : '',
    check: s => {
      if (Math.abs(s.start - s.end) < .000002) return 'Choose distinct start and end times.';
      if (s.mix > 0 && s.mix < .5) return 'Set the mono mix level to 0 for automatic, or 0.5–1.';
      if (s.channels === 2 && !s.left && !s.right) return '';
      if (!s.left || (s.channels === 2 && !s.right)) return 'Set both output channels for stereo, or a centre channel for multichannel fork.';
      if (s.left > s.channels || s.right > s.channels) return 'Choose routing channels within the output channel count.';
      return s.left === s.right ? 'Choose different left and right output channels.' : '';
    },
    notes: [{id: 'TOSTEREO-001', text: 'The right output selector’s unset state omits -r. This triggers the documented fork when a centre channel is set and the output has more than two channels. CDP rejects an explicit -r0.'}]
  });
})();
