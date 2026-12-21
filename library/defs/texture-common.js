// TEXTURE · shared parts of the texture pages (cdp-lib/texture.js holds the Texture editor module).
// Ranges: CDP8 cdp2k/tklib1.c set_param_ranges (TEXTURE cases); which parameters take breakpoint files: parstruct.c
// (upper-case letters in the TEXTURE param strings). Flag order checked with cdp-wasm 0.7.0: -a -p -s -r, then the switches.
window.TEXTURE_COMMON = (() => {
  const MODES = ['On a given harmonic field', 'On changing harmonic fields', 'On a given harmonic set', 'On changing harmonic sets', 'None (no harmony)']
    .map(label => ({label, input: 'bank'}));
  const curve = (id, native, desc, range, init, more = {}) => ({id, native, type: 'curve', desc, range, init, ...more});
  const P = {
    sndfirst: curve('sndfirst', 'sndfirst', 'First sound to use', [1, 1000], 1, {integer: true, rangeText: '1 to the number of sounds', view: [1, 8]}),
    sndlast: curve('sndlast', 'sndlast', 'Last sound to use', [1, 1000], 1, {integer: true, rangeText: '1 to the number of sounds', view: [1, 8]}),
    mingain: curve('mingain', 'mingain', 'Lowest event level', [1, 127], 64, {unit: 'MIDI', rangeText: '1–127, default 64'}),
    maxgain: curve('maxgain', 'maxgain', 'Highest event level', [1, 127], 64, {unit: 'MIDI', rangeText: '1–127, default 64'}),
    mindur: curve('mindur', 'mindur', 'Shortest event', [.016, 32767], .2, {unit: 's', rangeText: '0.016 s (splices) and up', view: [.016, 2]}),
    maxdur: curve('maxdur', 'maxdur', 'Longest event', [.016, 32767], .5, {unit: 's', rangeText: '0.016 s (splices) and up', view: [.016, 2]}),
    atten: curve('atten', 'atten', 'Overall attenuation', [.0001, 1], 1, {flag: '-a', rangeText: 'above 0 to 1, 1 = none'}),
    position: curve('position', 'position', 'Centre of the sound image', [0, 1], .5, {flag: '-p', rangeText: '0 left to 1 right, default 0.5 (TEXTURE-001)'}),
    spread: curve('spread', 'spread', 'Spatial spread of the events', [0, 1], 1, {flag: '-s', rangeText: '0–1, 1 = full spread'}),
    seed: {id: 'seed', native: 'seed', flag: '-r', type: 'integer', desc: 'Random seed', range: [0, 32767], rangeText: '0–32767; 0 = different on every run', init: 1, common: 'seed'},
    whole: {id: 'whole', flag: '-w', type: 'switch', desc: 'Always play the whole input sound (ignore mindur, maxdur)'},
    // onsets
    packing: curve('packing', 'packing', 'Average time between onsets', [1 / 48000, 60], .15, {unit: 's', rangeText: '1 sample to 60 s', view: [.005, 2]}),
    scatter: curve('scatter', 'scatter', 'Onset scatter (each onset pulled earlier by up to scatter × packing)', [0, 10], .5, {rangeText: '0–10'}),
    tgrid: curve('tgrid', 'tgrid', 'Time grid for onsets', [0, 10000], 0, {unit: 'ms', rangeText: '0–10000 ms, 0 = none', view: [0, 500]}),
    skip: {id: 'skip', native: 'skiptime', type: 'number', desc: 'Gap after the last note before the next repeat (TEXTURE-004)', unit: 's', range: [.0001, 100], rangeText: 'above 0 to 100 s, fixed (manual)', init: 2},
    minpich: curve('minpich', 'minpich', 'Lowest pitch', [1, 127], 48, {unit: 'MIDI', rangeText: '1–127', pitch: true}),
    maxpich: curve('maxpich', 'maxpich', 'Highest pitch', [1, 127], 72, {unit: 'MIDI', rangeText: '1–127', pitch: true}),
    // groups, motifs and ornaments
    phgrid: (what) => curve('phgrid', 'phgrid', 'Time grid within the ' + what, [0, 1000], 0, {unit: 'ms', rangeText: '0–1000 ms, 0 = none', view: [0, 200]}),
    gpspace: (what) => ({id: 'gpspace', native: 'gpspace', type: 'choice', label: 'Spatialisation of the ' + what + ' (gpspace, 0–5, default 1)', options: ['0 · still', '1 · scattered', '2 · towards the texture centre', '3 · away from the centre', '4 · follow the texture motion', '5 · contrary to the motion'], args: ['0', '1', '2', '3', '4', '5'], init: 1}),
    gpsprange: (what) => curve('gpsprange', 'gpsprange', 'Spatial range of the ' + what, [0, 1], 1, {rangeText: '0–1, default 1'}),
    amprise: (what) => curve('amprise', 'amprise', 'Level change within ' + what, [0, 127], 0, {unit: 'MIDI', rangeText: '0–127, default 0'}),
    contour: (what, max) => ({id: 'contour', native: 'contour', type: 'choice', label: 'Level contour of the ' + what + ' (contour, 0–' + max + ', default 0)', options: ['0 · mixed', '1 · crescendo', '2 · flat', '3 · decrescendo', '4 · crescendo or flat', '5 · crescendo or decrescendo', '6 · decrescendo or flat', '7 · directed to the line note', '8 · directed or flat'].slice(0, max + 1), args: ['0', '1', '2', '3', '4', '5', '6', '7', '8'].slice(0, max + 1), init: 0}),
    gpsizelo: curve('gpsizelo', 'gpsizelo', 'Fewest events in a group', [1, 32767], 2, {integer: true, rangeText: '1 and up', view: [1, 16]}),
    gpsizehi: curve('gpsizehi', 'gpsizehi', 'Most events in a group', [1, 32767], 5, {integer: true, rangeText: '1 and up', view: [1, 16]}),
    gppaklo: curve('gppaklo', 'gppaklo', 'Shortest time between onsets in a group', [1000 / 48000, 60000], 50, {unit: 'ms', rangeText: '1 sample to 60000 ms', view: [1, 500]}),
    gppakhi: curve('gppakhi', 'gppakhi', 'Longest time between onsets in a group', [1000 / 48000, 60000], 100, {unit: 'ms', rangeText: '1 sample to 60000 ms', view: [1, 500]}),
    gpranglo: curve('gpranglo', 'gpranglo', 'Narrowest group', [1, 127], 2, {rangeText: 'mode 5: semitones 1–127; modes 1–4: number of harmony notes 1–128 (rounded)', view: [1, 24]}),
    gpranghi: curve('gpranghi', 'gpranghi', 'Widest group', [1, 127], 7, {rangeText: 'mode 5: semitones 1–127; modes 1–4: number of harmony notes 1–128 (rounded)', view: [1, 24]}),
    multlo: (what) => curve('multlo', 'multlo', 'Shortest time stretch of a ' + what, [.01, 100], 1, {rangeText: '0.01–100 × the ' + what + '’s own times and lengths, default 1', view: [.1, 4]}),
    multhi: (what) => curve('multhi', 'multhi', 'Longest time stretch of a ' + what, [.01, 100], 1, {rangeText: '0.01–100 × the ' + what + '’s own times and lengths, default 1', view: [.1, 4]})
  };
  const note = (id, text) => ({id, text});
  const NOTES = {
    notedata: note('Notedata file', 'Line 1 holds the assumed MIDI pitch of each input sound, in bank order. Each note list starts with #N and has N lines “time instr pitch amp dur”. CDP does not use the instrument number (the manual says to write 1); amp and dur are read only for motifs and ornaments, so this page writes 0 0. Pitches may be decimal: a quarter tone is .5 (verified: 60.5 renders differently from 60). A harmonic field repeats its pitches in every octave; a set uses only the listed pitches. For changing fields or sets every chord is written at its time in seconds.'),
    position: note('TEXTURE-001', 'Documentation fault (verified by render with cdp-wasm 0.7.0). The usage text of DECORATED (and ORNATE) gives the position as −1 (left) to 1 (right), default 0. The engine range is 0 to 1 for every texture (tklib1.c: TEX_LEFT 0, TEX_RIGHT 1) and refuses −0.5. The page uses 0–1, default 0.5, as the manual does.'),
    flags: note('Flags', 'Verified with cdp-wasm 0.7.0: CDP refuses the flags out of order (“option flag -p out of order”); the page writes -a, -p, -s, -r, then the switches.'),
    skip: note('TEXTURE-004', 'Documentation difference (verified by render with cdp-wasm 0.7.0; texprepro.c extend_timeset). The manual calls skiptime the time between repeats of the line. In the engine it is the gap from the last note of the line to the first note of the next repeat: a line with notes at 0 s and 1 s and skiptime 2 plays at 0, 1, 3, 4, 6, 7 s. One repeat lasts (last − first) + skiptime. The diagram and the roll show the repeats this way. The parameter table accepts a breakpoint file for skiptime (it renders), but the manual says it cannot vary; the page keeps it fixed.'),
    rhythm: note('Rhythm fields', 'Verified by render: CDP reads only the times of the rhythm notes. Changing their pitch or length gives a byte-identical output (the page writes pitch 60 and 0 0). Pitch, level and length of each event come from the parameter ranges and the harmony.'),
    motif: note('Motif fields', 'Verified by render: in a motif or ornament CDP reads time, pitch, level (amp, MIDI 0–127) and length (dur, seconds) of every note; changing the level or the length changes the output. A length of 0 is refused (“Duration value [0] is too small”). Several notes at one time (a chord) are accepted. With several motifs or ornaments, CDP chooses one for each event by a random permutation (texture4.c setup_motif_or_ornament, doperm). multlo and multhi stretch the whole figure in time.'),
    seed: note('Random seed', 'With the same seed CDP gives the same output (verified: identical renders). Seed 0 takes the clock.')
  };
  return {MODES, P, NOTES, curve};
})();
