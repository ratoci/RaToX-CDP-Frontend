// TEXTURE DECORATED | PREDECOR | POSTDECOR · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture decorated|predecor|postdecor mode infile [infile2..] outfile notedata outdur skiptime sndfirst sndlast
//      mingain maxgain mindur maxdur phgrid gpspace gpsprange amprise contour gpsizelo gpsizehi gppaklo gppakhi
//      gpranglo gpranghi centring [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-d] [-i] [-h] [-e] [-k]
// parstruct.c DECORATED "dD00IIDDDD00DiDDiIIDDDD00i": gpspace, contour and centring are fixed integers.
// texture4.c get_dec_or_orn_pos: decorated = before or after (random permutation), predecor = before, postdecor = after.
(() => {
  const {MODES, P, NOTES, curve} = TEXTURE_COMMON;
  const PROG = ['decorated', 'predecor', 'postdecor'];
  CDP.process({
    key: 'texturedecorated', processId: 'cdp.texture.decorated', title: 'TEXTURE DECORATED', program: 'texture', argv0: s => PROG[s.variant] || 'decorated', engine: ['texture'],
    paths: {cdp: 'TEXTURE › DECORATED', command: 'texture decorated | predecor | postdecor'}, manual: 'texturedecorated', mono: true, input: 'bank', firstMode: 1,
    intro: 'A written line, repeated every skiptime, with a decoration on each note: a small group of events whose number, spacing and pitches are chosen at random within ranges, before or after the note, on a harmonic field or set if the mode uses one.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      {id: 'variant', type: 'choice', label: 'Where the decorations go (program: decorated, predecor, postdecor)', options: ['Before or after each note, at random (decorated)', 'Before each note, ending on it (predecor)', 'After each note, starting on it (postdecor)'], args: ['', '', ''], init: 0},
      {id: 'skip', native: 'skiptime', type: 'number', desc: 'Time between repeats of the line', unit: 's', range: [.0001, 100], rangeText: 'above 0 to 100 s, fixed (manual)', init: 2},
      P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur,
      curve('phgrid', 'phgrid', 'Time grid within the decorations', [0, 1000], 0, {unit: 'ms', rangeText: '0–1000 ms, 0 = none', view: [0, 200]}),
      {id: 'gpspace', native: 'gpspace', type: 'choice', label: 'Spatialisation of the decorations (gpspace, 0–5, default 1)', options: ['0 · still', '1 · scattered', '2 · towards the texture centre', '3 · away from the centre', '4 · follow the texture motion', '5 · contrary to the motion'], args: ['0', '1', '2', '3', '4', '5'], init: 1},
      curve('gpsprange', 'gpsprange', 'Spatial range of the decorations', [0, 1], 1, {rangeText: '0–1, default 1'}),
      curve('amprise', 'amprise', 'Level change within a decoration', [0, 127], 0, {unit: 'MIDI', rangeText: '0–127, default 0'}),
      {id: 'contour', native: 'contour', type: 'choice', label: 'Level contour of the decorations (contour, 0–8, default 0)', options: ['0 · mixed', '1 · crescendo', '2 · flat', '3 · decrescendo', '4 · crescendo or flat', '5 · crescendo or decrescendo', '6 · decrescendo or flat', '7 · directed to the line note', '8 · directed or flat'], args: ['0', '1', '2', '3', '4', '5', '6', '7', '8'], init: 0},
      curve('gpsizelo', 'gpsizelo', 'Fewest events in a decoration', [1, 32767], 2, {integer: true, rangeText: '1 and up', view: [1, 16]}),
      curve('gpsizehi', 'gpsizehi', 'Most events in a decoration', [1, 32767], 5, {integer: true, rangeText: '1 and up', view: [1, 16]}),
      curve('gppaklo', 'gppaklo', 'Shortest time between onsets in a decoration', [1000 / 48000, 60000], 50, {unit: 'ms', rangeText: '1 sample to 60000 ms', view: [1, 500]}),
      curve('gppakhi', 'gppakhi', 'Longest time between onsets in a decoration', [1000 / 48000, 60000], 100, {unit: 'ms', rangeText: '1 sample to 60000 ms', view: [1, 500]}),
      curve('gpranglo', 'gpranglo', 'Narrowest decoration', [1, 127], 2, {rangeText: 'mode 5: semitones 1–127; modes 1–4: number of harmony notes 1–128 (rounded)', view: [1, 24]}),
      curve('gpranghi', 'gpranghi', 'Widest decoration', [1, 127], 7, {rangeText: 'mode 5: semitones 1–127; modes 1–4: number of harmony notes 1–128 (rounded)', view: [1, 24]}),
      {id: 'centring', native: 'centring', type: 'choice', label: 'Decoration pitches around the line note (centring, 0–6, default 0; TEXTURE-003)', options: ['0 · centred', '1 · above', '2 · below', '3 · centred or above', '4 · centred or below', '5 · above or below', '6 · centred, above or below'], args: ['0', '1', '2', '3', '4', '5', '6'], init: 0},
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'Fixed time step between decoration notes'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within a decoration (default: one sound per decoration)'},
      {id: 'topNote', flag: '-h', type: 'switch', desc: 'Decorate the top note of a chord (default: the first listed, the lowest here)'},
      {id: 'everyNote', flag: '-e', type: 'switch', desc: 'Decorate every note of a chord'},
      {id: 'discard', flag: '-k', type: 'switch', desc: 'Leave out the line itself, keep only the decorations'}
    ],
    groups: {musical: {'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Decoration size': ['gpsizelo', 'gpsizehi'], 'Decoration spacing': ['gppaklo', 'gppakhi', 'phgrid'], 'Decoration range': ['gpranglo', 'gpranghi'], 'Decoration level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', line: true}],
    argv: ['@module:texture', '@duration', 'skip', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'gpsizelo', 'gpsizehi', 'gppaklo', 'gppakhi', 'gpranglo', 'gpranghi', 'centring', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary', 'topNote', 'everyNote', 'discard'],
    dataPanel: true,
    notes: [NOTES.notedata,
      {id: 'TEXTURE-002', text: 'Documentation difference (from the source, texture4.c get_dec_or_orn_pos and set_group_params). The manual says DECORATED centres each decoration on its line note. In the engine, plain decorated places each decoration either before the note (ending on it) or after it (starting on it), chosen by a random permutation of the two; predecor is always before and postdecor always after. Before a note the steps are limited to two thirds of the time left. The geometry diagram shows both possible boxes for decorated.'},
      {id: 'Line fields', text: 'Verified by render: CDP reads only the time and pitch of each line note. Changing the sound number, level or duration of the line notes gives a byte-identical output; level, length and sound come from the parameter ranges. Chords (several notes at one time) are accepted; -h and -e choose which chord note is decorated.'},
      {id: 'TEXTURE-003', text: 'Documentation fault (verified by render). The manual lists centring 0–7; the engine accepts 0–6 (DEC_C_A_B) and refuses 7. The page offers 0–6.'},
      {id: 'Skiptime', text: 'The parameter table accepts a breakpoint file for skiptime (verified: it renders), but the manual says skiptime cannot vary in time. The page keeps it fixed; the geometry diagram and the line roll show the repeats.'},
      {id: 'Decoration range', text: 'gpranglo and gpranghi count semitones in mode 5 and harmony notes in modes 1–4 (texprepro.c adjust_some_input_params rounds them to whole notes). The diagram converts the count into a pitch span around the first note.'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
