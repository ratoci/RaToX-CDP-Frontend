// segment-editor.js · clean segment editor (library candidate). Extracted from EnvSpeak.html, 26 November 2026.
// Needs the shared shell: source, state, mode, markers, segments(), curves, drawSource, update, markChanged, syncFields.
// Install ENGINE_FAULTS (or set it to null) and RTX before this file.

// MODULE: Segment editor · ENVSPEAK syllables (library candidate, see CDP-interface-modules.md › Segment boundaries,
// Per-segment curve reading). Detection is a port of envspeak.c (extract_env_from_sndfile + envtrofsget), checked
// against the engine. Cut lists (modes 13–24) and silence points (mode 25) are edited on the waveform.
// The module itself is engine-neutral: a curve value applies to a segment at the segment's end.
// Engine faults are NOT handled here. They live in the ENGINE_FAULTS layer (envspeak-engine-faults.js), which the
// CDP page installs and RTX EnvSpeak leaves out (ENGINE_FAULTS=null). Search for "ENVSPEAK-0" to find every use.
const base=m=>m>12&&m<25?m-12:m;
const isCutMode=()=>mode>12&&mode<25,isGapMode=()=>mode===25,isEnvMode=()=>mode<=12;
let silences=[],segCache={key:'',seg:null};
function interleaved(){
  if(!source)return null;if(source.channels===1)return source.samples;
  if(source.inter)return source.inter;
  const w=parseWave(source.bytes,false,true),n=w.samples.length,ch=w.channels,out=new Float32Array(n*ch);
  for(let i=0;i<n;i++)for(let c=0;c<ch;c++)out[i*ch+c]=c?w.pcm[c][i]:w.samples[i];
  source.inter=out;return out;
}
function detectSyllables(){
  const pcm=interleaved(),ch=source.channels,rate=source.rate,insams=pcm.length;
  const win=Math.round(state.wsize*.001*rate)*ch,gp=Math.round(state.splice*.001*rate),minseglen=gp*2*ch;
  const envcnt=Math.ceil(insams/win),env=new Float32Array(envcnt+1);
  for(let w=0;w<envcnt;w++){let m=0;const e=Math.min(insams,(w+1)*win);for(let i=w*win;i<e;i++){const v=Math.abs(pcm[i]);if(v>m)m=v;}env[w]=m;}
  const trough=q=>{for(let r=Math.max(0,q-1);r<=Math.min(envcnt-1,q+1);r++)if(env[q]>env[r])return false;return true;};
  const trofs=[];let up=envcnt>1&&env[1]>env[0],last=0;
  for(let q=0;q+1<envcnt;q++){const p=q+1;
    if(up){if(env[p]<env[q])up=false;}
    else if(env[p]>env[q]){if(trough(q)){const at=q*win;if(at-last>minseglen){trofs.push(at/ch);last=at;}}up=true;}
  }
  return trofs;
}
function cutFrames(){return markers.map(t=>Math.trunc(t*source.rate));}
// Boundaries in frames: interior boundaries plus the end of file, as CDP stores them.
function segments(){
  if(!source||isGapMode())return null;
  const k=JSON.stringify([source.name,source.d,mode>12,state.wsize,state.splice,markers]);
  if(segCache.key===k)return segCache.seg;
  const frames=source.samples.length,gp=Math.round(state.splice*.001*source.rate);
  let trofs;
  if(isEnvMode())trofs=detectSyllables();
  else{trofs=cutFrames();if(trofs.length&&trofs[trofs.length-1]>=frames-1)trofs.pop();}
  const seg={trofs,frames,gp,minseg:2*gp+1};segCache={key:k,seg};return seg;
}
// Curve reading per syllable, as envspeak.c does it. Times in seconds on the source clock.
function sylBounds(){const s=segments();if(!s)return null;return [0,...s.trofs,s.frames].map(f=>f/source.rate);}
// Snap a curve point to the read time of the syllable under the pointer: its end,
// unless the fault layer moves the read to the syllable start (ENVSPEAK-002).
function sylSnap(t,id){
  const b=sylBounds();if(!b)return t;let i=1;
  if(ENGINE_FAULTS?.readsAtStart(id)){while(i<b.length-1&&b[i]<=t+1e-9)i++;return b[i-1];}
  while(i<b.length-1&&b[i]<t-1e-9)i++;return b[i];
}
// The value each syllable (or Nwise group) receives. val(t) returns the curve value at t.
function sylSpans(id,val){
  const b=sylBounds();if(!b)return [];const n=b.length-1,bm=base(mode),off=[1,5,6,7,8,9].includes(bm)?state.offset:0,out=[];
  if(id==='nwise'){let k=0,t=0;while(k<n){const g=Math.max(1,Math.round(val(t)));out.push({a:b[k],e:b[Math.min(n,k+g)],v:g});t=b[k+1];k+=g;}return out;}
  for(let i=off;i<n;i++){
    const t=ENGINE_FAULTS?.readTime(id,i,off,b)??b[i+1];
    let v=val(t);if(ENGINE_FAULTS)v=ENGINE_FAULTS.heard(id,i,off,v,val,b);
    out.push({a:b[i],e:b[i+1],v});}
  return out;
}
function curveMax(id){const p=curves?.snapshot()?.parameters?.[id];if(!p)return null;return p.curve&&p.points?.length?Math.max(...p.points.map(x=>x[1])):p.value;}
function curveMinPositive(id){const p=curves?.snapshot()?.parameters?.[id];if(!p)return null;const vs=p.curve&&p.points?.length?p.points.map(x=>x[1]):[p.value];const pos=vs.filter(v=>v>0);return pos.length?Math.min(...pos):0;}
function curveStart(id){const p=curves?.snapshot()?.parameters?.[id];if(!p)return null;return p.curve&&p.points?.length?p.points[0][1]:p.value;}
function envspeakProblem(){
  if(!source)return '';
  const b=base(mode);
  if(isGapMode()){
    if(!silences.length)return 'Place at least one point inside a silent gap (click the waveform, or use Mark silent gaps).';
    const pcm=interleaved(),ch=source.channels;
    for(const t of silences){const i=Math.trunc(t*source.rate)*ch;if(i>=pcm.length||pcm[i]!==0)return 'The point at '+seconds(t)+' is not on a zero sample. CDP only removes gaps of exact digital silence.';}
    return '';
  }
  if(isCutMode()){
    if(!markers.length)return 'Place the cut times on the waveform (click to add, Shift-click to remove), or copy the detected syllables.';
    if(markers.some(t=>t<0||t>source.d))return 'Cut times must lie within the source.';
  }
  const s=segments();if(!s)return '';
  const T=[...s.trofs,s.frames],n=s.trofs.length;
  if(isEnvMode()&&n===0)return 'No syllable boundaries found. CDP stops with “Failed to find any envelope troughs”. Try a smaller window (wsize).';
  // ENVSPEAK-003 (engine fault): a segment shorter than 2 splices + 1 frame hangs CDP, or errors if it is the last one.
  let last=0;
  for(let i=1;i<=n;i++){const size=T[i]-last;
    if(size<s.minseg){
      if(i<n)return 'Syllable '+(i+1)+' is shorter than two splices ('+fmt(2*state.splice,3)+' ms). CDP would hang. Move the cuts apart or shorten the splice.';
      return 'The last syllable is shorter than two splices ('+fmt(2*state.splice,3)+' ms). CDP stops with “No long-enough segments found”. Shorten the splice or move the last cut.';}
    last=T[i];}
  // ENVSPEAK-007: seed and Nwise share the offset slot and its check.
  const slot=b===11?state.seed:b===12?Math.round(curveStart('nwise')??2):b===10?0:state.offset;
  if(slot>=n-2){
    const what=b===11?'Seed':b===12?'Group size (Nwise) at the start':'Offset';
    return n<3?'CDP needs at least 4 syllables. Found '+(n+1)+'.':what+' ('+slot+') must be smaller than the number of syllables minus 3 ('+(n-2)+'). CDP stores '+(b===11||b===12?'this value in the offset slot and checks it as an offset.':'the offset this way.');
  }
  if((b===3||b===4)&&n<1+state.offset+state.attencnt)return 'Too few syllables ('+(n+1)+') for this group size and offset.';
  if(RTX&&source.samples.length>=2**24)return 'RTX EnvSpeak handles sources up to '+fmt(2**24/source.rate,4)+' s at this sample rate.';
  if(b===10&&n+1>=1000)return 'Mode '+mode+' writes one file per syllable. CDP stops at 1000 files.';
  if(b===7&&Math.round(curveMax('which'))>Math.round(curveMax('div')))return 'Which fraction (which) cannot exceed the number of divisions (div).';
  // ENVSPEAK-005 (engine fault): a rand that rounds to under 2 samples of variation can loop forever.
  if([1,5,6,7,8,9].includes(b)){const r=curveMinPositive('rand');if(r>0){let shortest=Infinity;let l=0;for(const t of T){shortest=Math.min(shortest,t-l);l=t;}if(Math.round(shortest*r)<2)return 'Length variation (rand) is so small that CDP can loop forever on the shortest syllable. Use 0 or at least '+fmt(2/shortest,4)+'.';}}
  return '';
}
function readoutText(){
  if(!source)return '';
  if(isGapMode()){const runs=zeroRuns();return silences.length+' point'+(silences.length===1?'':'s')+' · '+runs.length+' silent gap'+(runs.length===1?'':'s')+' of exact zero longer than 1 ms in the source.';}
  const s=segments();if(!s)return '';
  const lens=[];let l=0;for(const t of [...s.trofs,s.frames]){lens.push((t-l)/source.rate);l=t;}
  return (s.trofs.length+1)+' syllables'+(isEnvMode()?' detected':' from the cut list')+' · '+fmt(Math.min(...lens),3)+'–'+fmt(Math.max(...lens),3)+' s long.';
}
function zeroRuns(){
  const pcm=interleaved(),ch=source.channels,n=source.samples.length,min=Math.max(1,Math.round(.001*source.rate)),runs=[];
  let start=-1;
  for(let i=0;i<=n;i++){let z=i<n;if(z)for(let c=0;c<ch;c++)if(pcm[i*ch+c]!==0){z=false;break;}
    if(z&&start<0)start=i;else if(!z&&start>=0){if(i-start>=min)runs.push([start,i]);start=-1;}}
  return runs;
}
const baseDrawSource=drawSource;
drawSource=function(){
  baseDrawSource();const cv=$('source');if(!source||!cv.clientWidth||!cv.clientHeight)return;
  // draw over the shell's waveform; surface() would clear it
  const ctx=cv.getContext('2d'),w=cv.clientWidth,h=cv.clientHeight;
  if(isGapMode()){
    for(const [a,b] of zeroRuns()){ctx.fillStyle='#9fd3ff33';ctx.fillRect(a/source.samples.length*w,0,Math.max(1,(b-a)/source.samples.length*w),h);}
    for(const t of silences){const x=t/source.d*w;line(ctx,x,0,x,h,'#7fc4ff',2);}
    return;
  }
  const s=segments();if(!s)return;
  const T=[0,...s.trofs,s.frames];
  for(let i=0;i+1<T.length;i++)if(i%2){ctx.fillStyle='#ffdc7022';ctx.fillRect(T[i]/s.frames*w,0,(T[i+1]-T[i])/s.frames*w,h);}
  for(const t of s.trofs){const x=t/s.frames*w;line(ctx,x,0,x,h,isCutMode()?'#ffb178':'#ffdc70',2);}
  ctx.fillStyle='#e9ece2';ctx.font='11px ui-monospace,monospace';
  for(let i=0;i+1<T.length&&T.length<80;i++)ctx.fillText(String(i+1),T[i]/s.frames*w+3,12);
};
const MODE_TEXT={
  1:['offset, repet, rand','Each syllable plays repet times in a row. rand varies the length of the repeats.'],
  2:['offset','Each syllable plays forwards, then backwards.'],
  3:['offset, attencnt, dbatten','In every group of attencnt+1 syllables, attencnt are lowered by dbatten.'],
  4:['offset, attencnt, dbatten','In every group of attencnt+1 syllables, all but attencnt are lowered by dbatten.'],
  5:['offset, repet, rand','Each syllable plays repet times. Each repeat loses a further 1/repet of the syllable from its end, so the last one is 1/repet long. The amount is set by repet; there is no ratio in this mode (ratio is in modes 8–9 and 20–21).'],
  6:['offset, repet, rand','Each syllable plays repet times. Each repeat loses a further 1/repet of the syllable from its start, so the last one is 1/repet long. The amount is set by repet; there is no ratio in this mode (ratio is in modes 8–9 and 20–21).'],
  7:['offset, div, rand, which, -z','Each syllable is divided into div parts, and part number which is repeated div times. With -z the repeats do not grow in size.'],
  8:['offset, repet, rand, ratio','Each syllable plays repet times. Each repeat is ratio times the length of the one before, cut from the end.'],
  9:['offset, repet, rand, ratio','Each syllable plays repet times. Each repeat is ratio times the length of the one before, cut from the start.'],
  10:['','Each syllable is written to its own file.'],
  11:['seed','The syllables are played in random order.'],
  12:['Nwise','The order of the syllables is reversed within groups of Nwise.'],
  25:['timesfile (points on the waveform)','Each marked silent gap is removed.']};
