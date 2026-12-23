// SUBMIX MIX · the mixfile editor pilot (cdp-lib/maquette.js, archive/working-papers/design-notes/mixfile-editor-design.md).
// submix mix mixfile outsndfile [-sSTART] [-eEND] [-gATTENUATION] [-a] (parstruct.c: "seg" ddd, "a"; tklib1.c: start and
// end 0 to the mix duration, attenuation 0–1, default end = mix duration).
(function () {
  const S = window.SUBMIX_COMMON;
  const mix = () => CDP.page?.module('maquette');
  const mixEnd = () => mix()?.duration() || 32767;
  CDP.process({
    key: 'submixmix', ...SUBMIX_CMD('submix', 'mix'), title: 'SUBMIX MIX', processId: 'cdp.submix.mix',
    paths: S.paths('MIX', 'submix mix'), manual: 'submixmix', input: 'none', downloadSuffix: 'submix-mix',
    intro: 'Mixes sounds as a mixfile instructs. Each line of the mixfile is a block in the maquette: x is its entry time; the view sets what the height shows (pan, level, or a free place). The mixfile text below is what CDP reads.',
    modules: [{use: 'maquette', format: 'standard', gainField: 'gain', program: 'submix'}],
    params: [
      {id: 'start', flag: '-s', native: 'START', desc: 'Mix start', type: 'number', unit: 's', range: [0, mixEnd], rangeText: '0 s to before the mix end, for testing',
        init: 0, omitWhen: s => s.start === 0, value: s => CDP.util.cdpNumber(s.start)},
      {id: 'end', flag: '-e', native: 'END', desc: 'Mix end', type: 'number', unit: 's', range: [0, mixEnd], rangeText: 'after the start, up to the mix end; blank = mix end',
        init: null, optional: true, value: s => CDP.util.cdpNumber(s.end)},
      {id: 'gain', flag: '-g', native: 'ATTENUATION', desc: 'Attenuation', type: 'number', range: [0, 1], rangeText: 'above 0 to 1, 1 = none', init: 1, common: 'gain',
        omitWhen: s => s.gain === 1, value: s => CDP.util.cdpNumber(s.gain)},
      {id: 'alt', flag: '-a', type: 'switch', desc: 'Alternative mix algorithm, slower, may avoid clipping'}
    ],
    argv: ['@module:maquette', '@out', 'start', 'end', 'gain', 'alt'],
    // The sounds are staged under their own names; only the mixfile goes on the command line.
    transformCommand: (cmd, ctx) => { const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))}; },
    check(state) {
      if (!(state.gain > 0)) return 'Attenuation (-g) must be above 0.';
      if (state.end !== null && state.end <= state.start) return 'Mix end (-e) must be after the mix start (-s): CDP stops with “Mix starts after it ends”.';
      return '';
    },
    notes: [
      S.note('SUBMIX-011', 'Engine fault (setupmix.c check_right_pan). In a stereo line, CDP reads the right channel’s pan word C as 0.5, not centre (the left channel’s C is 0). Verified: “1 L 1 C” renders the same as “1 L 1 0.5”. The page draws such a channel at 0.5 and writes numbers when you move it.'),
      S.note('Mixfile rules', 'Behaviour, verified with cdp-wasm 0.7.0. A line starting with ; is a comment (a muted line in the maquette). Levels are gains or dB (-6dB), never negative. Pans are numbers (beyond ±1 = hard and quieter) or L, C, R. SUBMIX mixes only mono and stereo sounds, all at one sample rate. A file name with a space, or without an extension, refuses the whole mixfile. Silence before the first entry is skipped: the output starts at the first sound. Mono sounds without pan, or all panned hard to one side, give a mono output; otherwise stereo.'),
      S.note('Names', 'The page stages every sound under its CDP name: its file name with characters CDP cannot read replaced by _, ending in .wav. The mixfile and the ZIP use the same names, so the ZIP renders in a folder with submix mix as it does here.')
    ]
  });
})();
