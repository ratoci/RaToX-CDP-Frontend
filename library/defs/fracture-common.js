// FRACTURE definition, shared by the plain page (Fracture.html) and Fracture+ (FracturePlus.html, plus = true: same processId,
// controls, command and render, plus the Envelope shards view of defs/fracture-shards.js).
(() => {
  const {number,integer,curve,toggle,modes,text,rows,define,checkMono}=MCHAN_OWN;
  const file='/etab.txt', both=[1,2], second=[2];
  const opt=(id,desc,range,init,flag,opts={})=>curve(id,desc,range,init,{flag,group:'Randomisation',...opts});
  // One definition for the plain page and the Fracture+ page, which adds the shard editor. Command and render are the
  // same.
  window.FRACTURE_PAGE = plus => define(plus?'fractureplus':'fracture','fracture','fracture',plus?'FRACTURE+':'FRACTURE',{
    ...(plus?{processId:'cdp.fracture.fracture',manual:'fracture',introSuffix:' Fracture+ page: the same command and render as the plain FRACTURE page, with envelope cards and the stream view.'}:{}),
    intro:'Disperse enveloped fragments of a mono source over an output space.',modes:modes('Multichannel dispersal','Moving stereo image in surround space'),
    params:[integer('chns','Output channels',[2,16],8,{rangeText:'2–16 in mode 1, multiples of four 4–16 in mode 2',common:'channels'}),
      integer('strms','Fragment streams',[4,512],16),curve('pulse','Event pulse',[.05,8],1,{unit:'s',group:'Timing'}),
      curve('edpth','Envelope depth and stack',[0,8],1,{group:'Envelope'}),curve('stkint','Stack interval',[0,12],0,{unit:'semitones',group:'Pitch',note:'fixed 0 means 12; curves require positive values'}),
      integer('cntre','Centre channel',[0,16],1,{modes:second}),curve('frnt','Front position',[-4,2],0,{group:'Spatial movement',modes:second}),
      number('depth','Image depth',[0,1],.5,{modes:second}),number('rolloff','Level roll-off',[0,1],0,{modes:second}),
      opt('rrnd','Source time scatter',[0,1],0,'-r'),opt('prnd','Pulse scatter',[0,1],0,'-p'),opt('disp','Stream timing scatter',[0,1],0,'-d'),
      opt('lrnd','Level scatter',[0,1],0,'-v'),opt('ernd','Envelope time scatter',[0,32767],0,'-e',{unit:'s'}),
      opt('srnd','Stack scatter',[0,1],0,'-s'),opt('trnd','Pitch scatter',[0,1200],0,'-t',{unit:'cents',group:'Pitch'}),
      integer('seed','Random seed',[0,32767],0,{flag:m=>m===1?'-S':'-h',common:'seed'}),
      opt('min','Minimum fragment duration',[0,1],0,'-m',{unit:'s',group:'Timing'}),opt('max','Maximum fragment duration',[0,16],0,m=>m===1?'-M':'-i',{unit:'s',group:'Timing'}),
      number('atten','Distance attenuation',[1,10],3,{flag:'-a',modes:second}),number('zpoint','Zero image width distance',[0,1],.66,{flag:'-z',modes:second}),
      number('contract','Image contraction',[0,1],.66,{flag:'-c',modes:second}),number('lopnt','Low-pass distance',[0,1],.66,{flag:'-l',modes:second}),
      number('fmix','Low-pass mix',[0,1],.66,{flag:'-f',modes:second}),number('ffrq','Low-pass frequency',[10,(_d,r)=>r/5],500,{flag:'-j',unit:'Hz',rangeText:'10 Hz to sample rate / 5',modes:second}),
      number('up','Fade-in proportion',[0,1],0,{flag:'-k',modes:second}),number('dn','Fade-out proportion',[0,1],0,{flag:'-w',modes:second}),
      number('gain','Gain',[0,1],1,{flag:'-g',common:'gain',modes:second}),toggle('shortStack','-y','Permit short stacks'),toggle('linear','-l','Linear array',{modes:[1]})],
    argv:['@module:etab','chns','strms','pulse','edpth','stkint','cntre','frnt','depth','rolloff','rrnd','prnd','disp','lrnd','ernd','srnd','trnd','seed','min','max','atten','zpoint','contract','lopnt','fmix','ffrq','up','dn','gain','shortStack','linear'],
    modules:[text('etab','Envelope sets (etab, timepoint followed by 7 time-level pairs; times and levels 0–1, starts and ends 0, peak 1)','0 0 0 .1 .4 .2 .8 .5 1 .7 .8 .9 .2 1 0\n'),...(plus?[{use:'fractureShards'}]:[]),{use:'multichannelMonitor'}],sourceCheck:checkMono,
    check:(s,ctx)=>{
      if(ctx.mode===2&&s.chns%4!==0)return 'CDP: “Number of output channels must be a multiple of 4.”';
      if(ctx.mode===2&&s.up+s.dn>=1)return 'CDP: “Fade up and Fade down times must add up to LESS THEN 1.”';
      const data=rows(ctx.command().tables[file]);if(!data.length)return 'CDP: “No data found in envelope data file.”';
      if(data.some(r=>r.length!==15))return 'CDP: “Invalid number of entries: should be 15.”';
      if(data[0][0]!==0||data.some((r,i)=>i&&r[0]<=data[i-1][0]))return 'Envelope set times must start at zero and increase.';
      if(data.some(r=>r[1]!==0||r[2]!==0||r[13]!==1||r[14]!==0))return 'CDP: Envelope must begin at (0,0) and end at (1,0).';
      if(data.some(r=>r.slice(1).some(v=>v<0||v>1)||r.some((v,i)=>i>1&&i%2===1&&v<=r[i-2])))return 'CDP: “Values and envelope-times must lie between 0 and 1 and envelope times must increase.”';
      if(data.some(r=>Math.max(...r.filter((_,i)=>i>=2&&i%2===0))!==1))return 'CDP: “Envelope data does not rise to maximum of 1.0.”';return '';
    },curveCheck:({lowest,values,ctx})=>ctx.curves.lane('stkint').curve&&lowest('stkint')<=0?'CDP: “Stacking value cannot be zero inside a breakpoint file.”':
      ctx.mode===2&&values('frnt').some((v,i,vs)=>i&&v>vs[i-1])?'CDP: “Front value must move from high values to low values.”':'',
    notes:[{id:'FRACTURE-001',text:'new/fracture.c uses mode 1 flags -S, -m, -M for seed, minimum and maximum, and mode 2 uses -h, -m, -i. Source also bounds contract and fmix to 0–1 and adds -g. The short-stack flag is -y.'}]
  });
})();
