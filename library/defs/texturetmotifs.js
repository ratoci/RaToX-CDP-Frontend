// TEXTURE TMOTIFS | TMOTIFSIN · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture tmotifs|tmotifsin mode infile [infile2...] outfile notedata outdur skip sndfirst sndlast mingain maxgain
//      minpitch maxpitch phgrid gpspace gpsprange amprise contour multlo multhi [-aatten] [-pposition] [-sspread]
//      [-rseed] [-w] [-d] [-i]
// parstruct.c TMOTIFS "dD00IIDD00DDDiDDi000000DD". TMOTIFSIN: modes 1–4 only.
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  const PROG = ['tmotifs', 'tmotifsin'];
  CDP.process({
    key: 'texturetmotifs', processId: 'cdp.texture.tmotifs', title: 'TEXTURE TMOTIFS', program: 'texture', argv0: s => PROG[s.variant] || 'tmotifs', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › TMOTIFS', command: 'texture tmotifs | tmotifsin'}, manual: 'texturetmotifs', mono: true, input: 'bank', firstMode: 1,
    intro: 'Written motifs whose onsets follow a written rhythm, repeated through the output. Each motif starts on a random pitch from the band or the harmony. TMOTIFS keeps the motif’s intervals; TMOTIFSIN forces every note onto the harmony.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      {id: 'variant', type: 'choice', label: 'How the motif meets the harmony (program: tmotifs, tmotifsin)', options: ['First note on the band or harmony, the rest keeps the motif’s intervals (tmotifs)', 'Every note forced onto the harmony; modes 1–4 only (tmotifsin)'], args: ['', ''], init: 0},
      P.skip, P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.minpich, P.maxpich,
      P.phgrid('motifs'), P.gpspace('motifs'), P.gpsprange('motifs'), P.amprise('a motif'), P.contour('motifs', 6),
      P.multlo('motif'), P.multhi('motif'),
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'All notes of a motif have the same length'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within a motif (default: one sound per motif)'}
    ],
    groups: {musical: {'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Sounds': ['sndfirst', 'sndlast'], 'Motif time': ['multlo', 'multhi', 'phgrid'], 'Motif level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', line: 'rhythm', motifs: true, noMode5: s => s.variant === 1 ? 'TMOTIFSIN has no mode 5: choose mode 1–4 or the tmotifs program.' : ''}],
    argv: ['@module:texture', '@duration', 'skip', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'minpich', 'maxpich', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'multlo', 'multhi', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary'],
    dataPanel: true,
    notes: [NOTES.notedata, NOTES.rhythm, NOTES.motif, NOTES.skip,
      {id: '-d', text: 'The usage says -d gives each motif note the length of its timing note. The rhythm’s lengths are not read (verified: lengths 0 and 0.4 in the rhythm give identical renders with -d), so the timing note’s length is the random event length.'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
