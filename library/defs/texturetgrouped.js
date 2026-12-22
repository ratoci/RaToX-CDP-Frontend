// TEXTURE TGROUPED · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture tgrouped mode infile [infile2..] outfile notedata outdur skip sndfirst sndlast mingain maxgain mindur
//      maxdur minpitch maxpitch phgrid gpspace gpsprange amprise contour gpsizelo gpsizehi gppacklo gppackhi gpranglo
//      gpranghi [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-d] [-i]
// parstruct.c TGROUPS "dD00IIDDDDDDDiDDiIIDDDD".
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  CDP.process({
    key: 'texturetgrouped', processId: 'cdp.texture.tgrouped', title: 'TEXTURE TGROUPED', program: 'texture', argv0: 'tgrouped', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › TGROUPED', command: 'texture tgrouped'}, manual: 'texturetgrouped', mono: true, input: 'bank', firstMode: 1,
    intro: 'Groups of events whose onsets follow a written rhythm, repeated through the output. Each group has a random number of events, spacing and pitch range, on a harmonic field or set if the mode uses one.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      P.skip, P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur, P.minpich, P.maxpich,
      P.phgrid('groups'), P.gpspace('groups'), P.gpsprange('groups'), P.amprise('a group'), P.contour('groups', 6),
      P.gpsizelo, P.gpsizehi, P.gppaklo, P.gppakhi, P.gpranglo, P.gpranghi,
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'Fixed time step between the notes of a group'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within a group (default: one sound per group)'}
    ],
    groups: {musical: {'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Group size': ['gpsizelo', 'gpsizehi'], 'Group spacing': ['gppaklo', 'gppakhi', 'phgrid'], 'Group range': ['gpranglo', 'gpranghi'], 'Group level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', line: 'rhythm', groups: true}],
    argv: ['@module:texture', '@duration', 'skip', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'minpich', 'maxpich', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'gpsizelo', 'gpsizehi', 'gppaklo', 'gppakhi', 'gpranglo', 'gpranghi', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary'],
    dataPanel: true,
    notes: [NOTES.notedata, NOTES.rhythm, NOTES.skip,
      {id: 'Group range', text: 'gpranglo and gpranghi count semitones in mode 5 and harmony notes in modes 1–4 (rounded to whole notes). Contour 0–6.'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
