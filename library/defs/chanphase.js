HOUSEKEEP.define('chanphase', {
  program: 'chanphase',
  intro: 'Invert the polarity of a single channel while retaining every other channel.',
  params: [HOUSEKEEP.integer('channel', 'channel', 'Channel to invert', [1, (_d, _r, channels) => Math.min(16, channels)], 1,
    {rangeText: '1 to source channel count, up to 16'})],
  argv: ['channel']
});
