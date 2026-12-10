(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Analysis tuned to moving harmonics');
  S.process('PITCH','tunevary','tunevary','tunevary',{
    ...result,
    intro:'Tune spectral partials to a template whose MIDI pitches change at the specified times.',
    params:P.tuneFlags,argv:['@module:pitch_template',...P.tuneArgs],
    modules:[...result.modules,S.textFile('pitch_template','Moving tuning (pitch_template, seconds from 0 then MIDI 0–127, at least two rows)',
      '0 57 64\n1 60 67\n',text => {
        const rows=P.rows(text);
        if(rows.length<2) return 'CDP: “Input data must have at least two lines.”';
        if(rows[0][0]!==0 || rows.some((r,i)=> i && !(r[0]>rows[i-1][0]))) return 'CDP: “Input data times do not increase”. Start at 0 s, then enter increasing times.';
        if(rows.some(r=>r.length<2 || r.length!==rows[0].length)) return 'CDP: “Line has different number of entries to previous lines”. Use the same number of pitches in every row.';
        return rows.every(([, ...m])=>m.every(v=>v>=0 && v<=127)) ? '' : 'CDP: “outside frq range (0 - 127)”.';
      })],
    notes:[{id:'PITCH-003',text:'The engine defaults clarity to 1. Its usage text says the default is 0.'}]
  });
})();
