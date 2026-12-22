// MANYSIL · definition for cdp-lib
// CDP: manysil manysil infile outfile silencedata splicelen
// silencedata: "time duration" pairs, times ascending, durations above 0 up to 3600 s (standalone/manysil.c, MANYSIL_DATA).
// splicelen 0–1000 ms (15). Inserts must be more than 2 × splicelen apart.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'manysil', ...SFEDIT_CMD('manysil', 'manysil'), title: 'MANYSIL', processId: 'cdp.manysil.manysil',
    paths: S.paths('MANYSIL', 'manysil manysil'), manual: 'manysil', dataPanel: true,
    intro: 'Inserts several silences into a sound. Each silence has an insertion time in the source and a duration; the sound after it is pushed later.',
    params: [{id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [0, 1000], rangeText: '0–1000 ms', init: 15}],
    modules: [{use: 'sourceRegions', format: 'timedur', file: '/sil.txt', label: 'Silences (silencedata)', init: '0.5 0.3\n1.2 0.5',
      hint: 'drag across the waveform to add a silence: the start is the insertion time, the width the duration; edit the text for silences longer than the rest of the source'}],
    argv: ['@module:sourceRegions', 'splice'],
    check: (s, c) => {
      const r = CDP.page.module('sourceRegions').regions();
      for (let i = 1; i < r.length; i++) if (r[i].a - r[i - 1].a <= 2 * s.splice / 1000) return 'Silences ' + i + ' and ' + (i + 1) + ' are too close for the splice length (more than 2 × splicelen apart).';
      return r.some(x => x.dur > 3600) ? 'A silence may last at most 3600 s.' : '';
    }
  });
})();
