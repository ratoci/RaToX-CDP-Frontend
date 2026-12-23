(() => {
  const {number,integer,curve,toggle,modes,define,sourceSlots,checkMono}=MCHAN_OWN;
  const {el,download,zipFiles,fmt}=CDP.util;
  // Worker job: tangent writes the mixfile (CDP's own file, kept unchanged), newmix multichan plays it.
  window.TANGENT_JOB = function (CUSTOM) {
    // Worker: TANGENT writes a mixfile and NEWMIX MULTICHAN renders it, so the page returns sound.
    CUSTOM.tangent = async (data, run, stdout) => {
      const step = (prog, argv, inputs, tables, out) => cdpRun({...data, side: {[prog + '.wasm']: data.side[prog + '.wasm']}}, argv, inputs, tables, stdout, stdout, out);
      const [mix] = await step('tangent', data.argv, data.inputs, data.tables, /^out\.mmx$/);
      const outs = await step('newmix', ['multichan', '/out.mmx', '/out.wav'], {...data.inputs, '/out.mmx': mix.bytes}, {}, /^out\.wav$/);
      return {outs, mmx: new TextDecoder().decode(mix.bytes)};
    };
  };
  // A file name CDP reads as one mixfile word: no spaces or path, ends in .wav, unique in the set.
  const safeName = (name, used) => {
    let stem = name.replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^[^A-Za-z]+/, '') || 'sound';
    let out = stem + '.wav';
    for (let n = 2; used.has(out.toLowerCase()); n++) out = stem + '-' + n + '.wav';
    used.add(out.toLowerCase()); return out;
  };
  // MODULE (process-specific): TANGENT mixfile result. opts: {process, staged(ctx)}. Shows CDP's mixfile after a render,
  // saves it unchanged, or as a ZIP whose sounds carry the loaded files' names (the same names written into the mixfile).
  CDP.modules.tangentMix = (ctx, opts) => {
    let mmx = null, snapshot = null, pending = null, pre, save, zip, msg;
    const key = 'tangent-' + opts.process;
    // The input sounds with safe, unique names.
    function sounds() {
      const files = ctx.module('labelledSources')?.list() || [ctx.source];
      const used = new Set(), out = [];
      opts.staged(ctx).forEach((path, i) => { const f = files[i]; if (f) out.push({path, bytes: f.bytes, name: safeName(f.name, used)}); });
      return out;
    }
    // A ZIP with the mixfile and its sounds. Real file names replace the names used in the engine.
    function zipped() {
      const {files, list} = snapshot, map = new Map(files.map(f => [f.path, f.name]));
      const rename = text => text.split('\n').map(line => { const m = line.match(/^(\S+)(.*)$/); return m && map.has(m[1]) ? map.get(m[1]) + m[2] : line; }).join('\n');
      const stem = files[0]?.name.replace(/\.wav$/, '') || 'cdp', mixName = stem + '-' + key + '.mmx', enc = s => new TextEncoder().encode(s);
      const out = {[mixName]: enc(rename(mmx))};
      for (const f of files) out[f.name] = f.bytes;
      if (list != null) out[stem + '-' + key + '-sounds.txt'] = enc(rename(list));
      out['README.txt'] = enc('Made by the TANGENT ' + opts.process.toUpperCase() + ' page (CDP Toolbox).\n\n' +
        mixName + ' is the multichannel mixfile CDP wrote, with the page\u2019s staged names replaced by the sound files in this folder:\n' +
        files.map(f => '  ' + f.path.slice(1) + ' -> ' + f.name).join('\n') + '\n\nTo mix it, run in this folder:\n  newmix multichan ' + mixName + ' ' + stem + '-' + key + '.wav\n');
      return {name: stem + '-' + key + '.zip', blob: zipFiles(out)};
    }
    return {
      mountResult(holder) {
        pre = el('pre', {id: 'textOut', class: 'textresult', text: 'Render to see the mixfile CDP writes.'});
        save = el('button', {id: 'textSave', text: 'Save CDP mixfile', disabled: true, title: 'CDP\u2019s file unchanged: it names the page\u2019s staged sounds (/in.wav \u2026)',
          onclick: () => download((ctx.source?.name.replace(/\.wav$/i, '') || 'cdp') + '-' + key + '.mmx', mmx, 'text/plain')});
        zip = el('button', {id: 'mixZip', text: 'Download mixfile + sounds (ZIP)', disabled: true,
          onclick: () => { const z = zipped(); download(z.name, z.blob, 'application/zip'); }});
        msg = el('p', {class: 'subtle', id: 'mixNames'});
        holder.append(el('div', {}, el('h3', {text: 'CDP mixfile (played with newmix multichan)'}), pre, el('div', {class: 'controls'}, save, zip), msg));
      },
      // Shows the mixfile and enables the downloads.
      rendered(data) {
        if (typeof data.mmx !== 'string') return;
        mmx = data.mmx; snapshot = pending;
        pre.textContent = mmx; save.disabled = zip.disabled = false;
        msg.textContent = 'Names in the ZIP: ' + snapshot.files.map(f => f.path + ' \u2192 ' + f.name).join(' \u00b7 ');
      },
      // The render job; the shown command text has both steps.
      renderJob() {
        const {argv, tables} = ctx.command();
        pending = {files: sounds(), list: opts.process === 'list' ? tables['/sources.txt'] ?? null : null};
        return {message: {custom: 'tangent', argv, tables, inputs: ctx.inputFiles()}, tables,
          commandText: 'tangent ' + argv.join(' ') + '\nnewmix multichan /out.mmx /out.wav'};
      },
      zip: () => zipped(), get text() { return mmx; }, hasData: () => mmx !== null
    };
  };
  // plus (Tangent+): same processId and controls as the plain page, plus the Fly-by view (defs/tangent-flyby.js).
  window.TANGENT_PAGE = (process, plus) => {
    const one=process==='onefile', two=process==='twofiles', list=process==='list', multi=!one&&!two;
    const file='/sources.txt';
    const staged=ctx=>ctx.module('labelledSources')?.list().filter(Boolean).map((_,i)=>'/in'+(i?i+1:'')+'.wav')||['/in.wav'];
    if (list) CDP.modules.tangentListFile = ctx => ({argument(tables) { tables[file] = staged(ctx).join('\n')+'\n'; return file; }});
    // The order of the sounds in the mixfile: the soundfile list (LIST) or the staged inputs.
    const order=ctx=>list?(ctx.command().tables[file]||'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith(';')):staged(ctx);
    const tangent004=(s,ctx)=>{const n=process==='list'||process==='sequence'?order(ctx).length:Math.round(s.steps);
      return ctx.mode===2&&Math.floor(n*(1-s.skew))<1?'With skew '+s.skew+' no step lies between the first two speakers (steps × (1 − skew) < 1). CDP would write “-nan” levels, which newmix multichan refuses.':'';};
    define((plus?'tangentplus-':'tangent')+process,'tangent',process,(plus?'TANGENT+ ':'TANGENT ')+process.toUpperCase(),{
      ...(plus?{processId:'cdp.tangent.tangent'+process,manual:'tangent'+process,
        paths:{cdp:'Time domain › MULTICHANNEL › TANGENT '+process.toUpperCase(),commandHTML:'<code>tangent</code> <select id="tanProgram" aria-label="TANGENT program">'+
          ['onefile','twofiles','list','sequence'].map(p=>'<option value="'+p+'"'+(p===process?' selected':'')+'>'+p+'</option>').join('')+'</select>'},introSuffix:' Tangent+ page: the same command and render as the plain TANGENT '+process.toUpperCase()+' page, with the fly-by view.'}:{}),
      intro:'Generate a CDP multichannel mixfile for motion tangential to an eight-channel array. The page plays the mixfile with CDP’s newmix multichan (8-channel WAV). The mixfile can be saved as CDP writes it, or as a ZIP with the sounds it names.',
      engine:['tangent','newmix'],downloadSuffix:'tangent-'+process,
      modes:modes('Angular path','Skewed path'),timeline:{init:d=>Math.max(8,2*d),sectionTitle:'Output automation timeline'},
      outputPath:()=>'/out.mmx',
      params:[number('dur','Output duration',[d=>2*d,32767],d=>Math.max(8,2*d),{unit:'s',rangeText:'twice source duration to 32767 s',common:'duration'}),
        ...(!multi?[integer('steps','Events in path',[2,32767],24)]:[]),number('maxangle','Maximum angle',[90,135],130,{unit:'degrees',modes:[1]}),
        number('skew','Skew',[0,1],multi?.5:.75,{modes:[2]}),number('dec','Event level decay',[0,1],.9),...(two?[number('bal','Second source contribution',[0,1],.9)]:[]),
        integer('foc','Focus channel',[1,8],1,{flag:'-f'}),curve('jitter','Onset scatter',[0,1],0,{flag:'-j'}),number('slow','Acceleration shape',[0,1],.5,{flag:'-s',modes:[1]}),
        toggle('recede','-r','Direction',{states:['approach','recede']}),toggle('left','-l','Side',{states:['right','left']})],
      argv:[...(list?['@module:tangentListFile']:[]),'dur','steps','maxangle','skew','dec','bal','foc','jitter','slow','recede','left'].filter(id=>id!=='steps'||!multi).filter(id=>id!=='bal'||two),
      modules:[...(list?[{use:'tangentListFile'}]:[]),...(two?[sourceSlots(2,1)]:multi?[{...sourceSlots(2,1),more:n=>'Sound '+n+' (infile'+n+', mono)',min:2}]:[]),{use:'tangentMix',process,staged},...(plus?[{use:'tangentFlyby',process,staged:order}]:[]),{use:'multichannelMonitor'}],
      workerCode:TANGENT_JOB,
      sourceCheck:checkMono,
      ...(list?{transformCommand:(cmd,ctx)=>{const index=cmd.argv.indexOf('/out.mmx');if(index<0)return cmd;return {...cmd,argv:[...cmd.argv.slice(0,2),file,...cmd.argv.slice(index).filter(arg=>arg!==file)]};},
        check:(s,ctx)=>{const paths=ctx.command().tables[file]?.trim().split(/\r?\n/).filter(s=>!s.trim().startsWith(';'))||[];return paths.length<2||paths.some(p=>!staged(ctx).includes(p))?'The soundfile list must contain at least two staged mono WAV paths.':tangent004(s,ctx);}}:{check:tangent004}),
      readout:(_s,ctx)=>'Mixfile aliases: '+(ctx.module('labelledSources')?.list().filter(Boolean)||[ctx.source]).filter(Boolean).map((f,i)=>staged(ctx)[i]+' = '+f.name).join(' · '),
      notes:[{id:'TANGENT-001',text:'new/tangent.c writes a mixfile, as stated in the manual. The usage’s output-file argument refers to that text result. The staged names in the mixfile identify the loaded sounds.'},
        {id:'TANGENT-002',text:'Behaviour. TANGENT writes a multichannel mixfile (first line 8, then “name time 1 1:speaker level 1:speaker level”). CDP plays it with newmix multichan, which the page runs after tangent; the 8-channel WAV is the Result. SUBMIX processes read only standard (stereo) mixfiles and refuse it (CDP: “Unknown filetype”). “Save CDP mixfile” keeps CDP’s file unchanged (names /in.wav …, the page’s staged names). “Download mixfile + sounds (ZIP)” renames each staged sound after the loaded file and writes the same names into the mixfile, so that newmix multichan can run on it in the unzipped folder.'},
        {id:'TANGENT-003',text:'new/tangent.c, TWOFILES approaching (no -r): the first sound’s level is gain alone; bal is applied only to the second sound (1 − bal share). Receding (-r), the first sound is gain × bal share. So bal lowers sound 1 only when receding. Verified: the Tangent+ model of tangent.c matches the engine’s mixfile line for line in 400 random cases.'},
        {id:'TANGENT-005',text:'Behaviour (new/tangent.c). Mode 1 uses maxangle − 45, clamped to 46–89: the usable range is 91–134 degrees; 90 and 135 give the same path as 91 and 134.'},
        {id:'TANGENT-004',text:'Mode 2: when steps × (1 − skew) < 1 (for example 2 steps with skew 0.92), no step lies between the first two speakers; tangent divides by zero and writes “-nan” levels, and newmix multichan refuses the mixfile (“not of correct type”). The page refuses this combination before the render.'}]
    });
  };
})();
