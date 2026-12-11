(() => {
  const S=SPECTRAL,M=MORPH_BASIC;
  M.apply('morph',{
    intro:'Morph between two analyses with separate timing and interpolation exponents for amplitude and frequency.',
    modes:S.modes('Linear or exponential curve','Cosinusoidal spline'),
    params:[
      M.firstTime('as','Amplitude interpolation start',1),M.endTime('ae','Amplitude interpolation end'),
      M.firstTime('fs','Frequency interpolation start',1),M.endTime('fe','Frequency interpolation end'),
      M.exponent('expa','Amplitude interpolation exponent'),M.exponent('expf','Frequency interpolation exponent'),
      M.firstTime('stagger','Delay before file 2 enters',1,{flag:'-s'})
    ],
    argv:['as','ae','fs','fe','expa','expf','stagger'],
    check(s,c) {
      if(s.as<s.stagger || s.fs<s.stagger) return 'CDP: “start of amp or frq interpolation is set before entry of 2nd soundfile.”';
      const last=Math.min(c.d,M.second(c).d+s.stagger);
      if(s.ae>last || s.fe>last) return 'CDP: “end of amp or frq interpolation is beyond end of one of soundfiles.”';
      if(s.ae<=s.as) return 'CDP: “amp interpolation starttime is after (or equal to) its endtime.”';
      if(s.fe<=s.fs) return 'CDP: “frq interpolation starttime is after (or equal to) its endtime.”';
      return '';
    }
  });
})();
