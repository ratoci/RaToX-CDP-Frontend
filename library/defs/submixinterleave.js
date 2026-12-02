// SUBMIX INTERLEAVE · one mono input per output channel, in list order.
(function () {
  const S = window.SUBMIX_COMMON;

  CDP.process({
    key: 'submixinterleave', ...SUBMIX_CMD('submix', 'interleave'), title: 'SUBMIX INTERLEAVE', processId: 'cdp.submix.interleave',
    paths: S.paths('INTERLEAVE', 'submix interleave'), manual: 'submixinterleave', output: '',
    intro: 'Places each mono sound on its own output channel in the listed order. Shorter sounds are padded with silence to the length of the longest.',
    modules: [S.sources(list => {
      if (list.length > 1000) return 'INTERLEAVE accepts at most 1000 input sounds.';
      const nonMono = list.findIndex(f => f.channels !== 1);
      return nonMono < 0 ? '' : 'Sound ' + (nonMono + 1) + ' must be mono.';
    }, {
      roles: ['First sound (sndfile1, mono)', 'Second sound (sndfile2, mono)'],
      more: n => 'Sound ' + n + ' (sndfile' + n + ', mono)',
      min: 2, swap: false, title: 'Input sounds (sndfile1 … sndfileN, 2–1000 mono sounds, WAV output succeeds through 999)'
    })],
    params: [], argv: [],
    readout: (_s, ctx) => {
      const channels = ctx.module('labelledSources').list().length;
      return 'Output: ' + channels + ' channels, in source order.';
    },
    notes: [
      S.note('SUBMIX-006', 'Engine and documentation. The usage example lists up to four files. The process limit is 1000 mono files; short sources rendered through 999 in WASM. At 1000, the WAV writer reported “Cannot open output file /out.wav”. The page exposes the process limit.'),
      S.note('SUBMIX-007', 'Engine. With a variable-length source list, CDP does not read the -f float-output prefix in the output position. The page sends a plain output name and uses CDP’s default sample format.')
    ]
  });
})();
