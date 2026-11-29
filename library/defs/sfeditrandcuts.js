// SFEDIT RANDCUTS · definition for cdp-lib
// CDP: sfedit randcuts infile average-chunklen scattering
// No output name: the outputs are named after the input with _0, _1 … added (in.wav → in_0.wav …). chunklen from
// 3 × 256 × channels samples to half the duration; scattering 0–8 (cdp2k/tklib1.c, RANDCUTS). Random (clock seed).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditrandcuts', ...SFEDIT_CMD('sfedit', 'randcuts'), title: 'SFEDIT RANDCUTS', processId: 'cdp.sfedit.randcuts',
    paths: S.paths('RANDCUTS', 'sfedit randcuts'), manual: 'sfeditrandcuts', output: '', dataPanel: true,
    intro: 'Cuts the whole source into pieces at random times, each piece into its own file.',
    params: [{id: 'chunklen', native: 'average-chunklen', type: 'number', desc: 'Average length of the pieces', unit: 's',
      range: [(_d, r, ch) => 256 * 3 * (ch || 1) / r, d => d / 2 - 2e-6], rangeText: '768 × channels ÷ sample rate to half the source duration', init: .3},
      {id: 'scatter', native: 'scattering', type: 'number', desc: 'Variation of the lengths', range: [0, 8], rangeText: '0–8', init: 1}],
    modules: [{use: 'numberedWavs', label: 'Piece'}],
    outputPath: () => '', outPattern: '^in_\\d+\\.wav$',
    argv: ['@out', 'chunklen', 'scatter'],
    notes: [S.note('RANDCUTS-001', 'CDP takes no output name: it names the pieces after the input file with _0, _1 … (in_0.wav …), as the manual says; the usage text still says the name is shortened by one letter. Each render differs (clock seed).')]
  });
})();
