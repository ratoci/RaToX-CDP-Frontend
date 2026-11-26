import re, base64, os
RTX=os.environ.get('RTX')=='1'
REF='/tmp/claude-0/ref/Iterline.html'
W='/tmp/claude-0/work/esp/'
s=open(REF).read()
def rep(old,new,count=1):
    global s
    c=s.count(old)
    assert c==count,(old[:90],c)
    s=s.replace(old,new)

# engine: envspeak side module; return every output file (modes 10/22 write out_000.wav …)
m=re.search(r'<script type="text/plain" id="workerCode">(.*?)</script>',s,re.S)
worker=m.group(1)
blobs=list(re.finditer(r'[A-Za-z0-9+/=]{2000,}',worker))
assert len(blobs)==2
side=base64.b64encode(open('/tmp/claude-0/pkg/package/wasm/envspeak.wasm','rb').read()).decode()
worker=worker[:blobs[1].start()]+side+worker[blobs[1].end():]
def wrep(old,new):
    global worker
    assert worker.count(old)==1,old
    worker=worker.replace(old,new)
wrep("dynamicLibraries:['iterline.wasm']","dynamicLibraries:['envspeak.wasm']")
wrep("""    const out=engine.FS.readFile('/out.wav');
    self.postMessage({out,...streams()},[out.buffer]);""",
"""    const names=engine.FS.readdir('/').filter(n=>/^out(_\\d+)?\\.wav$/.test(n)).sort();
    if(!names.length)throw Error('CDP wrote no output file.');
    const outs=names.map(name=>({name,bytes:engine.FS.readFile('/'+name)}));
    const out=outs[0].bytes;
    self.postMessage({out,outs,...streams()},outs.map(o=>o.bytes.buffer));""")
if RTX:
    a=worker.index('self.onmessage = async ({data}) => {')
    core_b64=re.findall(r"atob\('([A-Za-z0-9+/=]{2000,})'\)",worker[a:])[0]
    worker=worker[:a]+"const SIDE='"+side+"';\nconst coreReady=WebAssembly.compile(Uint8Array.from(atob('"+core_b64+"'),c=>c.charCodeAt(0)));\n"+open(W+'rtx_worker.js').read()
s=s[:m.start(1)]+worker+s[m.end(1):]

# header
rep('<title>ITERLINE · CDP Toolbox</title>','<title>ENVSPEAK · CDP Toolbox</title>')
rep('<h1>ITERLINE</h1>','<h1>ENVSPEAK</h1>')
rep('Time domain › EXTEND › ITERLINE<span id="modePath">','Time domain › EXTEND › ENVSPEAK<span id="modePath">')
rep('Soundfile › REVERB/DELAY › ITERLINE</div><div><code>iterline iterline</code>','Soundfile › EXTEND/SEGMENT › SEGENV</div><div><code>envspeak envspeak</code>')
rep('value="ITERLINE">','value="ENVSPEAK">')
rep('<h2>ITERLINE parameters</h2>','<h2>ENVSPEAK parameters</h2>')
rep('Render ITERLINE</button>','Render ENVSPEAK</button>')

# manual
a=s.index('<dialog id="manual" class="help"><button onclick="this.parentElement.close()">Close manual</button>')
a2=a+len('<dialog id="manual" class="help"><button onclick="this.parentElement.close()">Close manual</button>')
b=s.index('</dialog>',a)
s=s[:a2]+open(W+'manual.htm').read()+'<p><a href="https://www.composersdesktop.com/docs/html/cgroextd.htm#ENVSPEAK">Original CDP manual ↗</a></p>'+s[b:]

# source: syllable controls under the waveform
rep('<div role="alert" class="msg" id="filemsg"></div>',
    '<div class="controls segbar"><span id="segHint" class="subtle"></span><button id="copyCuts" title="Switch to the cut-list version of this mode with these boundaries as cuts">Edit these boundaries as cuts</button><button id="clearCuts">Clear cuts</button><button id="markGaps">Mark silent gaps</button><button id="clearGaps">Clear points</button></div><div id="segRead" class="subtle"></div><div role="alert" class="msg" id="filemsg"></div>')
# extracted syllables list (modes 10/22)
rep('<audio controls hidden id="outAudio"></audio></section>','<audio controls hidden id="outAudio"></audio><div id="extracted" hidden></div></section>')

