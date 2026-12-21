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
    whole: {id: 'whole', flag: '-w', type: 'switch', desc: 'Always play the whole input sound (ignore mindur, maxdur)'}
  };
  const note = (id, text) => ({id, text});
  const NOTES = {
    notedata: note('Notedata file', 'Line 1 holds the assumed MIDI pitch of each input sound, in bank order. Each note list starts with #N and has N lines “time instr pitch amp dur”. CDP does not use the instrument number (the manual says to write 1); amp and dur are read only for motifs and ornaments, so this page writes 0 0. Pitches may be decimal: a quarter tone is .5 (verified: 60.5 renders differently from 60). A harmonic field repeats its pitches in every octave; a set uses only the listed pitches. For changing fields or sets every chord is written at its time in seconds.'),
    position: note('TEXTURE-001', 'Documentation fault (verified by render with cdp-wasm 0.7.0). The usage text of DECORATED (and ORNATE) gives the position as −1 (left) to 1 (right), default 0. The engine range is 0 to 1 for every texture (tklib1.c: TEX_LEFT 0, TEX_RIGHT 1) and refuses −0.5. The page uses 0–1, default 0.5, as the manual does.'),
    flags: note('Flags', 'Verified with cdp-wasm 0.7.0: CDP refuses the flags out of order (“option flag -p out of order”); the page writes -a, -p, -s, -r, then the switches.'),
    seed: note('Random seed', 'With the same seed CDP gives the same output (verified: identical renders). Seed 0 takes the clock.')
  };
  return {MODES, P, NOTES, curve};
})();
