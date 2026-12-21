// TEXMCHAN · definition for cdp-lib (Texture editor: cdp-lib/texture.js). TEXTURE SIMPLE over 2–16 output channels.
// CDP: texmchan texmchan mode infile [infile2...] outfile notedata outdur packing scatter tgrid sndfirst sndlast
//      mingain maxgain mindur maxdur minpich maxpich outchans [-aatten] [-pposition] [-sspread] [-rseed] [-w -c -p -z]
// Source dev/standalone/texmchan.c: param string "dDDDIIDDDDDDi" (outchans fixed, no omit), flags "rwcpz",
// position and spread 0–16 and at most outchans.
(() => {
  const {MODES, P, NOTES, curve} = TEXTURE_COMMON;
  CDP.process({
    key: 'texmchan', processId: 'cdp.texmchan', title: 'TEXMCHAN', program: 'texmchan', argv0: 'texmchan', engine: ['texmchan'],
    paths: {cdp: 'MULTICHANNEL › TEXMCHAN', command: 'texmchan texmchan'}, manual: 'texmchan', mono: true, input: 'bank', firstMode: 1,
    intro: 'TEXTURE SIMPLE over 2 to 16 output channels: single events with onsets from packing and scatter, pitch, level, length and sound chosen at random within ranges, placed around the channels by position and spread.',
    modes: MODES,
    timeline: {native: 'outdur', desc: 'Minimum output duration', unit: 's', range: [.01, 32767], rangeText: '0.01–32767 s', init: 10},
    params: [
      P.packing, P.scatter, P.tgrid,
      P.sndfirst, P.sndlast, P.mingain, P.maxgain, P.mindur, P.maxdur, P.minpich, P.maxpich,
      {id: 'outchans', native: 'outchans', type: 'integer', desc: 'Output channels', range: [2, 16], init: 4, common: 'channels'},
      P.atten,
      curve('position', 'position', 'Centre of the sound image (channel)', [0, 16], 2.5, {flag: '-p', rangeText: '0 to outchans (manual: 1 to outchans; TEXMCHAN-002)', view: [0, 8]}),
      curve('spread', 'spread', 'Spatial spread (channels; with -z: 0–1, how far the fixed positions are moved)', [0, 16], 4, {flag: '-s', rangeText: '0 to outchans', view: [0, 8]}),
      P.seed, P.whole,
      {id: 'cyclic', flag: '-c', type: 'switch', desc: 'Choose the sounds in bank order, cyclically (ignores sndfirst and sndlast)'},
      {id: 'permute', flag: '-p', type: 'switch', desc: 'Random order within each cycle (with -c only)', activeWhen: s => !!s.cyclic},
      {id: 'fixed', flag: '-z', type: 'switch', desc: 'Fixed positions: the sounds take places around the channels in bank order (outchans above 2; TEXMCHAN-001)'}
    ],
    groups: {musical: {'Onsets': ['packing', 'scatter', 'tgrid'], 'Pitch': ['minpich', 'maxpich'], 'Level': ['mingain', 'maxgain'], 'Event length': ['mindur', 'maxdur'], 'Sounds': ['sndfirst', 'sndlast'], 'Space': ['atten', 'position', 'spread']}},
    modules: [{use: 'texture'}],
    argv: ['@module:texture', '@duration', 'packing', 'scatter', 'tgrid', 'sndfirst', 'sndlast', 'mingain', 'maxgain', 'mindur', 'maxdur', 'minpich', 'maxpich', 'outchans', 'atten', 'position', 'spread', 'seed', 'whole', 'cyclic', 'permute', 'fixed'],
    check: (s, ctx) => {
      const n = s.outchans || 4, top = id => Math.max(...(ctx.curves?.rows(id) || []).map(r => r.v));
      if (s.fixed && n <= 2) return 'CDP: “FIXED POSITION FLAG ONLY AVAILABLE WHEN OUTPUT CHANNEL COUNT IS > 2”';
      if (top('position') > n) return 'CDP: “Largest Position Value(s) Exceeds Number Of Output Channels.” Keep position at most ' + n + '.';
      if (top('spread') > n) return 'CDP: “Largest Spread Value(s) Exceeds Number Of Output Channels.” Keep spread at most ' + n + '.';
      return '';
    },
    dataPanel: true,
    notes: [NOTES.notedata,
      {id: 'TEXMCHAN-001', text: 'Documentation fault (verified with cdp-wasm 0.7.0 and the source, texmchan.c set_the_vflgs "rwcpz"). The usage lists the fixed-position flag as -f; the engine refuses -f (“Unknown variant flag -f”) and takes -z. The manual page does not mention the flag. With -z, outchans must be above 2.'},
      {id: 'TEXMCHAN-002', text: 'Documentation difference (verified). The manual gives position and spread as 1 to outchans; the engine accepts 0 up to outchans and refuses larger values (“Largest Position Value(s) Exceeds Number Of Output Channels”). Its built-in default position is 0.5 (the stereo centre of TEXTURE). The page starts at position 2.5 and spread 4.'},
      {id: 'No omit', text: 'TEXMCHAN has no omit parameter (TEXTURE SIMPLE gained it in CDP8).'},
      NOTES.flags, NOTES.seed]
  });
})();
