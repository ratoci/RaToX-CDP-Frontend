// TEXTURE ORNATE | PREORNATE | POSTORNATE · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture ornate|preornate|postornate mode infile [infile2...] outfile notedata outdur skiptime sndfirst sndlast
//      mingain maxgain mindur maxdur phgrid gpspace gpsprange amprise contour multlo multhi
//      [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-d] [-i] [-h] [-e]
// parstruct.c ORNATE "dD00IIDDDD00DiDDi000000DD". texture4.c: ornate = before or after at random (doperm), preornate
// = ending on the note, postornate = starting on it. Contour 0–8.
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  const PROG = ['ornate', 'preornate', 'postornate'];
  CDP.process({
    key: 'textureornate', processId: 'cdp.texture.ornate', title: 'TEXTURE ORNATE', program: 'texture', argv0: s => PROG[s.variant] || 'ornate', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › ORNATE', command: 'texture ornate | preornate | postornate'}, manual: 'textureornate', mono: true, input: 'bank', firstMode: 1,
    intro: 'A written line, repeated, with a written ornament on each note: the ornament is transposed to the note and placed after it, before it, or either at random, and stretched in time between multlo and multhi.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      {id: 'variant', type: 'choice', label: 'Where the ornaments go (program: ornate, preornate, postornate)', options: ['Before or after each note, at random (ornate)', 'Before each note, ending on it (preornate)', 'After each note, starting on it (postornate)'], args: ['', '', ''], init: 2},
      P.skip, P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur,
      P.phgrid('ornaments'), P.gpspace('ornaments'), P.gpsprange('ornaments'), P.amprise('an ornament'), P.contour('ornaments', 8),
      P.multlo('ornament'), P.multhi('ornament'),
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'Ornament notes take the length of the ornamented note'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within an ornament (default: the sound of the ornamented note)'},
      {id: 'topNote', flag: '-h', type: 'switch', desc: 'Ornament the top note of a chord (default: the first listed, the lowest here)'},
      {id: 'everyNote', flag: '-e', type: 'switch', desc: 'Ornament every note of a chord'}
    ],
    groups: {musical: {'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Ornament time': ['multlo', 'multhi', 'phgrid'], 'Ornament level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', line: true, motifs: 'ornaments'}],
    argv: ['@module:texture', '@duration', 'skip', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'multlo', 'multhi', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary', 'topNote', 'everyNote'],
    dataPanel: true,
    notes: [NOTES.notedata, NOTES.motif,
      {id: 'Line fields', text: 'Verified by render: CDP reads only the time and pitch of each line note (level and length give byte-identical output, also with -d). With -d the ornament notes take the line note’s random length (mindur–maxdur).'},
      {id: 'Placement', text: 'From the source (texture4.c setup_ornament, get_dec_or_orn_pos): postornate starts the ornament on the line note, preornate ends it on the note, plain ornate chooses one of the two at random for each note. In modes 1–4 the ornament pitches are moved onto the harmony; a line note far from the harmony may lose its ornament (texture3.c: “note out of bounds, ornament omitted”).'},
      NOTES.skip, NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
