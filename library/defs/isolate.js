// ISOLATE · definition for cdp-lib
// CDP: isolate isolate 1-2 inf outnam cutsfile [-ssplice] [-x] [-r]
//      isolate isolate 3   inf outnam dBon dBoff [-ssplice] [-mmin] [-llen] [-x] [-r]
//      isolate isolate 4   inf outnam slicefile [-ssplice] [-x] [-r]
//      isolate isolate 5   inf outnam slicefile [-ssplice] [-ddovetail] [-x] [-r]
// Ranges (new/isolate.c): splice 0–500 ms (15); dovetail 0–20 ms (5); dBon −60 to 0 (0); dBoff −96 to 0 (−96), both "D";
// min 20–500 ms (50); len 0–500 ms (0). Outputs: <outnam>0, <outnam>1 …; modes 1–3 add a remnant file (the last).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'isolate', ...SFEDIT_CMD('isolate', 'isolate'), title: 'ISOLATE', processId: 'cdp.isolate.isolate',
    paths: S.paths('ISOLATE', 'isolate isolate'), manual: 'isolate', output: '-f', dataPanel: true, timeline: {sourceClock: true},
    intro: 'Cuts parts of the source into separate files, each keeping its place in time (silence around it), so that the files can be processed and mixed back with REJOIN. Modes 1–3 also write the remnant.',
    modes: [{label: 'One segment per file (cutsfile)'}, {label: 'Several segments per file (cutsfile)'}, {label: 'Segments found by level (dBon, dBoff)'},
      {label: 'Cut the whole sound (slicefile)'}, {label: 'Cut the whole sound, overlapped (slicefile)'}],
    params: [
      {id: 'dbon', native: 'dBon', type: 'curve', desc: 'Level at which a segment starts', unit: 'dB', range: [-60, 0], rangeText: '−60 to 0 dB', init: -20, modes: [3]},
      {id: 'dboff', native: 'dBoff', type: 'curve', desc: 'Level at which a segment ends (below dBon)', unit: 'dB', range: [-96, 0], rangeText: '−96 to 0 dB', init: -40, modes: [3]},
      {id: 'splice', common: 'splice', native: 'splice', flag: '-s', type: 'number', desc: 'Splice length', unit: 'ms', range: [0, 500], rangeText: '0–500 ms', init: 15},
      {id: 'min', native: 'min', flag: '-m', type: 'number', desc: 'Shortest segment accepted', unit: 'ms', range: [20, 500], rangeText: '20–500 ms, more than 2 × splice', init: 50, modes: [3]},
      {id: 'len', native: 'len', flag: '-l', type: 'number', desc: 'Keep only this much of each segment', unit: 'ms', range: [0, 500], rangeText: '0–500 ms; 0 = whole segments', init: 0, modes: [3], omitWhen: s => s.len === 0},
      {id: 'dovetail', native: 'dovetail', flag: '-d', type: 'number', desc: 'Overlap of the cut segments', unit: 'ms', range: [0, 20], rangeText: '0–20 ms', init: 5, modes: [5]},
      {id: 'pad', flag: '-x', type: 'switch', desc: 'Pad the segment files with silence to the length of the source (-x)'},
      {id: 'reverse', flag: '-r', type: 'switch', desc: 'Reverse the segment files, not the remnant (-r)'}],
    modules: [{use: 'sourceRegions', modes: [1, 2], format: m => m === 2 ? 'groups' : 'pairs', file: '/cuts.txt', label: 'Segments (cutsfile)', init: '0.1 0.3\n0.5 0.9',
        hint: 'drag across the waveform to add a region; in mode 2 each line is one output file, and “Join to previous line” moves the selected region onto the line before'},
      {use: 'sourceCuts', modes: [4, 5], file: '/slices.txt', label: 'Cut times (slicefile)', gap: .01, init: '0.5 1 1.5'},
      {use: 'numberedWavs', label: 'Output file'}],
    outputPath: () => '-f/out', outPattern: '^out\\d+\\.wav$',
    argv: m => ({1: ['@module:sourceRegions'], 2: ['@module:sourceRegions'], 3: ['dbon', 'dboff', 'splice', 'min', 'len'], 4: ['@module:sourceCuts'], 5: ['@module:sourceCuts', 'splice', 'dovetail']}[m]
      .concat(m === 3 || m === 5 ? [] : ['splice']).concat(['pad', 'reverse'])),
    check: (s, c) => c.mode === 3 && s.min <= 2 * s.splice ? 'min (-m) must be more than twice the splice (-s).' : '',
    notes: [S.note('ISOLATE-001', 'The outputs are numbered from 0 (out0.wav …). In modes 1–3 the last file holds the remnant: everything that was not cut.')]
  });
})();
