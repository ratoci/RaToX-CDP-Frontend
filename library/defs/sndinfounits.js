// SNDINFO UNITS · definition for cdp-lib
// CDP: sndinfo units mode value
// Modes 1–31 (include/modeno.h MU_*; cdp2k/tklib1.c INFO_MUSUNITS). The usage text lists 1–25; 26–31 (delay, tempo) are
// accepted too; MU_DELAY_TO_TEMPO (32) is defined but refused by the mode check (UNITS-001). Ranges: MIDI 0–127; frequency
// 8.18–12543.85 Hz; ratio 2^−8 to 2^8; semitones ±96; octaves ±8; gain 0–128; dB −96 to 42.14; delay 0.1–100 ms;
// frequency for delay 10–10000 Hz; tempo 30–1000. Note names and intervals are words (A4, Ebu4, F#d-2; 3, -m3).
// No input sound. CDP prints the result.
(function () {
  const N = window.SNDINFO_COMMON;
  const L = ['MIDI to frequency', 'Frequency to MIDI', 'Note to frequency', 'Note to MIDI', 'Frequency to note', 'MIDI to note',
    'Frequency ratio to semitones', 'Frequency ratio to interval', 'Interval to frequency ratio', 'Semitones to frequency ratio',
    'Octaves to frequency ratio', 'Octaves to semitones', 'Frequency ratio to octaves', 'Semitones to octaves', 'Semitones to interval',
    'Frequency ratio to time ratio', 'Semitones to time ratio', 'Octaves to time ratio', 'Interval to time ratio', 'Time ratio to frequency ratio',
    'Time ratio to semitones', 'Time ratio to octaves', 'Time ratio to interval', 'Gain factor to dB gain', 'dB gain to gain factor',
    'Delay (ms) to frequency', 'Delay (ms) to MIDI', 'Frequency to delay (ms)', 'MIDI to delay (ms)', 'Note to delay (ms)', 'Tempo to delay (ms)'];
  const r8 = [Math.pow(2, -8), 256];
  const num = (id, desc, range, rangeText, init, modes, unit) => ({id, native: 'value', type: 'number', desc, unit, range, rangeText, init, modes});
  CDP.process({
    key: 'sndinfounits', ...SNDINFO_CMD('sndinfo', 'units'), title: 'SNDINFO UNITS', processId: 'cdp.sndinfo.units',
    paths: N.paths('UNITS', 'sndinfo units'), manual: 'sndinfounits', input: 'none', textResult: true, renderLabel: 'Convert',
    intro: 'Converts a value between pitch, interval, speed, loudness and delay units. CDP’s note names put middle C in octave 0 (C0 = MIDI 60, A0 = 440 Hz).',
    modes: L.map(label => ({label})),
    params: [
      num('midi', 'MIDI pitch', [0, 127], '0–127', 60, [1, 6, 29]),
      num('frq', 'Frequency', [8.175799, 12543.853951], '8.18–12543.85 Hz (MIDI 0–127)', 440, [2, 5], 'Hz'),
      num('ratio', 'Frequency ratio', r8, '2^−8 to 2^8 (0.0039–256)', 1.5, [7, 8, 13, 16]),
      num('semit', 'Semitones', [-96, 96], '−96 to 96', 7, [10, 14, 15, 17]),
      num('octs', 'Octaves', [-8, 8], '−8 to 8', 1, [11, 12, 18]),
      num('tratio', 'Time ratio', r8, '2^−8 to 2^8 (0.0039–256)', 2, [20, 21, 22, 23]),
      num('gain', 'Gain factor', [0, 128], '0–128', .5, [24]),
      num('db', 'dB gain', [-96, 42.144199], '−96 to 42.14 dB', -6, [25], 'dB'),
      num('delay', 'Delay', [.1, 100], '0.1–100 ms', 10, [26, 27], 'ms'),
      num('dfrq', 'Frequency', [10, 10000], '10–10000 Hz', 440, [28], 'Hz'),
      num('tempo', 'Tempo', [30, 1000], '30–1000 beats per minute', 120, [31], 'MM')],
    modules: [
      {use: 'textFile', key: 'note', modes: [3, 4, 30], file: '/note.txt', rows: 1, inline: t => t.trim(), init: 'A0',
        label: 'Note name (value: letter, # or b, u or d for a quarter tone up or down, octave; C0 = middle C; for example A0, Ebu4, F#d-2)',
        check: t => /^[A-Ga-g](#|b)?(u|d)?-?\d+$/.test(t.trim()) ? '' : 'Enter a note name such as A0, Eb1, F#d-2.'},
      {use: 'textFile', key: 'intvl', modes: [9, 19], file: '/interval.txt', rows: 1, inline: t => t.trim(), init: '3',
        label: 'Interval (value: number of the interval, m for minor, - for downwards; for example 3, m3, -5)',
        check: t => /^-?[mMaAdD]?\d+$/.test(t.trim()) ? '' : 'Enter an interval such as 3, m3 or -5.'},
      ...N.printed('units.txt', t => t.trim().split('\n').filter(l => !/^INFO:/.test(l)).pop() || '')],
    argv: m => ['@out', ...([3, 4, 30].includes(m) ? ['@module:note'] : [9, 19].includes(m) ? ['@module:intvl'] :
      [{1: 'midi', 6: 'midi', 29: 'midi', 2: 'frq', 5: 'frq', 24: 'gain', 25: 'db', 26: 'delay', 27: 'delay', 28: 'dfrq', 31: 'tempo'}[m] ||
       ([7, 8, 13, 16].includes(m) ? 'ratio' : [10, 14, 15, 17].includes(m) ? 'semit' : [11, 12, 18].includes(m) ? 'octs' : 'tratio')])],
    outputPath: () => '',
    notes: [N.note('UNITS-001', 'The usage text and manual list modes 1–25. CDP8 also accepts 26–31 (delay in ms to frequency or MIDI, frequency, MIDI or note to delay, tempo to delay). A 32nd conversion (delay to tempo) is defined in the source but the mode check refuses it.'),
      N.note('UNITS-002', 'Note names: CDP counts octaves from middle C (C0 = MIDI 60, A0 = 440 Hz, A4 = 7040 Hz), not from the bottom of the piano.')]
  });
})();
