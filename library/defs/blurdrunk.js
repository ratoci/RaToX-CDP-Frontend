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
    argv: ['range', 'starttime', 'duration', 'norepeats'],
    errorHint: (_state, ctx, error) => ctx.source?.ext === 'pvx' && /sndseekEx\(\) failed|Seek problem/.test(error)
      ? ' · CDP could not seek in the PVOC-EX file (BLUR-003). Render again, or use a .ana analysis of the same sound.' : '',
    notes: [{id: 'BLUR-003', text: 'CDP engine fault. With PVOC-EX input, some random walks stop with "sndseekEx() failed". In CDP\'s PVOC-EX reader a backward seek that would pass the first frame returns an error; with .ana input the same seek stops at the first frame and DRUNK reflects the walk. CDP seeds the walk from the clock, so the failure comes and goes. Render again, or analyse the sound to .ana for DRUNK. Successful renders write PVOC-EX output.'}]
  });
})();
