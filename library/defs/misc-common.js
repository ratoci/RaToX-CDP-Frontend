// Helpers for MISC definitions, using the existing Text result interface module.
// Read-only views of native time/value files. No data are rewritten.
window.MISC_PLOT = '#182d30';   // background of the read-only plots, as in the Source and Render views
window.MISC_FIELDS = {
  number(id, desc, range, init, unit = '', extra = {}) { return {id, native: id, type: 'number', desc, range, init, unit, ...extra}; },
  integer(id, desc, range, init, extra = {}) { return this.number(id, desc, range, init, '', {type: 'integer', ...extra}); },
  curve(id, desc, range, init, unit = '', extra = {}) { return this.number(id, desc, range, init, unit, {type: 'curve', ...extra}); },
  rows(text) { return text.split(/\r?\n/).map(s => s.split(';')[0].trim()).filter(Boolean).map(s => s.split(/\s+/).map(Number)); }
};
// MODULE: time files. Shows the text files of a process as text and as curves over time.
CDP.modules.miscTimeFiles = (ctx, opts) => {
  const {el, surface, line} = CDP.util;
  const text = CDP.modules.textResult(ctx, {...opts, set: true});
  let canvas, info, panel, traces = [], duration = 1, axes = [0, 1], stacked = false;
  // Draws the curves, on one pair of axes or stacked.
  function paint() {
    const box = surface(canvas.id); if (!box || !traces.length) return;
    const {ctx: g, w, h} = box, l = 40, top = 15, right = w - 12, bottom = h - 25;
    g.clearRect(0, 0, w, h); g.font = '11px system-ui'; g.fillStyle = '#b9cbca';
    const X = t => l + t / duration * (right - l);
    for (let k = 0; k <= 4; k++) { const y = top + k * (bottom - top) / 4; line(g, l, y, right, y, '#44595a'); if (!stacked) g.fillText((axes[1] - k*(axes[1]-axes[0])/4).toFixed(1), 2, y + 4); }
    for (let k = 0; k <= 4; k++) { const t = duration*k/4; g.fillText(t.toFixed(2) + ' s', Math.min(right-38,X(t)), h-5); }
    const n = traces.length;
    g.save(); g.beginPath(); g.rect(0, 0, right + 1, h); g.clip();
    traces.forEach((tr, i) => {
      const rowH = stacked ? (bottom - top)/n : bottom-top;
      const Y = v => top + (stacked ? i*rowH : 0) + (1-(v-axes[0])/(axes[1]-axes[0] || 1))*rowH;
      g.strokeStyle = 'hsl(' + (tr.group*67%360) + ' 64% 66%)'; g.lineWidth = 1.15; g.beginPath();
      tr.rows.forEach(([t,v], j) => { if (j) g.lineTo(X(t),Y(v)); else g.moveTo(X(t),Y(v)); }); g.stroke();
      if (stacked) { g.fillText(String(i+1), 2, top+i*rowH+Math.min(rowH,12)); line(g,l,top+(i+1)*rowH,right,top+(i+1)*rowH,'#44595a'); }
    });
    g.restore();
  }
  return {
    ...text,
    mountResult(holder) {
      text.mountResult(holder);
      canvas = el('canvas', {id: ctx.key+'TimeFiles', class: 'canvas lane', 'aria-label': opts.plotLabel});
      canvas.style.background = MISC_PLOT; if (!opts.stacked) canvas.style.height = '260px';
      info = el('p', {class:'subtle'});
      panel = el('div', {hidden:true}, el('h3', {text: opts.plotLabel}), canvas, info);
      holder.append(panel); new ResizeObserver(paint).observe(canvas);
    },
    update() { text.update(); if (panel) panel.hidden = !traces.length || !!opts.modes && !opts.modes.includes(ctx.mode); },
    // Reads the files CDP wrote and groups them into traces.
    rendered(data) {
      if (opts.modes && !opts.modes.includes(ctx.mode)) return;
      const status = text.rendered(data), files = text.files(), groups = opts.groups(ctx), count = groups.reduce((a,b)=>a+b,0);
      stacked = !!opts.stacked; duration = opts.duration ? opts.duration(ctx) : ctx.duration || 1;
      let group = 0, index = 0;
      traces = files.slice(0,count).map(f => {
        while (group < groups.length-1 && index >= groups[group]) { group++; index=0; }
        index++;
        const rows = MISC_FIELDS.rows(new TextDecoder().decode(f.bytes)).filter(r=>r.length===2 && r.every(Number.isFinite));
        return {rows, group};
      });
      // Fixed axes, or the range of the values CDP wrote. Values held past the duration (a last row at 10000 s) are clipped.
      const all = traces.flatMap(tr => tr.rows.filter(r => r[0] <= duration).map(r => r[1]));
      axes = opts.axes || [all.reduce((a, b) => Math.min(a, b), Infinity), all.reduce((a, b) => Math.max(a, b), -Infinity)];
      const select = document.getElementById('textFile');
      if (select) Array.from(select.options).forEach((o,i) => { o.textContent = files[i].name + ' · ' + (opts.fileRole ? opts.fileRole(i,count,ctx) : 'band '+(i+1)); });
      info.textContent = opts.caption || ''; panel.hidden = false;
      if (stacked) canvas.style.height = Math.min(12000,Math.max(180,traces.length*32))+'px';
      paint(); return status;
    },
    get text() { return text.text; }, files: text.files
  };
};

