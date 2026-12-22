(() => {
  const {seconds, fmt} = CDP.util;
  const S = SPECTRAL;

  // CDP binary pitch/transposition data, read by defs/pitch-data.js. Use the analysis clock, since the WAV clock is for interchange.
  const source = CDP.wavInput({
    label: 'Load binary pitch data', prompt: 'Load a native CDP pitch or transposition file', accept: '.frq,.for,.trn,.wav',
    parse(bytes) {
      try { return CDP_PITCH_DATA.parse(bytes); }   // shared reader: defs/pitch-data.js
      catch (e) { throw /non-finite/.test(e.message) ? e : Error('Choose a binary REPITCH GETPITCH pitch file or REPITCH COMBINE transposition file.'); }
    },
    summary: a => (a.transposition ? 'CDP transposition ratios' : 'CDP pitch data') + ' · ' + a.frames + ' frames · ' +
      fmt(a.frameRate, 3) + ' frames/s · ' + seconds(a.d) + ' · ' + a.rate + ' Hz source',
    path: () => '/in.wav'
  }, 'pitch');
  const requirePitch = (_state, ctx) => ctx.source.transposition ? 'Load binary pitch data from REPITCH GETPITCH for this process.' : '';
  const requireValidPitch = (_state, ctx) => requirePitch(_state, ctx) || (ctx.source.pitched ? '' : 'CDP: “No valid pitches found in input data.”');
  const getpitch = 'Load a binary pitch file from REPITCH GETPITCH mode 1.';
  function process(name, def) {
    S.process('PITCHINFO', 'pitchinfo' + name, 'pitchinfo', name, {sourceFile: source, ...def});
  }
  window.PITCHINFO = {process, requirePitch, requireValidPitch, getpitch};
})();
