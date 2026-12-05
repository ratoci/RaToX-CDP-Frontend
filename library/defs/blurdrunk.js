(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurdrunk', 'blur', 'drunk', {
    ...S.result('BlurDrunk analysis'),
    intro: "Walk randomly through the frames of the source analysis.",
    params: [
      S.integer('range', 'Maximum step', [1, (d, r, c, a) => Math.floor(S.frames(d, r, c, a) / 2)],
        (d, r, c, a) => Math.min(32, Math.floor(S.frames(d, r, c, a) / 2)), 'frames', {rangeText: '1 to half the frame count'}),
      S.number('starttime', 'Starting position', [0, d => d], 0, 's', {rangeText: '0 s to file length'}),
      S.number('duration', 'Output duration', [S.hop, 32767], 2, 's', {rangeText: 'one analysis frame to 32767 s', common: 'duration'}),
      S.toggle('norepeats', '-z', 'Disallow repeated frames')],
    argv: ['range', 'starttime', 'duration', 'norepeats']
  });
})();
