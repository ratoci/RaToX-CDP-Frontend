(() => {
  const S = SPECTRAL;
  const max = (_d, rate) => 12 * Math.log2(rate / 20);
  const shift = (id, native, desc, modes, init) => S.curve(id, desc, [(d,r) => -max(d,r),max], init, 'semitones',
    {native, modes, rangeText:'±12 × log₂(Nyquist / 10 Hz) semitones', pitch:'st', glissando:true, rollTransitions:true, view:[-24,24]});
  SPECTRAL_PITCH.process('transp', {
    ...S.result('Transposed spectral region'),
    intro: 'Move partials above or below a frequency split. Choose octave shifts or set their intervals in semitones.',
    modes: S.modes('Octave up above split','Octave down below split','Octaves above and below split',
      'Shift above split','Shift below split','Independent shifts above and below split'),
    params: [
      S.curve('frq_split','Frequency split',[5,S.nyq],440,'Hz',{rangeText:'5 Hz to Nyquist'}),
      shift('shift','transpos','Transposition',[4,5],0),
      shift('up','transpos1','Transposition above split',[6],0),
      shift('down','transpos2','Transposition below split',[6],0),
      S.curve('depth','Transposition depth',[0,1],1,'',{flag:'-d'})
    ],
    argv:['frq_split','shift','up','down','depth'],
    check(_state, ctx) {
      const curves = ctx.curves, mode = ctx.mode;
      if (curves.rows('depth').every(p => Math.abs(p.v) <= 0.000002)) return 'CDP: “A non-varying depth value of zero will not change your source file.”';
      if (mode <= 3) return '';
      const {rate,bins,frames,frameRate} = ctx.source, last = bins - 1;
      const width = rate / (2 * last);
      const ids = mode === 6 ? ['frq_split','up','down'] : ['frq_split','shift'];
      const varying = ids.some(id => curves.lane(id).curve);
      let above = curves.valueAt(ids[1],0), below = mode === 6 ? curves.valueAt('down',0) : 0;
      for (let frame = 0; frame < (varying ? frames + 1 : 1); frame++) {
        const t = frame / frameRate, split = curves.valueAt('frq_split', t), bin = Math.floor(split / width + 0.5);
        // CDP converts fixed shifts again when checking a different parameter's breakpoint table.
        above = 2 ** ((curves.lane(ids[1]).curve ? curves.valueAt(ids[1],t) : above) / 12);
        const limit = Math.round(last / (above > 1 ? above : 1 / above));
        if (above <= 1 && mode !== 5 ? limit <= bin : limit < bin) {
          return mode === 6 ? 'CDP: “Shift above frq split is too great to work.”' : 'CDP: “Shift incompatible with frqsplit.”';
        }
        if (mode === 6) {
          below = 2 ** ((curves.lane('down').curve ? curves.valueAt('down',t) : below) / 12);
          if (below > 1 ? below > split / 10 : 1 / below >= split / 10) return 'CDP: “Shift below frq split is too great to work.”';
        }
      }
      return '';
    },
    notes:[{id:'PITCH-002',text:'When checking a breakpoint table, TRANSP repeatedly converts any fixed semitone shift to a ratio. CDP can therefore reject combinations that pass with all fixed values.'}]
  });
})();
