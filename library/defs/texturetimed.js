// TEXTURE TIMED · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture timed mode infile [infile2...] outfile notedata outdur skiptime sndfirst sndlast mingain maxgain mindur
//      maxdur minpitch maxpitch [-aatten] [-pposition] [-sspread] [-rseed] [-w]
// parstruct.c TIMED "dD00IIDDDDDD"; set_vflgs "rwcp": -c and -p are accepted too (verified: they change nothing here).
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  CDP.process({
    key: 'texturetimed', processId: 'cdp.texture.timed', title: 'TEXTURE TIMED', program: 'texture', argv0: 'timed', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › TIMED', command: 'texture timed'}, manual: 'texturetimed', mono: true, input: 'bank', firstMode: 1,
    intro: 'Single events on a written rhythm, repeated through the output. Pitch, level, length and sound are chosen at random within ranges, on a harmonic field or set if the mode uses one.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      P.skip, P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur, P.minpich, P.maxpich,
      P.atten, P.position, P.spread, P.seed, P.whole
    ],
    groups: {musical: {'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', line: 'rhythm'}],
    argv: ['@module:texture', '@duration', 'skip', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'minpich', 'maxpich', 'atten', 'position', 'spread', 'seed', 'whole'],
    dataPanel: true,
    notes: [NOTES.notedata, NOTES.rhythm, NOTES.skip, NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
