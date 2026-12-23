// CASCADE definition, shared by the plain page (Cascade.html) and Cascade+ (CascadePlus.html, plus = true: same processId,
// controls, command and render, plus the Echo staircase view of defs/cascade-stairs.js).
(() => {
  const {curve, integer, toggle, modes, text, rows, define} = MCHAN_OWN;
  const clips = [1,2,3,4,5], cuts = [6,7,8,9,10];
  const cutFile = '/cuts.txt';
  const paths = ['Preserve source channels','Pan mono echoes right (stereo output)','Alternate left and right (stereo output)','Step clockwise over eight channels (8-channel output)','Alternate direction over eight channels (8-channel output)'];
  // One definition for the plain page and the Cascade+ page. The plus page adds the stairs view; command and render
  // are the same.
  window.CASCADE_PAGE = plus => define(plus?'cascadeplus':'cascade','cascade','cascade',plus?'CASCADE+':'CASCADE', {
    ...(plus?{processId:'cdp.cascade.cascade',manual:'cascade',introSuffix:' Cascade+ page: the same command and render as the plain CASCADE page, with the echo staircase.'}:{}),
    intro: 'Repeat successive segments as superimposed echo sets. Choose a segment length or supply source cut times.',
    modes: modes(...paths.map(p => 'Fixed or varying clip length · ' + p), ...paths.map(p => 'Cut times · ' + p)),
    params: [
      curve('clipsize','Segment duration',[.005,60],.5,{unit:'s',modes:clips,group:'Timing'}),
      curve('echos','Echo count',[1,64],8,{integer:true,group:'Echo count'}),
      curve('clipmax','Random maximum segment duration',[0,60],0,{unit:'s',modes:clips,group:'Timing',note:'0 disables random sizing'}),
      curve('echosmax','Random maximum echo count',[0,64],0,{flag:'-e',integer:true,group:'Echo count',note:'0 disables random count'}),
      curve('rand','Timing scatter',[0,1],0,{flag:'-r',group:'Timing'}),
      integer('seed','Random seed',[0,64],1,{flag:'-s',common:'seed',note:'0 uses a fresh draw'}),
      curve('shredno','Shred parts',[0,64],0,{flag:'-N',integer:true,group:'Shredding',note:'0 disables shredding, curve minimum 2'}),
      curve('shredcnt','Shred repetitions',[0,64],0,{flag:'-C',integer:true,group:'Shredding',note:'0 disables shredding, curve minimum 1'}),
      toggle('shredSource','-a','Shred original segment'),toggle('linear','-l','Decay shape',{states:['logarithmic','linear']}),toggle('normalise','-n','Normalise quiet output')],
    argv: ['clipsize','@module:cuts','echos','clipmax','echosmax','rand','seed','shredno','shredcnt','shredSource','linear','normalise'],
    modules: [text('cuts','Source cut times (cuts, seconds, increasing by more than 0.01 s, at least two values)', '.5 1 1.5\n', cuts),...(plus?[{use:'cascadeStairs'}]:[]),{use:'multichannelMonitor'}],
    sourceCheck: (_s,ctx) => ![1,6].includes(ctx.mode) && ctx.source.channels !== 1 ? 'CDP: “Input must be mono in this mode.”' : '',
    check: (s,ctx) => {
      if (!cuts.includes(ctx.mode)) return '';
      const times = rows(ctx.command().tables[cutFile]).flat();
      if (times.length < 2) return 'CDP: “Must be more than 1 clip time value in file.”';
      if (times.some((t,i) => t-(times[i-1]||0)<=.01)) return 'CDP: “Invalid clip length” (must be greater than 0.01 seconds).';
      const inside = times.filter(t => Math.round(t*ctx.rate)<=Math.round(ctx.d*ctx.rate));
      if (!inside.length || (inside.length===1 && ctx.d-inside[0]<.01)) return 'CDP: “Less than 2 valid clip times in file.”';
      return '';
    },
    // Checks on automated lanes, with CDP's own error texts where CDP has one.
    curveCheck: ({values,highest,lowest,ctx}) => {
      const varying = id => ctx.curves.lane(id).curve;
      if (clips.includes(ctx.mode) && (values('clipmax').some(v=>v>0&&v<.005)||varying('clipmax')&&lowest('clipmax')<.005)) return 'CDP: “Clipmax value invalid (below 0.005 secs)”.';
      if (varying('echosmax') && lowest('echosmax')<1) return 'CDP: “Brktable for echomax contains invalid value (below 1)”.';
      if (varying('shredno') && lowest('shredno')<2) return 'CDP: “Invalid shred number (Minimum 2)”.';
      if (varying('shredcnt') && lowest('shredno')<1) return 'CDP: “Invalid shred count (Minimum 1)”.';
      const n=highest('shredno'), c=highest('shredcnt');
      if (!!n!==!!c) return 'CDP: “SHRED NUMBER and SHRED COUNT must both be set, or must both be zero.”';
      if (ctx.state.shredSource && !n) return 'CDP: “To shred the source, both shred number and shred count must be given.”';
      if (!n) return '';
      let min;
      if (clips.includes(ctx.mode)) min=Math.min(lowest('clipsize'), ...values('clipmax').filter(v=>v>0));
      else {
        const ts=rows(ctx.command().tables[cutFile]).flat().filter(t=>t<=ctx.d);
        min=Math.min(...ts.map((t,i)=>t-(ts[i-1]||0)),...(ctx.d-ts.at(-1)>.01?[ctx.d-ts.at(-1)]:[]));
      }
      if (min<=.015*n) return 'CDP: “Shortest segment must be greater than three splice lengths per shred part.”';
      return '';
    },
    notes:[{id:'CASCADE-001',text:'science/cascade.c sets shred number and count to 0–64, beyond the usage text’s 16. The curve checks also follow the native minimum and paired-setting rules.'},
      {id:'CASCADE-002',text:'The source checks the shred-number table when validating a varying shred count. The editor exposes both native curves.'}]
  });
})();
