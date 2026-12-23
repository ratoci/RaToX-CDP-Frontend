// UNKNOT · science/unknot.c:592–655, 904–1077.
(() => {
  const F=MISC_FIELDS,N=F.number.bind(F),I=F.integer.bind(F),{el,surface,line}=CDP.util;
  const initial=['0 60 0.8 1\n0.4 62 0.8 2\n2.2 67 0.8 3\n4 60 0.8 4\n','0 64 0.8 5\n0.7 65 0.8 6\n3.1 64 0.8 7\n4 72 0.8 8\n'];
  // MODULE: patterns. An ordered list of rhythm patterns as text files.
  CDP.modules.unknotPatterns=ctx=>{
    let patterns=initial.slice(), list;
    function change(){ctx.markChanged();ctx.update();}
    function draw(){list.replaceChildren(...patterns.map((p,i)=>{
      const area=el('textarea',{rows:5,spellcheck:'false','aria-label':'Pattern '+(i+1),oninput:e=>{patterns[i]=e.target.value;change();}});area.value=p;
      const load=el('input',{type:'file',accept:'.txt,text/plain',onchange:async e=>{if(e.target.files[0]){patterns[i]=await e.target.files[0].text();draw();change();}}});
      const move=d=>{[patterns[i],patterns[i+d]]=[patterns[i+d],patterns[i]];draw();change();};
      return el('div',{class:'data-text'},el('label',{text:'Pattern '+(i+1)+' (time ≥ 0 s, MIDI integer 0–127, level >0 to 1, position 0–8)'}),area,
        el('div',{class:'controls'},load,el('button',{text:'Up',disabled:i===0,onclick:()=>move(-1)}),el('button',{text:'Down',disabled:i===patterns.length-1,onclick:()=>move(1)}),
        el('button',{text:'Remove',disabled:patterns.length<=2,onclick:()=>{patterns.splice(i,1);draw();change();}})));
    }));}
    return {
      mount(holder){list=el('div',{});holder.append(el('h3',{text:'Ordered pattern files'}),list,el('button',{text:'Add pattern',onclick:()=>{patterns.push(initial[0]);draw();change();}}));draw();},
      argument(tables){return patterns.map((p,i)=>{const path='/pattern'+(i+1)+'.txt';tables[path]=p;return path;});},
      loadText(path,t){const m=path.match(/^\/pattern(\d+)\.txt$/);if(!m||Number(m[1])>patterns.length)return;patterns[m[1]-1]=t;draw();change();return 'pattern '+m[1];},
      patterns:()=>patterns,save:()=>({patterns:patterns.slice()}),restore(p){if(!Array.isArray(p.patterns)||p.patterns.length<2||p.patterns.some(t=>typeof t!=='string'))throw Error('At least two pattern files required.');patterns=p.patterns.slice();draw();}
    };
  };
  // MODULE: plot. Draws the MIDI events of the result.
  CDP.modules.unknotPlot=ctx=>{
    let canvas,rows=[];
    function draw(){const b=surface(canvas.id);if(!b||!rows.length)return;const {ctx:g,w,h}=b;
      g.clearRect(0,0,w,h);const max=rows.reduce((a,r)=>Math.max(a,r[0]),0)||1;
      const ps=rows.map(r=>r[1]),lo=Math.max(0,ps.reduce((a,b)=>Math.min(a,b))-2),hi=Math.min(127,ps.reduce((a,b)=>Math.max(a,b))+2);g.font='11px system-ui';
      for(let j=0;j<=4;j++){let y=10+j*(h-35)/4;line(g,35,y,w-12,y,'#44595a');g.fillStyle='#b9cbca';g.fillText((hi-j*(hi-lo)/4).toFixed(0),2,y);}
      g.fillStyle='#b9cbca';for(let j=0;j<=4;j++)g.fillText((max*j/4).toFixed(1)+' s',Math.min(w-42,35+j*(w-47)/4),h-5);
      for(const [t,m,lev,pos] of rows){g.fillStyle='hsl('+Math.round(pos*45)+' 65% 65% / '+Math.max(.15,lev)+')';g.fillRect(35+t/max*(w-47),10+(hi-m)/(hi-lo)*(h-35)-1,3,3);}
    }
    return {mountResult(holder){canvas=el('canvas',{id:'unknotPlot',class:'canvas lane','aria-label':'Event time and MIDI pitch, colour by position'});canvas.style.background=MISC_PLOT;canvas.hidden=true;holder.append(canvas);new ResizeObserver(draw).observe(canvas);},
      update(){canvas.hidden=ctx.mode===3||!rows.length;},
      rendered(data){if(ctx.mode===3)return;rows=F.rows(new TextDecoder().decode(data.out)).filter(r=>r.length===4&&r.every(Number.isFinite));canvas.hidden=false;draw();}};
  };
  const out=[1,2],repeat=(id,desc,lo=0)=>I(id,desc,[lo,256],2,{modes:out});
  CDP.process({
    key:'unknot',program:'unknot',argv0:'unknot',title:'UNKNOT',manual:'unknot',manualLabel:'CDP usage text',engine:['unknot'],input:'none',dataPanel:true,
    paths:{cdp: 'Outside the CDP manuals › MISC › UNKNOT',command:'unknot unknot'},
    intro:'Combine event patterns, gradually regularising their timing and spatial distribution, or reverse this process. The last row of each pattern marks its end.',
    modes:[{label:'Unknot'},{label:'Knot'},{label:'Count steps'}],textResult:true,outputPath:m=>m===3?'':'/out.txt',outPattern:m=>m===3?undefined:'^out\\.txt$',
    params:[repeat('r_pats','Original pattern repetitions'),repeat('r_combos','Combination repetitions'),repeat('r_all','Combined pattern repetitions'),repeat('r_unknots','Repetitions per step',1),repeat('r_goal','Goal repetitions'),
      {id:'spacetyp',type:'choice',label:'Spatial redistribution (spacetyp, 0–5)',options:['None','Alternating','Clockwise','Anticlockwise','Clockwise/anticlockwise','Anticlockwise/clockwise'],args:['0','1','2','3','4','5'],init:0,modes:out},
      N('cha','First channel position',[0,8],1,'',{modes:out}),N('chb','Second channel position',[0,8],1,'',{modes:out}),
      N('min','Regular-pulse tolerance',[.000002,.1],.1,'s',{flag:'-m'}),I('clip','Events moved per step',[1,16],1,{flag:'-c'}),
      {id:'titles',type:'switch',flag:'-t',desc:'Include pattern titles',modes:out},{id:'endspace',type:'switch',flag:'-e',desc:'Redistribute at end',modes:out}],
    argv:m=>['@module:unknotPatterns','@out',...(m===3?[]:['@module:combos','r_pats','r_combos','r_all','r_unknots','r_goal','spacetyp','cha','chb']),'min','clip','titles','endspace'],
    modules:[{use:'unknotPatterns'},{use:'textFile',key:'combos',file:'/combos.txt',label:'Pattern combinations (combos: 0 = none; each row two or more distinct pattern numbers)',init:'0',modes:out,inline:t=>t.trim()==='0'?'0':null,loadFromPanel:true},
      {use:'printedResult',modes:[3],name:'unknot-count.txt'},{use:'textResult',label:'Native events or printed count',name:'unknot.txt'},{use:'unknotPlot'}],
    check(s,c){const p=c.module('unknotPatterns').patterns();
      for(const [i,t] of p.entries()){const rows=F.rows(t);if(rows.length<2||rows.some((r,j)=>r.length!==4||!r.every(Number.isFinite)||(j===0?r[0]!==0:r[0]<rows[j-1][0])||!Number.isInteger(r[1])||r[1]<0||r[1]>127||r[2]<=0||r[2]>1||r[3]<0||r[3]>8))return 'Pattern '+(i+1)+' must have at least two valid time MIDI level position rows, starting at zero.';}
      if(c.mode!==3){const t=c.module('combos').text();if(t.trim()!=='0'){const rows=F.rows(t);if(!rows.length||rows.some(r=>r.length<2||r.some(n=>!Number.isInteger(n)||n<1||n>p.length)||new Set(r).size!==r.length))return 'Each combination must list two or more distinct valid pattern numbers.';}}
      return '';},
    notes:[{id:'UNKNOT-001',text:'Mode 3 counts steps and writes no file (unknot.c:592–600); the page sends only -m and -c after the pattern files and shows printed output.'},
      {id:'UNKNOT-002',text:'The last row of each pattern is an end marker, not a sounding event (unknot.c:1130–1170). The engine warns when pattern end times differ.'}]
  });
})();