function repetVaries(){const p=curves?.snapshot()?.parameters?.repet;return !!(p&&p.curve&&p.points?.length&&new Set(p.points.map(x=>Math.round(x[1]))).size>1);}
function syncSegControls(){
  $('copyCuts').hidden=!isEnvMode();$('clearCuts').hidden=!isCutMode();$('markGaps').hidden=!isGapMode();$('clearGaps').hidden=!isGapMode();
  $('segHint').textContent=isEnvMode()?'Yellow lines: syllable boundaries CDP finds with this window and splice. Drag a line to move it (this switches to the cut-list mode).':isCutMode()?'Click to add a cut, drag a cut to move it, Shift-click to remove the nearest. '+markers.length+' cut'+(markers.length===1?'':'s')+'.':'Click inside a silent gap (blue) to mark it for removal, drag a point to move it, Shift-click to remove the nearest.';
  $('segRead').textContent=readoutText();
  const b=base(mode),mt=MODE_TEXT[b];
  if(mt){const first=isGapMode()?'':(isEnvMode()?'wsize':'cut list')+', splice'+(mt[0]?', ':'');
    let note='';
    if(RTX)note=' Each syllable is rendered by ENVSPEAK with its own fixed values, read from the curves at the end of the syllable.';
    else if(ENGINE_FAULTS)note=ENGINE_FAULTS.note(b);
    $('modeParams').textContent='Mode '+mode+' uses '+first+mt[0]+'. '+mt[1]+note;}
}
$('copyCuts').onclick=()=>{const s=segments();if(!s)return;markers=s.trofs.map(f=>f/source.rate);mode=mode+12;segCache.key='';curves?.regroup();markChanged();syncFields();};
$('clearCuts').onclick=()=>{markers=[];segCache.key='';markChanged();update();drawSource();syncSegControls();};
$('markGaps').onclick=()=>{silences=zeroRuns().filter(([a,b])=>a>0&&b<source.samples.length).map(([a,b])=>Math.floor((a+b)/2)/source.rate);markChanged();update();drawSource();syncSegControls();};
$('clearGaps').onclick=()=>{silences=[];markChanged();update();drawSource();syncSegControls();};
function cutsTable(tb){tb['/cuts.txt']=markers.map(t=>t.toFixed(6)).join('\n')+'\n';return '/cuts.txt';}
function gapsTable(tb){tb['/gaps.txt']=silences.map(t=>t.toFixed(6)).join('\n')+'\n';return '/gaps.txt';}
// Rendered syllables (modes 10 and 22): one file each.
let extracted=[];
function showExtracted(files){
  for(const f of extracted)URL.revokeObjectURL(f.url);
  extracted=files.map(f=>({...f,url:blobURL([f.bytes],'audio/wav')}));
  const box=$('extracted');box.replaceChildren();box.hidden=!extracted.length;if(!extracted.length)return;
  const head=document.createElement('div');head.className='controls';
  const all=document.createElement('button');all.textContent='Download all '+extracted.length+' files';all.onclick=()=>{extracted.forEach((f,i)=>setTimeout(()=>{const a=document.createElement('a');a.href=f.url;a.download=f.download;a.click();},i*250));};
  head.append(all);box.append(head);
  extracted.forEach((f,i)=>{const row=document.createElement('div');row.className='xrow';
    const play=document.createElement('button');play.textContent='▶ '+(i+1);play.onclick=()=>{$('outAudio').src=f.url;$('outAudio').hidden=false;$('outAudio').play().catch(()=>{});};
    const name=document.createElement('span');name.className='mono';name.textContent=f.download+' · '+fmt(f.d,3)+' s';
    const dl=document.createElement('button');dl.textContent='Download';dl.onclick=()=>{const a=document.createElement('a');a.href=f.url;a.download=f.download;a.click();};
    row.append(play,name,dl);box.append(row);});
}