notes='''<details class="help" id="engineNotes"><summary>Engine notes · envspeak.c behaviour not in the manual</summary>
<p><b>Modified editor.</b> This CDP page is adapted to the ENVSPEAK engine faults ENVSPEAK-001 and ENVSPEAK-002 so that it shows what CDP will actually play. The adaptation is a separate layer (ENGINE_FAULTS) marked with these IDs in the page source; the segment editor underneath is unchanged and is the one RTX EnvSpeak uses. The entries are recorded in CDP-interface-modules.md.</p><ul>
<li>Syllable boundaries (modes 1–12): the peak level is measured in consecutive windows of wsize from the start of the file. A boundary is placed at each window that is lower than its neighbours, after a descent, if the syllable before it is longer than two splices. The editor draws these boundaries; they match the engine sample for sample.</li>
<li><b>ENVSPEAK-001</b> · Modes 5/6 (17/18) with repet as a curve: the first processed syllable is not repeated, and the shrink step of each syllable uses the repet value read for the previous syllable, so only min(current, previous) repeats are heard. A fixed repet works as described. The repet bars show the repeats you will hear.</li>
<li><b>ENVSPEAK-002</b> · Modes 8/9 (20/21): ratio is taken before the curves are read, so a change applies one syllable late (the first processed syllable uses the value at 0). Ratio points snap to syllable starts.</li>
<li><b>ENVSPEAK-003</b> · A syllable shorter than two splices plus one sample makes the engine loop forever, unless it is the last one, which stops with “No long-enough segments found”. With detected boundaries only the last syllable can be that short; with a cut list any can. The editor blocks both.</li>
<li><b>ENVSPEAK-004</b> · Mode 11/23: the seed does not make the order reproducible in this build. The order changes on each render.</li>
<li><b>ENVSPEAK-005</b> · A very small positive rand (where rand × the shortest syllable is under 2 samples) can loop forever. The editor blocks it.</li>
<li><b>ENVSPEAK-006</b> · Modes 3/4 read attencnt and dbatten once only, although the manual says they may vary over time.</li>
<li><b>ENVSPEAK-007</b> · Every mode except 25 needs at least 4 syllables. Offset must be smaller than the number of syllables minus 3. Seed (mode 11/23) and Nwise (mode 12/24) are stored in the offset slot and checked the same way.</li>
<li>Other curves are read at the end time of each syllable. Nwise is read at 0 for the first group, then at the end of the first syllable of each group for the next.</li>
<li>Modes 10/22 write one file per syllable (out_000.wav, out_001.wav …) and stop at 1000 files.</li>
<li>Mode 25: one time per gap, on an exactly zero sample. CDP removes the whole run of zero samples around it. Only the first channel is tested at the given time.</li>
<li>Cut times are truncated to the sample. A last cut within one sample of the end is ignored.</li>
<li>Output is written as 32-bit float (-f).</li>
</ul></details>'''
rep('<p id="intro" class="process-intro"></p>','<p id="intro" class="process-intro"></p><p id="modeParams" class="subtle"></p>')
rep('<details class="help" id="renderLog">',notes+'<details class="help" id="renderLog">')
rep('</style>','.segbar{align-items:center;gap:8px;margin:4px 0}#segRead{font-size:12px;margin:2px 0 4px}#extracted{margin-top:6px}#extracted .xrow{display:flex;gap:8px;align-items:center;margin:2px 0;font-size:12px}.manual-params dt{font:13px ui-monospace,monospace;font-weight:650;margin-top:6px}.manual-params dd{margin:0 0 0 1.5em}.manual-note{border-left:3px solid var(--blue);background:#e8ebe4;padding:6px 9px;margin:8px 0;font-size:13px}.help pre{white-space:pre-wrap}\n</style>')

