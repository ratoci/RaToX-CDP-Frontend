// TEXTURE GROUPED · definition for cdp-lib (Texture editor: cdp-lib/texture.js; design archive/working-papers/design-notes/texture-design.md)
// CDP: texture grouped mode infile [infile2..] outfile notedata outdur packing scatter tgrid sndfirst sndlast mingain
//      maxgain mindur maxdur minpitch maxpitch phgrid gpspace gpsprange amprise contour gpsizelo gpsizehi gppaklo
//      gppakhi gpranglo gpranghi [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-d] [-i]
// parstruct.c GROUPS "dDDDIIDDDDDDDiDDiIIDDDD": gpspace and contour are fixed integers. Contour 0–6 (tklib1.c).
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  CDP.process({
    key: 'texturegrouped', processId: 'cdp.texture.grouped', title: 'TEXTURE GROUPED', program: 'texture', argv0: 'grouped', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › GROUPED', command: 'texture grouped'}, manual: 'texturegrouped', mono: true, input: 'bank', firstMode: 1,
    intro: 'A texture of small groups of events. Group onsets come from packing and scatter; each group has a random number of events, a random spacing and a random pitch range, on a harmonic field or set if the mode uses one.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      {...P.packing, desc: 'Average time between group onsets', init: .5}, P.scatter, P.tgrid,
      P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur, P.minpich, P.maxpich,
      P.phgrid('groups'), P.gpspace('groups'), P.gpsprange('groups'), P.amprise('a group'), P.contour('groups', 6),
      P.gpsizelo, P.gpsizehi, P.gppaklo, P.gppakhi, P.gpranglo, P.gpranghi,
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'Fixed time step between the notes of a group'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within a group (default: one sound per group)'}
    ],
    groups: {musical: {'Onsets': ['packing', 'scatter', 'tgrid'], 'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Group size': ['gpsizelo', 'gpsizehi'], 'Group spacing': ['gppaklo', 'gppakhi', 'phgrid'], 'Group range': ['gpranglo', 'gpranghi'], 'Group level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', groups: true}],
    argv: ['@module:texture', '@duration', 'packing', 'scatter', 'tgrid', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'minpich', 'maxpich', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'gpsizelo', 'gpsizehi', 'gppaklo', 'gppakhi', 'gpranglo', 'gpranghi', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary'],
    dataPanel: true,
    notes: [NOTES.notedata,
      {id: 'Group range', text: 'gpranglo and gpranghi count semitones in mode 5 and harmony notes in modes 1–4 (texprepro.c adjust_some_input_params rounds them to whole notes). Contour 0–6 (the engine refuses 7, verified).'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
