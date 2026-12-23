(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH, {el} = CDP.util;
  const reports = [4,6], searches = [1,2,3,4,6], timeSearches = [1,2,3,4];
  // MODULE: SPECTUNE result. Text in the report modes, analysis in the others.
  CDP.modules.spectuneResult = ctx => {
    const analysis = CDP.modules.analysisResult(ctx,{label:()=> 'Tuned analysis',suffix:()=> 'spectune-tune'});
    const text = CDP.modules.textResult(ctx,{label:'Pitch report (MIDI)',name:'spectune-report.txt'});
    const current = () => reports.includes(ctx.mode) ? text : analysis;
    let a,t;
    return {
      mountResult(holder) {
        a=el('div'); t=el('div');
        holder.append(a,t);
        analysis.mountResult(a); text.mountResult(t);
      },
      update() { if(a) { a.hidden=current()!==analysis; t.hidden=current()!==text; } },
      rendered(data) { return current().rendered(data); },
      hasData:()=>current().hasData(),
      get text() { return text.text; },
      get bytes() { return analysis.bytes; }
    };
  };
  const time = (id, label, flag, init, opts={}) => S.number(id,label,[0,d=>d],init,'s',
    {flag,rangeText:'0 s to analysis duration',modes:timeSearches,...opts});
  const search = (id, label, flag, bounds, init, unit='', opts={}) => S.number(id,label,bounds,init,unit,{flag,modes:searches,...opts});
  const tuneFile = {
    ...S.textFile('tuning','Tuning list (tuning, one MIDI pitch per line, above 4 and below 127)','57\n60\n64\n',text => {
      const rows=P.rows(text);
      return rows.length && rows.every(r=>r.length===1 && r[0]>4 && r[0]<127) ? '' : 'CDP: “Pitch out of range”. Use one MIDI pitch per line, above 4 and below 127.';
    }), modes:[2,3,5], initFor:mode=>mode===5 ? '57\n' : '57\n60\n64\n'
  };
  const segmentation = {
    ...S.textFile('segmentation','Segment boundaries (segmentation, one second value per line, from 0, segments at least 0.030002 s)',
      '0\n0.1\n', (text,ctx) => {
        const rows=P.rows(text), times=rows.map(r=>r[0]);
        if(rows.length<2 || rows.some(r=>r.length!==1) || times[0]!==0 ||
          times.some((v,i)=>!Number.isFinite(v) || (i && v<=times[i-1]))) return 'CDP: “Time out of order”. Enter increasing boundaries from 0 s, one per line.';
        const resolved=[...times.slice(0,-1),ctx.d];
        return resolved.some((v,i)=>i && v-resolved[i-1]<0.030002) ? 'CDP: “Segment length too short”. Keep at least 0.030002 s per segment.' : '';
      }),modes:[6]
  };
  S.process('PITCH','spectune','spectune','tune',{
    ...S.result('Tuned analysis'),resultTitle:'Analysis or pitch report',dataPanel:true,
    intro:'Find the most prominent pitch, retune the analysis, tune its individual peaks, or write a pitch report.',
    modes:S.modes('Nearest equal-tempered pitch','Nearest listed pitch','Nearest listed pitch class','Print detected pitch',
      'Tune spectral peaks to pedal harmonics','Write median pitches by segment'),
    params:[
      S.integer('peakcnt','Peaks to tune',[1,128],32,'peaks',{modes:[5]}),
      {...search('match','Harmonics needed to confirm pitch','-m',[1,8],5,'partials'),type:'integer'},
      search('lop','Lowest accepted pitch','-l',[4,127],4,'MIDI'),
      search('hip','Highest accepted pitch','-h',[4,127],127,'MIDI'),
      time('stim','Search start','-s',0),time('etim','Search end','-e',d=>d,{omitWhen:(s,c)=>s.etim===c.d}),
      search('intune','Harmonic tolerance','-i',[0,6],1,'semitones'),
      {...search('wins','Consecutive pitched windows','-w',[0,S.frames],2,'windows',{rangeText:'0 to input frame count'}),type:'integer'},
      search('nois','Signal-to-noise threshold','-n',[0,1000],80,'dB'),
      S.toggle('unweighted','-r','Ignore relative window loudness',{modes:searches}),
      S.toggle('smooth','-b','Smooth detected pitch',{modes:searches}),
      S.toggle('ignoreFormants','-f','Ignore formant envelope',{modes:[1,2,3]})
    ],
    argv:['@out','@module:tuning','@module:segmentation','peakcnt','match','lop','hip','stim','etim','intune','wins','nois','unweighted','smooth','ignoreFormants'],
    outputPath:mode=>mode===4 ? '' : mode===6 ? '/out.txt' : '/out.ana',
    outPattern:'^out\\.(ana|pvx|txt)$',
    modules:[{use:'spectuneResult',key:'textResult'},{use:'printedResult',modes:[4],name:'spectune-report.txt'},tuneFile,segmentation],
    check(s,c) {
      if(c.mode!==5 && s.lop>=s.hip) return 'CDP: “Upper and lower pitch limits are not compatible.”';
      if(timeSearches.includes(c.mode) && s.stim>=s.etim) return 'CDP: “Upper and lower searchtime limits are not compatible.”';
      return '';
    },
    notes:[{id:'PITCH-004',text:'Mode 4 prints the pitch and takes no output name. Mode 6 writes a text file and uses the analysis duration as the final segment boundary. CDP counts tuning entries and boundaries by line. Use one number per line.'}]
  });
})();
