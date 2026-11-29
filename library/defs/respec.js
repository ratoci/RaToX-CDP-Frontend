(() => {
  const {define, modes, integer, choice} = HOUSEKEEP;
  const legalRates = [0, 16000, 22050, 24000, 32000, 44100, 48000, 88200, 96000];
  const channelCounts = [0, 1, 2, 4, 6, 8, 16];
  const settings = {modes: [3]};
  const optional = values => ['Keep source', ...values.slice(1).map(String)];
  define('respec', {
    modes: modes('Resample', 'Convert sample format', 'Reinterpret sample rate or channel count'),
    intro: mode => [
      'Resample the waveform with CDP’s cubic-spline interpolation and write it at the new rate.',
      'Convert 16-bit PCM to 32-bit float or 32-bit float to 16-bit PCM according to the source format.',
      'Set new header properties without resampling or remixing. Changing the sample rate changes pitch and duration. Changing the channel count regroups samples. The WASM engine writes float input as 16-bit in this mode.'
    ][mode - 1],
    params: [
      integer('rate', 'new_samplerate', 'Resample to', [16000, 96000], 48000, {unit: 'Hz', modes: [1]}),
      choice('headerRate', 'srate', 'Set header sample rate', legalRates, 0, 'unchanged or 16000, 22050, 24000, 32000, 44100, 48000, 88200, 96000 Hz',
        {...settings, options: optional(legalRates), flag: '-s', omitWhen: s => !s.headerRate}),
      choice('channels', 'channels', 'Set header channel count', channelCounts, 0, 'unchanged or 1, 2, 4, 6, 8, 16',
        {...settings, options: optional(channelCounts), flag: '-c', common: 'channels', omitWhen: s => !s.channels})
    ],
    argv: ['rate', 'headerRate', 'channels'],
    sourceCheck: (_s, {mode, source}) => mode >= 2 && !(source.bits === 16 || source.type === 3 && source.bits === 32)
      ? 'This mode requires 16-bit PCM or 32-bit float.' : '',
    notes: [{id: 'HOUSEKEEP-RESPEC-001', text: 'Mode 1 accepts any integer sample rate from 16000 to 96000 Hz. Mode 3 rejects unlisted rates, including 64000 Hz, and accepts only the displayed channel counts.'},
      {id: 'HOUSEKEEP-RESPEC-002', text: 'With 32-bit float input in mode 3, the WASM engine writes 16-bit PCM. The installed desktop build failed parameter initialisation on its own mode 2 float output. Mode 2 explicitly converts between the two formats.'}]
  });
})();
