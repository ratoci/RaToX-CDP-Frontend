// MODIFY LOUDNESS · definition for cdp-lib
// CDP: modify loudness 1 infile outfile gain          modify loudness 2 infile outfile gain (dB)
//      modify loudness 3 infile outfile [-llevel]     modify loudness 4 infile outfile [-llevel]
//      modify loudness 5 infile infile2 outfile       modify loudness 6 infile outfile
//      modify loudness 7 infile infile2 [infile3 …]   modify loudness 8 infile infile2 [infile3 …] outfile
//      modify loudness 11 infile outfile envfile      modify loudness 12 infile outfile envfile (dB)
// Ranges: cdp2k/tklib1.c (gain 0–32767, dB −96 to 96, level 1/32767–1, default 0.9); envfile: read_loudness() in
// modify/ap_modify.c (first time 0, times rising, gains not negative; mode 12 values in dB). gain_process() in
// modify/gain.c stretches the envfile times so that its last time falls at the end of the sound.
// Modes 9 and 10 are not in the usage text (LOUDNESS-001); the page offers 1–8, 11 and 12.
(function () {
  const D = window.MODIFY_COMMON;
  const many = [7, 8], multi = [5, 7, 8];
  CDP.process({
    key: 'loudness', ...MODIFY_CMD('modify', 'loudness'), title: 'LOUDNESS', processId: 'cdp.modify.loudness',
    paths: D.paths('LOUDNESS', 'modify loudness'), manual: 'loudness', dataPanel: true, timeline: D.timeline,
    intro: 'Changes the level of a sound: by a gain factor or in dB (either may vary in time), to a set peak level, to the peak of a second sound, or by an envelope stretched to the length of the sound. Modes 7 and 8 compare several sounds: find the loudest, or bring every sound to its level.',
    modes: [{label: 'Gain factor (GAIN)'}, {label: 'Gain in dB (dBGAIN)'}, {label: 'Normalise, raise only (NORMALISE)'}, {label: 'Force peak level (FORCE LEVEL)'},
      {label: 'Match the peak of a second sound (BALANCE)'}, {label: 'Invert phase (INVERT PHASE)'}, {label: 'Find the loudest sound (FIND LOUDEST)'},
      {label: 'Bring every sound to the level of the loudest (EQUALISE)'}, {label: 'not offered'}, {label: 'not offered'},
      {label: 'Gain envelope stretched to the sound (PROPORTIONAL)'}, {label: 'dB envelope stretched to the sound (PROPORTIONAL dB)'}],
    onlyModes: [1, 2, 3, 4, 5, 6, 7, 8, 11, 12],
    params: [
      {id: 'gain', native: 'gain', type: 'curve', desc: 'Gain factor', range: [0, 32767], rangeText: '0–32767, 1 = unchanged', init: 1, view: [0, 2], modes: [1]},
      {id: 'dbgain', native: 'gain', type: 'curve', desc: 'Gain', unit: 'dB', range: [-96, 96], rangeText: '−96 to 96 dB', init: 0, view: [-24, 24], modes: [2]},
      {id: 'level', native: 'level', flag: '-l', type: 'number', desc: 'Peak level', range: [1 / 32767, 1], rangeText: '1/32767–1', init: .9, modes: [3, 4]},
      {id: 'envgain', native: 'envfile', type: 'curve', desc: 'Gain envelope', range: [0, 32767], rangeText: 'gain factors, 0 or more', init: 1, view: [0, 2],
        alwaysFile: true, extendToDuration: true, modes: [11]},
      {id: 'envdb', native: 'envfile', type: 'curve', desc: 'Gain envelope', unit: 'dB', range: [-96, 96], rangeText: 'dB values', init: 0, view: [-24, 12],
        alwaysFile: true, extendToDuration: true, modes: [12]}
    ],
    modules: [
      {use: 'labelledSources', modes: multi, byMode: {
        5: {roles: ['Sound to change (infile)', 'Sound with the peak to match (infile2)'], swap: true, title: 'Input sounds'},
        7: {roles: ['Sound 1 (infile)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds to compare'},
        8: {roles: ['Sound 1 (infile)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds to equalise'}}},
      {use: 'printedResult', modes: [7], name: 'loudest.txt'},
      {use: 'textResult', modes: [7], label: 'Text printed by CDP', name: 'loudest.txt',
        // Status text for the mode that reports the loudest file.
        summary: text => {
          const m = /loudest file is (\S+) with level ([\d.]+) \(([-\d.]+) dB\)/.exec(text);
          const name = m && CDP.page.module('labelledSources').nameOf(m[1]);
          return m ? 'Rendered · loudest: ' + (name || m[1]) + ' · peak ' + m[2] + ' (' + m[3] + ' dB)' : 'Rendered';
        }},
      {use: 'numberedWavs', modes: [8], label: 'Equalised sound'}
    ],
    textResult: m => m === 7,
    // LOUDNESS-002: with a list of sources CDP does not recognise the -f prefix, so modes 7–8 write the sources' format.
    outputPath: m => m === 7 ? '' : m === 8 ? '/out.wav' : '-f/out.wav',
    outPattern: m => m === 8 ? '^out\\d*\\.wav$' : undefined,
    argv: m => m === 7 ? ['@out'] : ['gain', 'dbgain', 'level', 'envgain', 'envdb'],
    renderLabel: 'Render LOUDNESS',
    notes: [
      D.note('LOUDNESS-001', 'CDP8 has two further modes, 9 and 10, which are not in the usage text or the manual. The page does not offer them.'),
      D.note('LOUDNESS-002', 'Engine. With a list of sources (modes 7 and 8) CDP does not recognise the -f (float output) prefix on the output name, so mode 8 writes the format of the sources. Mode 8 names its outputs out.wav, out1.wav, out2.wav … in source order; the usage text says outfile0, outfile1 ….'),
      D.note('LOUDNESS-003', 'Modes 11 and 12: CDP stretches the envelope so that its last time falls at the end of the sound. The page writes the envelope over the source duration, so the times are kept as drawn.'),
      D.note('LOUDNESS-004', 'Mode 3 only raises the level: for a sound already above the given level CDP stops with “File is already above the specified level.” Mode 4 sets the peak to the level in both directions.')
    ]
  });
})();
