// RETIME · definition for cdp-lib
// CDP: retime retime 1  infile outfile refpoints tempo
//      retime retime 2  infile outfile resyncdata tempo peakwidth splicelen
//      retime retime 3  infile outfile minsil inevwidth outevwidth splicelen
//      retime retime 4  infile outfile tempo minsil pregain
//      retime retime 5  infile outfile factor minsil [-sstart] [-eend] [-async]
//      retime retime 6  infile outfile retempodata tempo offset minsil pregain
//      retime retime 7  infile outfile retempodata offset minsil pregain
//      retime retime 8  infile outfile tempo eventtime count repeats minsil
//      retime retime 9  infile outfile maskdata minsil
//      retime retime 10 infile outfile minsil equalise [-mmeter] [-ppregain]
//      retime retime 11 infile minsil                       (prints the shortest and longest event)
//      retime retime 12 infile outfile.txt                  (writes the time of the first non-zero sample)
//      retime retime 13 infile outfile goalpeaktime
//      retime retime 14 infile outfile goalpeaktime peaktime
// Ranges (standalone/retime.c): tempo modes 1–2 0–400 (60), mode 4 0–6000 (60), modes 6 and 8 0.01–1000 (60); a tempo
// of 20 or more is MM, 1 or less a beat duration in seconds (modes 1, 2, 4, 8). peakwidth 1–1000 ms (20, "D"); splicelen
// 1–1000 ms (mode 2: 10, mode 3: 20); minsil 2000/srate–10000 ms (2000/srate); inevwidth 1–1000 (40); outevwidth 1–1000
// (10); pregain 0–1 (1); factor 0.01–100 (1, "D"); -s, -e, -a 0–source duration (0, duration, 0); offset 0–1000 s (0);
// eventtime 0–duration; count 1–24 (1); repeats 1–1000 (1); equalise 0–1 (0.5); -m 0–32767 (0); goal/peak 0–3600 s.
(function () {
  const S = window.SFEDIT_COMMON;
  const minsilModes = [3, 4, 5, 6, 7, 8, 9, 10, 11];
  const tempoText = '20 or more = MM (beats per minute); 1 or less = beat duration in seconds';
  const tempoProblem = t => t >= 20 || (t > 0.000002 && t <= 1) ? '' : 'Tempo: 20 or more (MM) or above 0 and up to 1 (beat duration in seconds).';
  CDP.process({
    key: 'retime', ...SFEDIT_CMD('retime', 'retime'), title: 'RETIME', processId: 'cdp.retime.retime',
    paths: S.paths('RETIME', 'retime retime'), manual: 'retime', dataPanel: true, timeline: {sourceClock: true},
    intro: 'Moves events in a sound to new times by editing (inserting or cutting short silences), not by time-stretching. Most modes find events separated by silence (minsil); modes 1–2 use peak times you give.',
    modes: [{label: 'Pulsed peaks: given peaks on a regular beat'}, {label: 'Synchronise peaks to new times (resyncdata)'},
      {label: 'Shorten silence-separated events'}, {label: 'Pulsed: events on a regular beat'}, {label: 'Speed: change the event rate'},
      {label: 'Reposition events at beats'}, {label: 'Reposition events at times'}, {label: 'Repeat event(s) at a tempo'},
      {label: 'Mask events in a pattern'}, {label: 'Accents: equalise or accent event levels'}, {label: 'Find shortest and longest event (printed)'},
      {label: 'Find the start of the sound (text file)'}, {label: 'Move the found peak to a time'}, {label: 'Move a given peak to a time'}],
    params: [
      {id: 'tempo', native: 'tempo', type: 'number', desc: 'Output tempo', range: [0, 400], rangeText: '0–400; ' + tempoText, init: 120, modes: [1, 2]},
      {id: 'tempo4', native: 'tempo', type: 'number', desc: 'Output tempo', range: [0, 6000], rangeText: '0–6000; ' + tempoText, init: 120, modes: [4]},
      {id: 'mm6', native: 'tempo', type: 'number', desc: 'Output tempo (MM only)', unit: 'MM', range: [.01, 1000], rangeText: '0.01–1000 beats per minute', init: 120, modes: [6]},
      {id: 'tempo8', native: 'tempo', type: 'number', desc: 'Repetition tempo', range: [.01, 1000], rangeText: '0.01–1000; ' + tempoText, init: 120, modes: [8]},
      {id: 'peakwidth', native: 'peakwidth', type: 'curve', desc: 'Length of the events in the output', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms', init: 20, modes: [2]},
      {id: 'splice2', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms', init: 10, modes: [2]},
      {id: 'minsil', native: 'minsil', type: 'number', desc: 'Shortest silence between events', unit: 'ms', range: [(_d, r) => 2000 / r, 10000], rangeText: '2000 ÷ sample rate to 10000 ms', note: 'CDP default 2000 ÷ sample rate (0.045 ms at 44.1 kHz)', init: 50, modes: minsilModes},
      {id: 'inev', native: 'inevwidth', type: 'number', desc: 'Shortest event in the input', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms', init: 40, modes: [3]},
      {id: 'outev', native: 'outevwidth', type: 'number', desc: 'Length of the events in the output', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms', init: 10, modes: [3]},
      {id: 'splice3', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms', init: 20, modes: [3]},
      {id: 'factor', native: 'factor', type: 'curve', desc: 'Speed factor', range: [.01, 100], rangeText: '0.01–100; a fixed 1 is refused', init: 2, view: [.25, 4], modes: [5]},
      {id: 'start', native: 'start', flag: '-s', type: 'number', desc: 'Time where the change starts', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 0, modes: [5], omitWhen: s => s.start === 0},
      {id: 'end', native: 'end', flag: '-e', type: 'number', desc: 'Time where the change ends', unit: 's', range: [0, d => d], rangeText: '0 to source duration; 0 = flag left out (to the end)', init: 0, modes: [5], omitWhen: s => s.end === 0},
      {id: 'sync', native: 'sync', flag: '-a', type: 'number', desc: 'Event that stays in sync with the input', unit: 's', range: [0, d => d], rangeText: '0 to source duration; 0 = flag left out', init: 0, modes: [5], omitWhen: s => s.sync === 0},
      {id: 'offset', native: 'offset', type: 'number', desc: 'Time of the first event in the output', unit: 's', range: [0, 1000], rangeText: '0–1000 s', init: 0, modes: [6, 7]},
      {id: 'pregain', native: 'pregain', type: 'number', desc: 'Input gain', range: [0, 1], rangeText: 'above 0 up to 1; lower it if events overlap', init: 1, modes: [4, 6, 7]},
      {id: 'eventtime', native: 'eventtime', type: 'number', desc: 'A time inside the (first) event to repeat', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: .2, modes: [8]},
      {id: 'count', native: 'count', type: 'integer', desc: 'Number of events to repeat as a group', range: [1, 24], rangeText: '1–24', init: 1, modes: [8]},
      {id: 'repeats', native: 'repeats', type: 'integer', desc: 'Number of repetitions', range: [1, 1000], rangeText: '1–1000', init: 4, modes: [8]},
      {id: 'equalise', native: 'equalise', type: 'number', desc: 'Level balance of the events', range: [0, 1], rangeText: '0–1; meter 0: 1 = all equal; meter > 0: level of unaccented events', init: .5, modes: [10]},
      {id: 'meter', native: 'meter', flag: '-m', type: 'integer', desc: 'Accent every Nth event', range: [0, 32767], rangeText: '0–32767; 0 = no accents (flag left out)', init: 0, modes: [10], omitWhen: s => s.meter === 0},
      {id: 'pregainP', native: 'pregain', flag: '-p', type: 'number', desc: 'Input gain', range: [0, 1], rangeText: '0–1', note: 'CDP default 1', init: 1, modes: [10], omitWhen: s => s.pregainP === 1},
      {id: 'goal', native: 'goalpeaktime', type: 'number', desc: 'Time the peak moves to', unit: 's', range: [0, 3600], rangeText: '0–3600 s', init: 1, modes: [13, 14]},
      {id: 'peaktime', native: 'peaktime', type: 'number', desc: 'Time of the peak in the source', unit: 's', range: [0, 3600], rangeText: '0–3600 s', init: .5, modes: [14]}],
    modules: [
      {use: 'sourceCuts', modes: [1], file: '/refpoints.txt', label: 'Peaks to put on the beat (refpoints)', min: 1, gap: .001, init: '0.1 0.6 1.2'},
      {use: 'textFile', key: 'resync', modes: [2], file: '/resync.txt', label: 'resyncdata: line 1 the tempo of the source (MM); line 2 the time of the first accented event (one of the new times); then “source time  new time” per event, both increasing',
        init: '100\n0.1\n0.1 0.1\n0.6 0.7\n1.2 1.3\n'},
      {use: 'textFile', key: 'beats', modes: [6], file: '/beats.txt', label: 'retempodata: the output position of each event in beats, from 0, one per event found', init: '0\n1\n3\n4\n5\n'},
      {use: 'textFile', key: 'times', modes: [7], file: '/times.txt', label: 'retempodata: the output time of each event in seconds, from 0, one per event found', init: '0\n0.3\n1\n1.2\n1.6\n'},
      {use: 'textFile', key: 'mask', modes: [9], file: '/mask.txt', label: 'maskdata: 0 silences an event, 1 keeps it; the pattern repeats', init: '1 0 1\n',
        check: t => /^[\s01]*$/.test(t) && /[01]/.test(t) ? '' : 'The mask may hold only 0 and 1.'},
      {use: 'printedResult', modes: [11], name: 'retime-events.txt'},
      {use: 'textResult', modes: [11, 12], label: 'Text from CDP (mode 11: printed; mode 12: outfile.txt with the start time)', name: 'retime.txt'}],
    textResult: m => m === 11 || m === 12,
    outputPath: m => m === 11 ? '' : m === 12 ? '/out.txt' : '/out.wav',
    outPattern: m => m === 12 ? '^out\\.txt$' : undefined,
    argv: m => ({1: ['@module:sourceCuts', 'tempo'], 2: ['@module:resync', 'tempo', 'peakwidth', 'splice2'], 3: ['minsil', 'inev', 'outev', 'splice3'],
      4: ['tempo4', 'minsil', 'pregain'], 5: ['factor', 'minsil', 'start', 'end', 'sync'], 6: ['@module:beats', 'mm6', 'offset', 'minsil', 'pregain'],
      7: ['@module:times', 'offset', 'minsil', 'pregain'], 8: ['tempo8', 'eventtime', 'count', 'repeats', 'minsil'], 9: ['@module:mask', 'minsil'],
      10: ['minsil', 'equalise', 'meter', 'pregainP'], 11: ['@out', 'minsil'], 12: [], 13: ['goal'], 14: ['goal', 'peaktime']}[m]),
    check: (s, c) => {
      const m = c.mode;
      if ([1, 2].includes(m)) return tempoProblem(s.tempo);
      if (m === 4) return tempoProblem(s.tempo4) || (s.pregain === 0 ? 'A pregain of 0 gives a silent output.' : '');
      if (m === 8) return tempoProblem(s.tempo8);
      if ((m === 6 || m === 7) && s.pregain === 0) return 'A pregain of 0 gives a silent output.';
      if (m === 5 && s.end && s.end <= s.start) return 'The end time must be after the start time.';
      return '';
    },
    notes: [S.note('RETIME-001', 'Modes 6 and 7 need one line in retempodata for each event CDP finds; with fewer lines CDP stops without a message. Mode 11 shows how many events there are and how long.'),
      S.note('RETIME-002', 'Documentation. The manual says the mode 6 tempo may also be a beat duration (below 1); CDP reads it only as MM (beats per minute).'),
      S.note('RETIME-003', 'Mode 10: the usage text CDP prints shows the pregain option as -m; CDP reads -m as meter and -p as pregain.'),
      S.note('RETIME-004', 'Mode 12 appends to an existing text file in CDP. The page always starts a new file.')]
  });
})();