// --- waveform editing (inserted at the end of the shell script) ---
// Source waveform editing: click adds a cut or gap point, drag moves it, Shift-click removes the nearest.
// Dragging a detected boundary (modes 1–12) switches to the cut-list version of the mode first.
const basePointer=$('source').onpointerdown,baseMove=$('source').onpointermove,baseLost=$('source').onlostpointercapture;
let dragCut=null;
const editList=()=>isGapMode()?silences:markers;
const frameTime=e=>Math.round(pointerTime(e)*source.rate)/source.rate;
function nearIndex(times,e,px=6){
  const r=$('source').getBoundingClientRect(),x=e.clientX-r.left;let best=-1,bd=px;
  times.forEach((t,i)=>{const d=Math.abs(t/source.d*r.width-x);if(d<=bd){bd=d;best=i;}});return best;
}
function afterEdit(){segCache.key='';markChanged();update();drawSource();syncSegControls();}
$('source').onpointerdown=e=>{
  if(!source||e.button!==0)return basePointer?.(e);
  if(isEnvMode()){
    const s=segments(),i=s?nearIndex(s.trofs.map(f=>f/source.rate),e):-1;
    if(i<0||e.shiftKey)return basePointer?.(e);
    $('copyCuts').onclick();dragCut={i};$('source').setPointerCapture(e.pointerId);return;
  }
  if(!(isCutMode()||isGapMode()))return basePointer?.(e);
  const list=editList(),t=frameTime(e),i=nearIndex(list,e);
  if(e.shiftKey){
    if(list.length){const near=i>=0?i:list.indexOf(list.reduce((a,b)=>Math.abs(t-a)<=Math.abs(t-b)?a:b));list.splice(near,1);}
    afterEdit();return;
  }
  if(i>=0){dragCut={i};$('source').setPointerCapture(e.pointerId);return;}
  if(t>0&&t<source.d&&!list.includes(t)){list.push(t);list.sort((a,b)=>a-b);dragCut={i:list.indexOf(t)};$('source').setPointerCapture(e.pointerId);}
  afterEdit();
};
$('source').onpointermove=e=>{
  if(!dragCut)return baseMove?.(e);
  if(!$('source').hasPointerCapture(e.pointerId))return;
  const list=editList(),i=dragCut.i,step=1/source.rate;
  const lo=(i>0?list[i-1]:0)+step,hi=(i+1<list.length?list[i+1]:source.d)-step;
  list[i]=Math.min(hi,Math.max(lo,frameTime(e)));
  segCache.key='';drawSource();syncSegControls();curves?.redraw();
};
$('source').onlostpointercapture=e=>{
  if(!dragCut)return baseLost?.(e);
  dragCut=null;afterEdit();
};
$('snap').checked=true;
