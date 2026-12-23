// Shared numeric spectrum text support. Native pairs, not resampled.
window.SPECTRUM_TEXT = (() => {
  const N=MISC_FIELDS.number.bind(MISC_FIELDS),I=MISC_FIELDS.integer.bind(MISC_FIELDS),rows=MISC_FIELDS.rows;
  const rate=s=>[44100,48000,88200,96000][s.rate];
  const rateField={id:'rate',native:'srate',type:'choice',label:'Sample rate (srate, 44100 / 48000 / 88200 / 96000 Hz)',options:['44100','48000','88200','96000'],args:['44100','48000','88200','96000'],init:0};
  const pointsField=I('points','Analysis points',[2,32768],1024,{native:'pointcnt',rangeText:'powers of two, 2–32768; .ana maximum 8192'});
  const graph=Array.from({length:4411},(_,i)=>i*5+' '+(0.1+0.9*Math.exp(-(((i*5-440)/100)**2))).toFixed(6)).join('\n')+'\n';
  const lines='110 0.9\n440 0.6\n1200 0.3\n';
  const field=(init=graph,label='Frequency/amplitude graph (indatafile, frequency 0–Nyquist Hz, amplitude ≥0)')=>({use:'textFile',key:'spectrum',file:'/data.txt',init,label,loadFromPanel:true});
  // Checks rows of frequency and amplitude.
  function validate(t,nyquist=Infinity,{signed=false,increasing=true,ampmax=Infinity}={}) {
    const a=rows(t);
    if(!a.length||a.some((r,i)=>r.length!==2||!r.every(Number.isFinite)||(!signed&&r[0]<0)||Math.abs(r[0])>nyquist||r[1]<0||r[1]>ampmax||(increasing&&i&&r[0]<a[i-1][0])))return 'Enter valid frequency/amplitude pairs within the stated range and order.';
    return '';
  }
  // Number of values that CDP's FORMAT step writes for this spectrum and FFT size.
  function countFormat(t,p,sr){
    const a=rows(t);if(a[0][0]!==0)a.unshift([0,0]);if(Math.abs(a.at(-1)[0]-sr/2)>0.000002)a.push([sr/2,0]);
    const width=sr/2/(p/2+1);let top=width/2,n=0;for(const [f] of a)if(f>=top){n++;top+=width;}return n;
  }
  function pointsProblem(p,ana=true){return p<2||p>32768||(p&(p-1))!==0?'Analysis points must be a power of two.':ana&&p>8192?'Requested analysis points are too large for .ana (maximum 8192).':'';}
  return {N,I,rows,rate,rateField,pointsField,graph,lines,field,validate,countFormat,pointsProblem};
})();

// A single selected native analysis window is decoded for plotting; the native file set is retained for ZIP.
CDP.modules.spectralTextWindows=(ctx,opts={})=>{
  const {el,surface,line}=CDP.util,t=CDP.modules.textResult(ctx,{...opts,set:true});
  let canvas,slider,caption,panel,select;
  // Draws the spectrum text as a curve.
  function paint(){if(!canvas||!t.hasData())return;const b=surface(canvas.id);if(!b)return;const {ctx:g,w,h}=b;g.clearRect(0,0,w,h);
    const r=MISC_FIELDS.rows(t.text).filter(r=>r.length===2&&r.every(Number.isFinite));if(!r.length)return;
    const xmin=Math.min(...r.map(x=>x[0])),xmax=Math.max(...r.map(x=>x[0])),ymin=Math.min(0,...r.map(x=>x[1])),ymax=Math.max(...r.map(x=>x[1]));
    g.font='11px system-ui';g.fillStyle='#b9cbca';g.fillText('Native first column',42,h-5);g.fillText(String(ymax.toPrecision(3)),2,16);g.fillText(String(ymin.toPrecision(3)),2,h-23);g.fillText(String(xmin.toPrecision(3)),42,h-23);g.fillText(String(xmax.toPrecision(3)),w-62,h-23);
    line(g,40,12,40,h-37,'#647b7b');line(g,40,h-37,w-15,h-37,'#647b7b');g.strokeStyle='#7ed6d0';g.beginPath();r.forEach(([x,y],i)=>{const a=40+(x-xmin)/(xmax-xmin||1)*(w-55),b=12+(ymax-y)/(ymax-ymin||1)*(h-49);if(i)g.lineTo(a,b);else g.moveTo(a,b);});g.stroke();
  }
  function selectWindow(){select.value=slider.value;select.dispatchEvent(new Event('change'));}
  return {mountResult(holder){t.mountResult(holder);select=document.getElementById('textFile');slider=el('input',{type:'range',min:0,max:0,value:0,step:1,'aria-label':'Analysis window',oninput:selectWindow});caption=el('span',{});canvas=el('canvas',{class:'canvas lane',id:ctx.key+'WindowPlot','aria-label':'Selected native spectrum'});canvas.style.background=MISC_PLOT;panel=el('div',{hidden:true},el('div',{class:'controls'},el('label',{},'Analysis window ',slider),caption),canvas);holder.append(panel);select.addEventListener('change',()=>{slider.value=select.value;caption.textContent=(Number(select.value)+1)+' / '+t.files().length;paint();});new ResizeObserver(paint).observe(canvas);},
    update(){t.update();if(panel)panel.hidden=!t.hasData()||!opts.modes.includes(ctx.mode);},rendered(data){if(!opts.modes.includes(ctx.mode))return;const status=t.rendered(data);slider.max=t.files().length-1;slider.value=0;slider.parentElement.hidden=t.files().length<2;caption.textContent='1 / '+t.files().length;panel.hidden=false;paint();return status;},get text(){return t.text;},files:t.files,hasData:t.hasData};
};

