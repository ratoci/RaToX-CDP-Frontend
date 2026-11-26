const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const pages=process.argv.slice(2);
 const b=await chromium.launch();const out={};
 for(const p of pages){
  const ctx=await b.newContext();const pg=await ctx.newPage();
  const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await pg.route('http://cdp.local/**',r=>r.fulfill({body:fs.readFileSync('/mnt/project-files/'+p+'.html'),contentType:'text/html'}));
  await pg.goto('http://cdp.local/'+p+'.html');await pg.waitForTimeout(600);const fi=await pg.$('input[type=file]#file')||await pg.$('input[type=file][accept*=wav],input[type=file][accept*=audio]');if(fi){try{await fi.setInputFiles(['test.wav']);}catch(e){await fi.setInputFiles('test.wav').catch(()=>{});}await pg.waitForTimeout(1500);}
  const snap=async()=>pg.evaluate(()=>{
    const vis=e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length);
    const labelOf=e=>{const l=e.closest('label');if(l)return l.textContent.trim().replace(/\s+/g,' ');if(e.id){const q=document.querySelector(`label[for="${e.id}"]`);if(q)return q.textContent.trim().replace(/\s+/g,' ')}return e.getAttribute('aria-label')||e.title||e.id||''};
    const ctrls=[...document.querySelectorAll('input,select,textarea,button')].filter(vis).map(e=>({t:e.tagName.toLowerCase()+(e.type&&e.tagName!=='SELECT'?':'+e.type:''),id:e.id,l:labelOf(e).slice(0,140)}));
    const heads=[...document.querySelectorAll('h1,h2,h3,legend,summary')].filter(vis).map(e=>e.textContent.trim().replace(/\s+/g,' ').slice(0,80));
    const canv=[...document.querySelectorAll('canvas')].filter(vis).map(c=>c.id||c.className||'canvas');
    const mode=document.getElementById('mode');
    return {title:document.title,heads,ctrls,canv,modes:mode&&mode.options?[...mode.options].map(o=>o.textContent.trim()):(mode?[...mode.querySelectorAll('input,button')].map(o=>o.value||o.textContent):null)};
  });
  const s=await snap();out[p]={errs,base:s,modes:{}};
  const m=await pg.$('#mode');
  if(m && s.modes && await m.evaluate(e=>e.tagName==='SELECT')){
    const vals=await m.evaluate(e=>[...e.options].map(o=>o.value));
    for(const v of vals){await pg.selectOption('#mode',v);await pg.waitForTimeout(150);const q=await snap();out[p].modes[v]=q.ctrls.map(c=>c.l||c.id);}
  }
  await ctx.close();
 }
 fs.writeFileSync(process.env.OUT||'probe.json',JSON.stringify(out,null,1));await b.close();
})();
