// STRETCHA: time-stretch calculator (CDP8 dev/misc/stretcha.c). It reads no sound in the -d, -b and -t forms and
// prints its answer, so the page has no source and shows CDP's printed line.
(() => {
  const S = SPECTRAL;
  const pos = (id, flag, desc, init, unit, when) => S.number(id, desc, [0.0001, 100000], init, unit,
    {flag, native: flag, rangeText: 'above 0', activeWhen: when});
  CDP.process({key: 'stretcha', title: 'STRETCHA', processId: 'cdp.stretcha', program: 'stretcha', argv0: '', engine: ['stretcha'],
    paths: {cdp: 'Spectral domain › STRETCH › STRETCHA', command: 'stretcha'}, manual: 'stretcha',
    input: 'none', textResult: true, renderLabel: 'Calculate', outputPath: () => '',
    intro: 'Calculate the time-stretch factor between two durations or tempi, or the number of crotchet beats a duration fills at a new tempo.',
    params: [
      {id: 'calc', type: 'choice', desc: 'Calculation', label: 'Calculation (-s stretch factor or -c crotchet count)',
        options: ['Stretch factor', 'Crotchet count at a new tempo'], args: ['-s', '-c'], init: 0},
      {id: 'inkind', type: 'choice', desc: 'Input given as', label: 'Input given as (-d duration, -b beats with -t tempo, or -t tempo)',
        options: ['Duration', 'Beats and tempo', 'Tempo only'], args: [null, null, null], init: 0},
      pos('dur', '-d', 'Input duration', 4, 's', s => s.inkind === 0),
      pos('beats', '-b', 'Input crotchet count', 8, 'beats', s => s.inkind === 1),
      pos('tempo', '-t', 'Input tempo', 120, 'crotchets/min', s => s.inkind > 0),
      {id: 'outkind', type: 'choice', desc: 'Output given as', label: 'Output given as (-D duration, -B beats with -T tempo, or -T tempo)',
        options: ['Duration', 'Beats and tempo', 'Tempo only'], args: [null, null, null], init: 0},
      pos('odur', '-D', 'Output duration', 6, 's', s => s.outkind === 0),
      pos('obeats', '-B', 'Output crotchet count', 12, 'beats', s => s.outkind === 1),
      pos('otempo', '-T', 'Output tempo', 90, 'crotchets/min', s => s.outkind > 0)],
    argv: ['calc', '@out', 'dur', 'beats', 'tempo', 'odur', 'obeats', 'otempo'],
    // The combinations stretcha.c refuses, in its own order.
    check: s => {
      if (s.calc === 1 && s.outkind !== 2) return 'A crotchet count (-c) needs an output tempo (-T) only.';
      if (s.calc === 0 && s.inkind === 2 && s.outkind !== 2) return 'A tempo-only input (-t) needs a tempo-only output (-T).';
      if (s.calc === 1 && s.inkind === 2) return 'A tempo-only input (-t) can only be used with the stretch factor (-s).';
      if (s.calc === 0 && s.inkind !== 2 && s.outkind === 2) return 'Stretching a duration needs an output duration (-D, or -B with -T).';
      return '';
    },
    modules: [{use: 'printedResult', name: 'stretcha.txt'}, {use: 'textResult', name: 'stretcha.txt',
      label: 'Result printed by CDP', summary: t => 'Rendered · ' + t.trim()}],
    notes: [{id: 'STRETCHA-001', text: 'stretcha also accepts -fsndfile, which reads only the duration of a sound file. The page has no sound input and offers the duration (-d) instead. Read a duration with SNDINFO LEN.'}]
  });
})();
