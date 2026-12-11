(() => {
  const S=SPECTRAL,M=MORPH_BASIC;
  M.apply('glide',{
    intro:'Interpolate between two single-window analyses made with SPEC GRAB.',
    params:[S.number('duration','Output duration',[M.twoWindows,32767],1,'s',
      {rangeText:'two analysis windows to 32767 s',common:'duration'})],
    argv:['duration'],
    check(_s,c) {
      return c.source.frames!==1 || M.second(c)?.frames!==1 ? 'CDP requires two single-window analyses from SPEC GRAB.' : '';
    }
  });
})();
