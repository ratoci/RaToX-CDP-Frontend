// DSHIFT · definition for cdp-lib
// CDP: dshift [-dN] inpanfile outtransposefile [distance between speakers]
// Standalone program by Rajmil Fischman (CDP8 dev/standalone/dshift.c). -d: turning time in ms (atof, not negative,
// default 10 ms); distance: metres (atof, default 10 m). It reads the pan file (time–position pairs) and writes a
// time–semitone file ("%lf\t%lf") for MODIFY SPEED mode 2: the Doppler shift of a source moving along the pan path,
// with the listener 5 m from the line between the speakers. No sound is needed.
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'dshift', ...MODIFY_CMD('dshift', null), title: 'DSHIFT', processId: 'cdp.dshift',
    paths: {cdp: 'Time domain › MODIFY › DSHIFT', soundshaper: 'not yet verified', command: 'dshift'}, manual: 'dshift',
    input: 'none', dataPanel: true, textResult: true, renderLabel: 'Write the Doppler transposition file',
    timeline: {init: 4, range: [.01, 32767], label: () => 'Pan file duration (s)'},
    intro: 'Makes the pitch curve of a Doppler shift from a pan path. Draw the pan path (the same file you use with SPACE mode 1), write the transposition file, and open it in SPEED mode 2 to apply it to the panned sound.',
    params: [
      {id: 'turn', native: 'N', flag: '-d', type: 'number', desc: 'Time the source takes to turn', unit: 'ms', range: [0, 32767], rangeText: '0 ms or more, avoids clicks', init: 10},
      D.pan({alwaysFile: true, range: [-256, 256]}),
      {id: 'dist', native: 'distance between speakers', type: 'number', desc: 'Distance between the speakers', unit: 'm', range: [.01, 10000], rangeText: 'above 0 m', init: 10}
    ],
    modules: [{use: 'panLane'},
      {use: 'textResult', label: 'Transposition file written by DSHIFT (time, semitones)', name: 'dshift.txt', from: 'DSHIFT',
        openIn: [{label: 'Open in SPEED (mode 2, semitones)', page: 'Speed.html', file: '/semit.txt', mode: 2, type: 'breakpoints'}]}],
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    argv: ['turn', 'pan', '@out', 'dist'],
    // DSHIFT-002: a later segment starts at its time plus the turning time, so a segment no longer than it makes times go back.
    readout(s, c) {
      const r = c.curves?.rows('pan') || [], t = s.turn / 1000;
      const short = r.findIndex((n, i) => i > 1 && n.t - r[i - 1].t <= t);
      return short > 0 ? 'Warning (DSHIFT-002): the segment ending at ' + r[short].t + ' s is not longer than the turning time; the times in the result will not rise there.' : '';
    },
    notes: [
      D.note('DSHIFT-001', 'Engine. DSHIFT stops reading at the end of the file, so the last timepoint is dropped when the pan file does not end with a line break. The page always writes one; text pasted with “Use for the render” gets one as well.'),
      D.note('DSHIFT-002', 'Engine. Each segment after the first starts at its time plus the turning time (-d). When a segment is not longer than the turning time, the times in the result do not rise, and SPEED rejects the file.'),
      D.note('DSHIFT-003', 'Speeds near the speed of sound are capped at 0.999 × 331.45 m/s.')
    ]
  });
})();