// HFPERM pages share Chord input and native output modes.
window.MISC_HFPERM = (second = false) => {
  const F=MISC_FIELDS,N=F.number.bind(F),I=F.integer.bind(F),sound=[1,2],text=[3,4],process=second?'hfchords2':'hfchords',key='hfperm'+process;
  const values=c=>F.rows(c.module('notes').text()).flat();
  const bounds=s=>[60+s.bn+12*s.bo,60+s.tn+12*s.to].sort((a,b)=>a-b);
  // How many times each pitch class fits in the chosen range; HFCHORDS2 uses each note once.
  function multiplicities(s,c) {
    const notes=values(c);
    if(second)return [...new Set(notes)].map(()=>1);
    const [lo,hi]=bounds(s),pcs=[...new Set(notes.map(n=>(n%12+12)%12))];
    return pcs.map(pc=>Math.max(0,Math.floor((hi-pc)/12)-Math.ceil((lo-pc)/12)+1));
  }
  function estimate(s,c){const counts=multiplicities(s,c),p=[1];for(const k of counts){p.push(0);for(let i=p.length-1;i>0;i--)p[i]+=p[i-1]*k;}return s.minonly?p[s.minset]||0:p.slice(s.minset).reduce((a,b)=>a+b,0);}
  CDP.process({
    key,program:'hfperm',argv0:process,title:process.toUpperCase(),manual:key,manualLabel:'CDP usage text',engine:['hfperm'],input:'none',dataPanel:true,
    paths:{cdp: 'Outside the CDP manuals › MISC › HFPERM › '+process.toUpperCase(),command:'hfperm '+process},
    intro:second?'Enumerate subsets of the entered notes, using their given MIDI pitches.':'Enumerate combinations of pitch classes and their octave placements in the selected pitch range.',
    modes:[{label:'One sound file'},{label:'Sound files by chord group'},{label:'Note-name text'},{label:'MIDI text'}],
    outputPath:m=>m<3?'/out.wav':'/out.txt',outPattern:m=>m===2?'^out[0-9]+\\.wav$':m>2?'^out\\.txt$':undefined,textResult:m=>m>2,
    params:[
      {id:'sr',type:'choice',label:'Sample rate (sr, 16000–96000 Hz, standard rates)',options:[16000,22050,24000,32000,44100,48000,88200,96000].map(String),args:[16000,22050,24000,32000,44100,48000,88200,96000].map(String),init:4,modes:sound},
      N('nd','Chord duration',[.04,10],1,'s',{modes:sound}),N('gd','Chord gap',[.02,10],1,'s',{modes:sound}),N('pd','Group gap',[.02,10],1,'s',{modes:[1]}),
      I('minset','Minimum chord size',[1,48],1),
      ...(!second?[I('bn','Bottom pitch class',[0,11],0),I('bo','Bottom octave relative to middle C',[-4,4],0),I('tn','Top pitch class',[0,11],0),I('to','Top octave relative to middle C',[-4,4],1)]:[]),
      {id:'srt',type:'choice',label:'Sort order (srt, 0–4)',options:['Root','Top note','Pitch class','Chord type','One of each chord type'],args:['0','1','2','3','4'],init:0},
      {id:'minonly',type:'switch',flag:'-m',desc:'Only minimum-size chords'},{id:'smallfirst',type:'switch',flag:'-s',desc:'Smallest span first'},
      {id:'altsort',type:'switch',flag:'-a',desc:'Alternative final sort'},{id:'octelim',type:'switch',flag:'-o',desc:'Eliminate octave-equivalent chords'}
    ],
    modules:[{use:'chordInput',files:Array.from({length:4},()=>({key:'notes',unit:'midi',range:[0,127]}))},
      {use:'textFile',key:'notes',file:'/notes.txt',label:'Input notes (ifil, MIDI 0–127)',init:'60 64 67\n',loadFromPanel:true},
      {use:'numberedWavs',modes:[2]},{use:'textResult',modes:text,name:process+'.txt',label:'CDP chord list'}],
    argv:['@module:notes','@out','sr','nd','gd','pd','minset',...(!second?['bn','bo','tn','to']:[]),'srt','minonly','smallfirst','altsort','octelim'],
    readout(s,c){const n=estimate(s,c);return 'Estimated maximum candidates before sorting and duplicate elimination: '+n.toLocaleString()+ (c.mode<3?' · up to '+CDP.util.fmt(n*(s.nd+s.gd),1)+' s of sound (before group pauses).':'');},
    check(s,c){const ns=values(c);if(!ns.length||ns.some(v=>!Number.isFinite(v)||v<0||v>127))return 'Enter MIDI pitches from 0 to 127.';
      const counts=multiplicities(s,c);if(counts.some(n=>n===0))return 'Entered range does not span the given harmonic field.';
      if(counts.length<s.minset)return 'Minimum chord size exceeds the distinct note set.';
      const n=estimate(s,c);if(n>100000||c.mode<3&&n*(s.nd+s.gd)>3600)return 'Estimated render is too large; reduce the note set, pitch range or durations.';return '';},
    notes:[{id:'HFPERM-001',text:'DELPERM and DELPERM2 deliberately exit with “This program is currently malfunctioning” (dev/hfperm/hfperm.c:1865); omitted.'},
      {id:'HFPERM-002',text:'Text modes omit sample rate despite usage text (ap_hfperm.c:366–380); HFCHORDS swaps reversed pitch limits (358–364), then removes duplicate pitch classes. The estimate counts candidates before sorting and duplicate elimination.'}]
  });
};
