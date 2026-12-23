// ITERFOF · CDP8 dev/new/iterfof.c, setup_iterfof_application and setup_iterfof_param_ranges_and_defaults.
(() => {
  const step = [2, 4], pitchIds = ['trans', 'transStep', 'midi', 'midiStep'];
  const curve = (id, flag, desc, range, init = 0, unit = '', extra = {}) =>
    ({id, native: id, flag: '-' + flag, type: 'curve', desc, range, init, unit, ...extra});
  // One pitch lane. The modes differ in unit (MIDI or semitones) and in whether notes are held.
  const pitch = (id, mode, midi, held) => ({
    id, native: 'linedata', desc: midi ? 'Pitch' : 'Transposition', type: 'curve',
    unit: midi ? 'MIDI' : 'semitones', range: midi ? [24, 96] : [-24, 12], init: midi ? 60 : 0,
    modes: [mode], pitch: midi ? 'midi' : 'st', glissando: true, rollTransitions: true,
    ...(held ? {rollFile: 'steps'} : {})
  });
  // Select the roll on first interactive visit to each step mode. Preset restores retain their editor choice.
  CDP.modules.iterfofDefaultRoll = ctx => ({
    mount() {
      const visited = new Set();
      queueMicrotask(() => {
        document.getElementById('mode').addEventListener('change', () => {
          if (!step.includes(ctx.mode) || visited.has(ctx.mode)) return;
          visited.add(ctx.mode);
          const id = pitchIds[ctx.mode - 1], menu = document.getElementById(id + 'mode');
          if (menu.value === 'fixed') { menu.value = 'roll'; menu.onchange({target: menu}); }
        });
      });
    }
  });
  CDP.process({
    key: 'iterfof', program: 'iterfof', argv0: 'iterfof', title: 'ITERFOF',
    manual: 'iterfof', manualLabel: 'CDP usage text', engine: ['iterfof'], dataPanel: true,
    paths: {cdp: 'Outside the CDP manuals › MISC › ITERFOF', soundshaper: 'not in Soundshaper', command: 'iterfof iterfof'},
    intro: mode => mode < 3 ? 'Repeat a mono packet, treating its entire length as one wavelength. The pitch line sets the period between starts.' :
      'Repeat a mono packet at intervals derived from MIDI pitch. The source may have any duration.',
    modes: [{label: 'Semitone transposition, interpolated'}, {label: 'Semitone transposition, held'},
      {label: 'MIDI pitch, interpolated'}, {label: 'MIDI pitch, held'}],
    timeline: {native: 'outduration', desc: 'Output duration', range: [0, 32767], unit: 's',
      rangeText: 'source duration to 32767 s', init: d => Math.max(2, d), commonDuration: true},
    params: [
      pitch('trans', 1, false, false), pitch('transStep', 2, false, true),
      pitch('midi', 3, true, false), pitch('midiStep', 4, true, true),
      curve('prand', 'p', 'Packet pitch scatter', [0, 2], 0, 'semitones'),
      curve('ampcut', 'a', 'Packet amplitude reduction', [0, 1]),
      curve('trimto', 't', 'Trim packet to', [0, d => d], 0, 's', {rangeText: '0 to source duration, s; 0 = off'}),
      curve('trimby', 'T', 'Packet fade duration', [0, d => d], 0, 's', {rangeText: '0 to source duration, s; 0 = off'}),
      {id: 'trimslope', native: 'trimslope', flag: '-E', type: 'number', desc: 'Packet fade slope', range: [1, 4], init: 1},
      curve('rand', 'r', 'Pitch-line scatter', [0, 1]),
      curve('vibmin', 'v', 'Minimum vibrato frequency', [0, 20], 0, 'Hz'),
      curve('vibmax', 'V', 'Maximum vibrato frequency', [0, 20], 0, 'Hz'),
      curve('depmin', 'd', 'Minimum vibrato depth', [0, 2], 0, 'semitones'),
      curve('depmax', 'D', 'Maximum vibrato depth', [0, 2], 0, 'semitones'),
      curve('gainmin', 'g', 'Minimum note gain', [0, 1], 1, '', {modes: step}),
      curve('gainmax', 'G', 'Maximum note gain', [0, 1], 1, '', {modes: step}),
      curve('upfade', 'F', 'Note fade in', [0, 10], 0, 's', {modes: step}),
      curve('fade', 'f', 'Note fade out', [0, 10], 0, 's', {modes: step}),
      curve('separation', 'S', 'Silent end fraction', [0, 1], 0, '', {modes: step}),
      {id: 'portamento', native: 'portamento', flag: '-P', type: 'choice',
        label: 'Portamento direction (-P portamento, -1 down, 0 off, 1 up, 2 random)',
        options: ['Off', 'Down', 'Up', 'Random'], args: ['-P0', '-P-1', '-P1', '-P2'], init: 0, modes: step},
      curve('interval', 'i', 'Portamento interval', [0, 2], 0, 'semitones', {modes: step}),
      {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], init: 0, common: 'seed'}
    ],
    groups: {musical: {'Pitch and variation': [...pitchIds, 'prand', 'rand', 'vibmin', 'vibmax', 'depmin', 'depmax', 'interval'],
      'Packet shape': ['ampcut', 'trimto', 'trimby'], 'Note shape': ['gainmin', 'gainmax', 'upfade', 'fade', 'separation']}},
    argv: m => [pitchIds[m - 1], '@duration', 'prand', 'ampcut', 'trimto', 'trimby', 'trimslope', 'rand', 'vibmin', 'vibmax',
      'depmin', 'depmax', 'gainmin', 'gainmax', 'upfade', 'fade', 'separation', 'portamento', 'interval', 'seed'],
    modules: [{use: 'iterfofDefaultRoll'}],
    sourceCheck: (_s, c) => c.source.channels !== 1 ? 'ITERFOF requires a mono source.' : '',
    check(_s, c) {
      if (c.duration < c.source.d) return 'Output duration must be at least the source duration.';
      if (step.includes(c.mode)) {
        const cmd = c.command(), pitchFile = '/' + pitchIds[c.mode - 1] + '.txt';
        if ((!cmd.tables[pitchFile] || cmd.tables[pitchFile].trim().split(/\r?\n/).length === 1) &&
          ['gainmin', 'gainmax', 'fade', 'separation'].some(id => cmd.tables['/' + id + '.txt']))
          return 'Line portion parameters set as time-varying, but only one note is being generated.';
      }
      return '';
    },
    notes: [
      {id: 'ITERFOF-001', text: 'Usage prints [-depmin]; the actual flag is -d (iterfof.c:530–532).'},
      {id: 'ITERFOF-002', text: 'The interpolated modes convert each pitch timepoint into an integer delay in samples before interpolation (iterfof.c:1227–1255, 1381). Held modes read the last value at or before each packet start (1694–1708); all timepoints of Linear or Curved editors are therefore held by the engine.'},
      {id: 'ITERFOF-003', text: 'A single pitch value in modes 2 and 4 cannot be combined with breakpoint files for gainmin, gainmax, fade or separation (1260–1266).'},
      {id: 'ITERFOF-004', text: 'The random seed has no effect. CDP sets the seed and then calls initrand48(), which seeds again from the clock (iterfof.c:1357–1358, 1439–1440; sfsys/osbind.c:331–334). Renders with scatter, random amplitude, vibrato or gain ranges therefore differ from one second to the next, with any seed.'}
    ]
  });
})();