// Read-only input/output overlay for the standalone spectrum text transformations.
CDP.modules.spectrumPairResult=(ctx,opts)=>{
  const {el,surface,line}=CDP.util,t=CDP.modules.textResult(ctx,{name:ctx.key+'.txt'});let canvas,panel,original=[],output=[],nyq=22050;
  // Draws the original and the output spectrum together.
  function paint(){if(!canvas||!output.length)return;const b=surface(canvas.id);if(!b)return;const {ctx:g,w,h}=b,l=39,r=w-14,top=12,bot=h-28;g.clearRect(0,0,w,h);g.font='11px system-ui';g.fillStyle='#b9cbca';
    for(let i=0;i<=4;i++){const y=top+(bot-top)*i/4;line(g,l,y,r,y,'#44595a');g.fillText((1-i/4).toFixed(2),2,y+4);const x=l+(r-l)*i/4;g.fillText(Math.round(nyq*i/4)+' Hz',Math.min(r-45,x),h-5);}
    for(const [rows,color] of [[original,'#c7a77b'],[output,'#6ed3d0']]){g.strokeStyle=color;g.lineWidth=1.5;g.beginPath();rows.forEach(([f,a],i)=>{const x=l+f/nyq*(r-l),y=bot-a*(bot-top);if(i)g.lineTo(x,y);else g.moveTo(x,y);});g.stroke();}
  }
  return {mountResult(holder){t.mountResult(holder);canvas=el('canvas',{id:ctx.key+'PairPlot',class:'canvas lane','aria-label':'Frequency/amplitude input and output overlay'});canvas.style.background=MISC_PLOT;panel=el('div',{hidden:true},el('h3',{text:'Input and output spectra'}),el('p',{class:'subtle',text:'Input (ochre) · Output (teal)'}),canvas);holder.append(panel);new ResizeObserver(paint).observe(canvas);},rendered(data){const s=t.rendered(data);original=MISC_FIELDS.rows(ctx.command().tables['/data.txt']);output=MISC_FIELDS.rows(t.text).filter(r=>r.length===2&&r.every(Number.isFinite));nyq=SPECTRUM_TEXT.rate(ctx.state)/2;panel.hidden=false;paint();if(opts.clipSummary){const n=(data.stdout||'').match(/INFO: SMOOTHED DATA CLIPPED/g)?.length||0;if(n){document.getElementById('stdout').textContent=(data.stdout||'').replace(/^INFO: SMOOTHED DATA CLIPPED\s*$/gm,'').trim()+'\nINFO: SMOOTHED DATA CLIPPED ('+n+' points)';}}return s;},get text(){return t.text;},hasData:t.hasData};
};
window.SPECTRUM_GRAPH='0 0\n100 0.1\n400 1\n800 0.2\n1200 0.9\n3500 0.1\n8000 0\n22050 0\n';
// Checks the spectrum for the standalone programs.
window.SPECTRUM_STANDALONE_CHECK=(s,c)=>{
 const raw=c.module('spectrum').text(),r=MISC_FIELDS.rows(raw),nyq=SPECTRUM_TEXT.rate(s)/2;
 if(r.length<2||r.some(row=>row.length!==2||!row.every(Number.isFinite)))return 'Enter at least two frequency/amplitude pairs.';
 const bad=r.findIndex(([f,a])=>f<0||f>nyq||a<0||a>1);if(bad>=0)return 'Frequency or amplitude out of range at pair '+(bad+1)+' (frequency 0 to Nyquist, amplitude 0–1).';
 if(r.some(([f],i)=>i&&f<=r[i-1][0]))return 'Frequencies must increase strictly.';return '';
};

// Analysis file result for a page without a source sound: the download name comes from the page key, not from a source.
CDP.modules.generatedAnalysis=(ctx,opts)=>CDP.modules.analysisResult(Object.create(ctx,{source:{get:()=>ctx.source||{name:'spectrum'}}}),opts);
