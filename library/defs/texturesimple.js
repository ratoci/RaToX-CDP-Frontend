// TEXTURE SIMPLE · definition for cdp-lib (Texture editor: cdp-lib/texture.js; design archive/working-papers/design-notes/texture-design.md)
// CDP: texture simple mode infile [infile2...] outfile notedata outdur packing scatter tgrid sndfirst sndlast
//      mingain maxgain mindur maxdur minpich maxpich omit [-aatten] [-pposition] [-sspread] [-rseed] [-w] [-c] [-p]
// parstruct.c SIMPLE_TEX "dDDDIIDDDDDDI": every parameter after outdur may be a breakpoint file.
(() => {
  const {MODES, P, NOTES, curve} = TEXTURE_COMMON;
  CDP.process({
    key: 'texturesimple', processId: 'cdp.texture.simple', title: 'TEXTURE SIMPLE', program: 'texture', argv0: 'simple', engine: ['texture'],
    paths: {cdp: 'Time domain › TEXTURE › SIMPLE', command: 'texture simple'}, manual: 'texturesimple', mono: true, input: 'bank', firstMode: 1,
    intro: 'A texture of single events. Their onsets come from an average gap (packing) and a random pull (scatter); pitch, level, length and sound are chosen at random within ranges, on a harmonic field or set if the mode uses one.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      curve('packing', 'packing', 'Average time between event onsets', [1 / 48000, 60], .15, {unit: 's', rangeText: '1 sample to 60 s', view: [.005, 1]}),
      curve('scatter', 'scatter', 'Onset scatter (each onset pulled earlier by up to scatter × packing)', [0, 10], .5, {rangeText: '0–10'}),
      curve('tgrid', 'tgrid', 'Time grid for onsets', [0, 10000], 0, {unit: 'ms', rangeText: '0–10000 ms, 0 = none', view: [0, 500]}),
      P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur,
      curve('minpich', 'minpich', 'Lowest pitch', [1, 127], 48, {unit: 'MIDI', rangeText: '1–127', pitch: true}),
      curve('maxpich', 'maxpich', 'Highest pitch', [1, 127], 72, {unit: 'MIDI', rangeText: '1–127', pitch: true}),
      curve('omit', 'omit', 'One in omit events is silent', [0, 64], 0, {integer: true, rangeText: '0–64; 0 and 64 = none silent; fewer silent as it rises', view: [0, 64]}),
      P.atten, P.position, P.spread, P.seed, P.whole,
      {id: 'cyclic', flag: '-c', type: 'switch', desc: 'Choose the sounds in bank order, cyclically (ignores sndfirst and sndlast)'},
      {id: 'permute', flag: '-p', type: 'switch', desc: 'Random order within each cycle (with -c only)', activeWhen: s => !!s.cyclic}
    ],
    groups: {musical: {'Onsets': ['packing', 'scatter', 'tgrid'], 'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Silent events': ['omit'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture'}],
    argv: ['@module:texture', '@duration', 'packing', 'scatter', 'tgrid', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'minpich', 'maxpich', 'omit', 'atten', 'position', 'spread', 'seed', 'whole', 'cyclic', 'permute'],
    dataPanel: true,
    notes: [NOTES.notedata,
      {id: 'Harmony and range', text: 'In modes 1–4 each event takes a pitch of the field or set that lies between minpich and maxpich at its time; events with no such pitch are dropped. If no event is left, CDP stops with “The harmonic set specified does not tally with the range”: the page checks for this before rendering.'},
      {id: 'Omit', text: 'New in CDP8 (2023). One event in every omit is silent; 0 and 64 give no silent events.'},
      NOTES.position, NOTES.flags, NOTES.seed]
  });
})();