# main script
rep('const key="iterline",program="iterline",title="ITERLINE";','const key="envspeak",program="envspeak",title="ENVSPEAK";')
spec=r''' envspeak:{
  sourceClock:true,
  intro:'ENVSPEAK cuts the source into syllables and processes each one. Modes 1–12 find the syllables from the envelope; modes 13–24 do the same operations on cuts you place; mode 25 closes silent gaps. The waveform shows the syllables CDP will use. CDP takes one curve value per syllable, read at the end of the syllable (ratio: at its start). With the grid set to Syllables, points snap to those times, and the bars in each lane show the value every syllable receives.',
  intCurves:['repet','div','which','nwise'],
  modes:['Repeat each syllable','Forwards then backwards','Attenuate N in every N+1','Attenuate all but N in every N+1','Repeat, shrinking from the end','Repeat, shrinking from the start','Repeat one fraction of each syllable','Repeat, each shorter, cutting the end','Repeat, each shorter, cutting the start','Extract each syllable to a file','Shuffle syllable order','Reverse order in groups']
    .flatMap((l,i,a)=>i===a.length-1?[l]:[l]).map(l=>l+' · envelope').concat(['Repeat each syllable','Forwards then backwards','Attenuate N in every N+1','Attenuate all but N in every N+1','Repeat, shrinking from the end','Repeat, shrinking from the start','Repeat one fraction of each syllable','Repeat, each shorter, cutting the end','Repeat, each shorter, cutting the start','Extract each syllable to a file','Shuffle syllable order','Reverse order in groups'].map(l=>l+' · cut list'),['Remove silent gaps']),
  fields:[
   n('wsize','Envelope window (wsize, 5–1000 ms, whole ms)',50,5,1000,{integer:true,modes:[1,2,3,4,5,6,7,8,9,10,11,12]}),
   n('splice','Splice (splice, 2–100 ms, whole ms)',15,2,100,{integer:true,modes:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24]}),
   n('offset','Syllables left unchanged at the start (offset, 0–100)',0,0,100,{integer:true,modes:[1,2,3,4,5,6,7,8,9,13,14,15,16,17,18,19,20,21]}),
   n('attencnt','Group size (attencnt, 1–100, N in every N+1)',1,1,100,{integer:true,modes:[3,4,15,16]}),
   n('dbatten','Attenuation (dbatten, −96 to 0 dB)',-12,-96,0,{modes:[3,4,15,16]}),
   n('seed','Seed (seed, 0–64, also checked as offset)',0,0,64,{integer:true,modes:[11,23]}),
   switchField('z','Repeated fractions keep their length (-z, off/on)',[7,19])
  ],
  curves:[['repet','Repetitions (repet, 1–100)','×',2,1,100],['div','Divisions (div, 1–100)','',3,1,100],['which','Fraction to repeat (which, 1–div)','',1,1,100],['nwise','Group size for reversal (Nwise, 1–100)','',2,1,100],['rand','Length variation (rand, 0–1)','',0,0,1],['ratio','Shortening ratio (ratio, 0.1–1)','',.5,.1,1]],
  laneActive:id=>mode!==25&&({repet:[1,5,6,8,9],div:[7],which:[7],nwise:[12],rand:[1,5,6,7,8,9],ratio:[8,9]})[id].includes(base(mode)),
  curveGroups:{musical:{'Repetition':['repet','div','which','nwise'],'Length':['rand','ratio']}},
  args:(s,m,p,t,tb)=>{
    if(m===25)return [gapsTable(tb)];
    const b=base(m),first=m>12?cutsTable(tb):s.wsize,head=[first,s.splice];
    if(b===10)return head;
    if(b===11)return [...head,s.seed];
    if(b===12)return [...head,p('nwise')];
    if(b===2)return [...head,s.offset];
    if(b===3||b===4)return [...head,s.offset,s.attencnt,s.dbatten];
    if(b===7)return [...head,s.offset,p('div'),p('rand'),p('which'),...(s.z?['-z']:[])];
    if(b===8||b===9)return [...head,s.offset,p('repet'),p('rand'),p('ratio')];
    return [...head,s.offset,p('repet'),p('rand')];
  }
 },
'''
rep(' iterline:{\n  intro:', spec+' iterline:{\n  intro:')
rep("const laneActive=id=>!(key==='motor'&&id==='vary'&&state.fixed);","const laneActive=id=>cfg.laneActive?cfg.laneActive(id):!(key==='motor'&&id==='vary'&&state.fixed);")
rep("function extraProblem(){\n","function extraProblem(){\n if(key==='envspeak')return envspeakProblem();\n")
rep("'/out.wav',...args.map(String)],tables};","key==='envspeak'?'-f/out.wav':'/out.wav',...args.map(String)],tables};")
rep("...(key==='doublets'?{markers:[...markers]}:{})","...(key==='doublets'?{markers:[...markers]}:{}),...(key==='envspeak'?{markers:[...markers],silences:[...silences]}:{})")
rep(" if(key==='doublets')markers=(p.markers||[]).slice();"," if(key==='doublets')markers=(p.markers||[]).slice();\n if(key==='envspeak'){const ok=a=>a===undefined||(Array.isArray(a)&&a.every(Number.isFinite));if(!ok(p.markers)||!ok(p.silences))throw Error('Invalid cut or gap times.');markers=(p.markers||[]).slice();silences=(p.silences||[]).slice();segCache.key='';}")
# results: list every extracted file
rep("const next=parseWave(data.out,true),url=blobURL([data.out],'audio/wav');",
    "const next=parseWave(data.out,true),url=blobURL([data.out],'audio/wav');if(key==='envspeak')showExtracted((data.outs||[]).length>1?data.outs.map(o=>({bytes:o.bytes,d:parseWave(o.bytes).d,download:source.name.replace(/\\.wav$/i,'').replace(/[^\\w.-]+/g,'-')+'-syllable-'+o.name.replace(/^out_|\\.wav$/g,'')+'.wav'})):[]);")
