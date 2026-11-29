(() => {
  const {define, modes, integer, toggle, wavSet} = HOUSEKEEP;
  define('chans', {
    modes: modes('Extract one channel', 'Extract all channels', 'Silence one channel', 'Mix down to mono', 'Duplicate mono to stereo'),
    intro: mode => [
      'Extract one channel to a mono file named by its channel number.',
      'Write a mono file for every input channel. Select a result to audition it.',
      'Silence the chosen channel. A mono input goes to the opposite side of a stereo result.',
      'Mix the input to mono. The optional polarity inversion applies only to stereo.',
      'Write the mono signal to both channels of a stereo file.'
    ][mode - 1],
    params: [
      integer('channel', 'channo', 'Channel', [1, (_d, _r, channels) => channels], 1, {modes: [1, 3], rangeText: '1 to source channel count'}),
      toggle('invert', '-p', 'Invert channel 2 before summing', {modes: [4], note: 'stereo only'})
    ],
    argv: mode => mode === 1 ? ['channel', '@out'] : mode === 2 ? ['@out'] : ['channel', 'invert'],
    outputPath: mode => mode <= 2 ? '' : '/out.wav',
    outPattern: '^(?:in_c[0-9]+|out)\\.wav$',
    modules: wavSet('Audition output channel'),
    sourceCheck: (_s, {source, mode}) => {
      if (mode === 4 && source.channels < 2) return 'This mode needs a multichannel source.';
      if (mode === 5 && source.channels !== 1) return 'This mode needs a mono source.';
      return '';
    }
  });
})();
