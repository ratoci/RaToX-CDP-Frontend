// TEXTURE MOTIFS | MOTIFSIN · definition for cdp-lib (Texture editor: cdp-lib/texture.js)
// CDP: texture motifs|motifsin mode infile [infile2..] outfile notedata outdur packing scatter tgrid sndfirst sndlast
//      mingain maxgain minpich maxpich phgrid gpspace gpsprange amprise contour multlo multhi
//      [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-d] [-i]
// parstruct.c MOTIFS "dDDDIIDD00DDDiDDi000000DD": no mindur/maxdur (the motif notes carry their lengths). MOTIFSIN has
// modes 1–4 only (verified: “Program mode value [5] is out of range [1 - 4]”).
(() => {
  const {MODES, P, NOTES} = TEXTURE_COMMON;
  const PROG = ['motifs', 'motifsin'];
  CDP.process({
    key: 'texturemotifs', processId: 'cdp.texture.motifs', title: 'TEXTURE MOTIFS', program: 'texture', argv0: s => PROG[s.variant] || 'motifs', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › MOTIFS', command: 'texture motifs | motifsin'}, manual: 'texturemotifs', mono: true, input: 'bank', firstMode: 1,
    intro: 'A texture of written motifs. Motif onsets come from packing and scatter; each motif starts on a random pitch from the band or the harmony. MOTIFS keeps the motif’s intervals; MOTIFSIN forces every note onto the harmony.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      {id: 'variant', type: 'choice', label: 'How the motif meets the harmony (program: motifs, motifsin)', options: ['First note on the band or harmony, the rest keeps the motif’s intervals (motifs)', 'Every note forced onto the harmony; modes 1–4 only (motifsin)'], args: ['', ''], init: 0},
      {...P.packing, desc: 'Average time between motif onsets', init: 1}, P.scatter, P.tgrid,
      P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.minpich, P.maxpich,
      P.phgrid('motifs'), P.gpspace('motifs'), P.gpsprange('motifs'), P.amprise('a motif'), P.contour('motifs', 6),
      P.multlo('motif'), P.multhi('motif'),
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'fixedStep', flag: '-d', type: 'switch', desc: 'All notes of a motif have the same length'},
      {id: 'vary', flag: '-i', type: 'switch', desc: 'Sounds may vary within a motif (default: one sound per motif)'}
    ],
    groups: {musical: {'Onsets': ['packing', 'scatter', 'tgrid'], 'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Sounds': ['sndfirst', 'sndlast'], 'Motif time': ['multlo', 'multhi', 'phgrid'], 'Motif level and space': ['amprise', 'gpsprange'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture', motifs: true, noMode5: s => s.variant === 1 ? 'MOTIFSIN has no mode 5: choose mode 1–4 or the motifs program.' : ''}],
    argv: ['@module:texture', '@duration', 'packing', 'scatter', 'tgrid', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'minpich', 'maxpich', 'phgrid', 'gpspace', 'gpsprange', 'amprise', 'contour', 'multlo', 'multhi', 'atten', 'position', 'spread', 'seed', 'whole', 'fixedStep', 'vary'],
    dataPanel: true,
    notes: [NOTES.notedata, NOTES.motif,
      {id: 'Chords in motifs', text: 'The manual says a motif may not start with a chord (“all 0’s for chords are not allowed”). The engine accepts a motif whose notes all have time 0 (verified: it renders).'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