# install module and refresh hooks
esp=open(W+'esp.js').read()
layer=open(W+"esp_engine.js").read() if not RTX else "// RTX EnvSpeak runs the clean segment editor: no engine-fault layer (see ENVSPEAK-001/002).\nconst ENGINE_FAULTS=null;\n"
rep("const listNumbers=()=>","\nconst RTX="+("true" if RTX else "false")+";\n"+layer+"\n"+esp+("\n"+open(W+"rtx_main.js").read() if RTX else "")+"\nconst baseUpdate=update;update=function(){baseUpdate();if(source)syncSegControls();curves?.redraw();};\nconst listNumbers=()=>")
rep("$('notices').href=",open(W+'esp_tail.js').read()+"\n$('notices').href=")
rep("fitPending())return 'Choose how to transfer the source-bound curve.'","fitPending()&&!(key==='envspeak'&&mode===25))return 'Choose how to transfer the source-bound curve.'")

rep("const gridSeconds=()=>Number($('grid').value)/factor();","const gridSeconds=()=>($('grid').value==='syl'?(unit==='s'?.5:1):Number($('grid').value))/factor();")
rep("function snapTime(t){return clamp(","function snapTime(t,id){if($('grid').value==='syl')return clamp($('snap').checked?sylSnap(t,id):t,0,duration);return clamp(")
rep("$('grid').replaceChildren(...options.map(([v,s])=>new Option(s,v)));\n $('grid').value=unit==='s'?.5:1;","$('grid').replaceChildren(...(key==='envspeak'?[new Option('Syllables','syl')]:[]),...options.map(([v,s])=>new Option(s,v)));\n $('grid').value=key==='envspeak'?'syl':unit==='s'?.5:1;")
rep("function grid(ctx,w,h,ruler){\n","function grid(ctx,w,h,ruler){\n if(!ruler&&$('grid').value==='syl'){const b=sylBounds();if(b){for(const t of b)line(ctx,t/duration*w,0,t/duration*w,h,'#c4cbbb');return;}}\n")
rep("grid:Number($('grid').value),snap:","grid:$('grid').value==='syl'?'syl':Number($('grid').value),snap:")
rep(".includes(doc.grid)||",".includes(doc.grid)&&!(key==='envspeak'&&doc.grid==='syl')||")
rep("t=snapTime(x*duration),raw=yValue(id,y),v=id==='pitch'&&$('pitchSnap').checked?Math.round(raw):raw","t=snapTime(x*duration,id),raw=yValue(id,y),v=id==='pitch'&&$('pitchSnap').checked||cfg.intCurves?.includes(id)?Math.round(raw):raw")
rep("const p=params[id]; v=clamp(v,...bounds(id));","const p=params[id]; v=clamp(v,...bounds(id));if(cfg.intCurves?.includes(id))v=Math.round(v);")
rep("else paintTrace(ctx,w,h,id,true);\n","else paintTrace(ctx,w,h,id,true);\n  if(key==='envspeak'&&laneActive(id))paintSyllableValues(ctx,w,h,id);\n")
rep("function paintTrace(ctx,w,h,key,active){","""function paintSyllableValues(ctx,w,h,id){
 const p=params[id],int=(cfg.intCurves||[]).includes(id),spans=sylSpans(id,t=>{const v=at(p,t);return int?Math.round(v):v;});
 ctx.save();ctx.font='10px ui-monospace,monospace';ctx.textAlign='center';
 for(const s of spans){const x0=s.a/duration*w,x1=s.e/duration*w,y=laneY(id,s.v,h);
  ctx.fillStyle=p.color+'40';ctx.fillRect(x0+2,y-3,Math.max(1,x1-x0-4),6);
  ctx.fillStyle=p.color;if(x1-x0>18)ctx.fillText(fmt(s.v,3),(x0+x1)/2,y>18?y-6:y+15);}
 ctx.restore();
}
function paintTrace(ctx,w,h,key,active){""")
rep("return {regroup,fresh,","return {valueAt:(id,t)=>at(params[id],t),regroup,fresh,")
rep("let mode=1,curves=null","let mode=cfg.firstMode||1,curves=null")
rep("cfg.modes.forEach((label,i)=>$('mode').add(new Option((i+1)+' · '+label,i+1)));","cfg.modes.forEach((label,i)=>{if(!cfg.onlyModes||cfg.onlyModes.includes(i+1))$('mode').add(new Option((i+1)+' · '+label,i+1));});")
rep("if(!ok(p.markers)||!ok(p.silences))throw Error('Invalid cut or gap times.');","if(!ok(p.markers)||!ok(p.silences))throw Error('Invalid cut or gap times.');if(cfg.onlyModes&&!cfg.onlyModes.includes(+p.mode))throw Error('This preset uses mode '+p.mode+', which this page does not offer.');")
if RTX:
    rep('<title>ENVSPEAK · CDP Toolbox</title>','<title>RTX EnvSpeak · RTX Processes</title>')
    a=s.index('<header><h1>ENVSPEAK</h1>');b=s.index('</header>',a)
    s=s[:a]+'<header><h1>RTX EnvSpeak</h1><div class="process-paths" aria-label="Process reference paths"><b>RTX Processes</b><div>Time domain › EXTEND › ENVSPEAK, one run per set of values<span id="modePath"></span></div><div><code>envspeak envspeak</code> × runs</div></div>'+s[b:]
    rep('value="ENVSPEAK">','value="RTX EnvSpeak">')
    rep('<h2>ENVSPEAK parameters</h2>','<h2>RTX EnvSpeak parameters</h2>')
    rep('Render ENVSPEAK</button>','Render RTX EnvSpeak</button>')
    rep("intro:'ENVSPEAK cuts the source","onlyModes:[5,6,8,9,17,18,20,21],firstMode:6,\n  intro:'RTX EnvSpeak runs CDP ENVSPEAK once for each different set of values in your curves and takes each syllable from the run made with its own values. This gives modes 5, 6, 8 and 9 the per-syllable control the manual describes: repet works from the first syllable, and ratio applies to the syllable it is set on. Values are read at the end of each syllable; the bars in each lane show the value every syllable receives.',\n  introCDP:'ENVSPEAK cuts the source")
    a=s.index('<p><b>Modified editor.</b>');b=s.index('</p><ul>',a)+4;s=s[:a]+'<ul>'+s[b:]
    rep("<summary>Engine notes · envspeak.c behaviour not in the manual</summary>\n<ul>","<summary>Engine notes · envspeak.c behaviour not in the manual</summary>\n<ul><li>RTX EnvSpeak is not a CDP process. It runs ENVSPEAK (cut-list modes 17, 18, 20, 21; detected syllables are passed as cuts, the same boundaries CDP finds) once per different set of repet, rand and ratio values, with those values fixed. Each syllable is then taken from its run, cut at the points where CDP itself joins syllables, so every crossfade is CDP's. A second channel carrying the source position finds those points and is removed from the result. With constant values the result is identical to one CDP run. It avoids faults ENVSPEAK-001 and ENVSPEAK-002 below; the other guards still apply because the same engine renders.</li>")
    rep("const {argv,tables}=command();$('command').textContent=(argv[0]==='iter'?'mchiter':program)+' '+argv.join(' ');",
        "const rj=rtxJob(),{tables}=rj;$('command').textContent=rtxCommandText(rj);")
    rep("worker.postMessage({argv,tables,inputs:inputFiles()});","worker.postMessage(rj);")
    rep("$('download').dataset.filename=source.name.replace(/\\.wav$/i,'')+'-'+key+'.wav';","$('download').dataset.filename=source.name.replace(/\\.wav$/i,'')+'-rtx-envspeak.wav';")
    open(W+'RTXEnvSpeak.html','w').write(s);print('rtx',len(s))
else:
    open(W+'EnvSpeak.html','w').write(s)
print('wrote',len(s))
