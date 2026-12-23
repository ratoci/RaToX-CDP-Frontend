// CRUMBLE definition, shared by the plain page (Crumble.html) and Crumble+ (CrumblePlus.html, plus = true: same processId,
// controls, command and render, plus the Breaking plate view of defs/crumble-plate.js).
(() => {
  const {number,integer,curve,modes,define,checkMono}=MCHAN_OWN;
  const duration = d=>d;
  const time=(id,desc,mode)=>number(id,desc,[0,duration],0,{unit:'s',rangeText:'0 s to source duration',...(mode?{modes:mode}:{})});
  // One definition for the plain page and the Crumble+ page, which adds the plate view. Command and render are the
  // same.
  window.CRUMBLE_PAGE = plus => define(plus?'crumbleplus':'crumble','crumble','sound',plus?'CRUMBLE+':'CRUMBLE',{
    ...(plus?{processId:'cdp.crumble.crumble',manual:'crumble',introSuffix:' Crumble+ page: the same command and render as the plain CRUMBLE page, with the breaking plate view.'}:{}),
    intro:'Split a mono image into progressively smaller groups of channels.', modes:modes('Eight channels','Sixteen channels'),
    timeline:{init:d=>d,sectionTitle:'Output automation timeline'},
    params:[time('stt','Start of splitting'),time('dur1','Two-image duration'),time('dur2','Four-image duration'),time('dur3','Eight-image duration',[2]),
      integer('orient','First block starting channel',[1,16],1,{rangeText:'1–8 in mode 1, 1–16 in mode 2'}),
      curve('size','Segment duration',[.01000001,duration],d=>Math.min(.25,d/2),{unit:'s',rangeText:'0.01000001 s to source duration',group:'Timing'}),
      curve('rand','Segment length scatter',[0,1],0,{group:'Timing'}),curve('iscat','Source time scatter',[0,1],0,{group:'Timing'}),
      curve('oscat','Output time scatter',[0,1],0,{group:'Timing'}),curve('ostrch','Output time stretch',[1,64],1,{group:'Timing'}),
      curve('pscat','Pitch scatter',[0,12],0,{unit:'semitones',group:'Pitch'}),integer('seed','Random seed',[1,256],1,{common:'seed'}),
      number('splice','Splice length',[2,50],5,{flag:'-s',unit:'ms',common:'splice'}),curve('tail','Exponential tail',[0,1000],0,{flag:'-t',unit:'ms',group:'Timing'}),
      number('termination','Terminate output at',[0,3600],0,{native:'dur',unit:'s',flag:'-d',note:'0 uses the natural end'})],
    argv:['stt','dur1','dur2','dur3','orient','size','rand','iscat','oscat','ostrch','pscat','seed','splice','tail','termination'],
    ...(plus?{modules:[{use:'crumblePlate'},{use:'multichannelMonitor'}]}:{}),
    sourceCheck:checkMono,check:(s,ctx)=>s.orient>(ctx.mode===1?8:16)?'Starting channel exceeds the output channel count.':
      s.stt+s.dur1+s.dur2+(ctx.mode===2?s.dur3:0)>=ctx.d?'CDP: “Sum of durations of splitting processes extends beyond end of input file.”':'',
    notes:[{id:'CRUMBLE-001',text:'science/crumble.c accepts the undocumented -d termination time (0–3600 s), in addition to -s and -t.'}]
  });
})();
