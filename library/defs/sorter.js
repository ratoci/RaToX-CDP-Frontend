// SORTER · definition for cdp-lib
// CDP: sorter sorter 1-4 infile outfile esiz [-ssmooth] [-oopch] [-ppch] [-mmeta] [-f]
//      sorter sorter 5 infile outfile esiz seed [-ssmooth] [-oopch] [-ppch] [-mmeta] [-f]
// Native names, flags and engine-accepted ranges come from sorter.c (CDP8 dev/science/sorter.c), probed with cdp-wasm 0.7.0.
// Two clocks: element size (esiz) is read at source positions (the library timeline on the source clock);
// output spacing (-o opch) is read at output onsets (a second timeline owned by this module, ids prefixed 'o').
(function () {
  const {$, clamp, el, line} = CDP.util;
  const fmt = (x, places = 4) => Number(x.toFixed(places)).toString(), seconds = x => fmt(x, 5) + ' s';
  const mtoh = m => 440 * Math.pow(2, (m - 69) / 12);
  const S = () => window.SORTER_STATE || {};
  window.SORTER_SIZE = {lo: d => S().freq ? 2 / d : 0, hi: d => S().freq ? 2000 : Math.min(2000, d / 2)};
  window.SORTER_TITLE = () => S().freq ? 'Element frequency (esiz, 2 ÷ source duration–2000 Hz)' : 'Element size (esiz, 0 or 0.001 s–source ÷ 2)';
  // CDP converts Hz rows (esiz with -f) and opch rows to periods before interpolating.
  window.SORTER_DOMAIN = id => {
    if (id === 'esiz' && S().freq) return {toPeriod: v => 1 / v, fromPeriod: p => 1 / p, tolerance: v => Math.abs(v) * .001};
    if (id === 'pitch') return {toPeriod: v => 1 / mtoh(v), fromPeriod: p => 69 + 12 * Math.log2(1 / p / 440), tolerance: () => .01};
    return null;
  };

  // MODULE: Sorter element model. A JS port of the segmentation in sorter.c (CDP8, dev/science/sorter.c).
  // Input: mono Float32 samples, rate, element size (fixed seconds or breakpoint rows in seconds), mode.
  // Output: element starts/lengths in source order, sort order (modes 1–4), predicted output frames and known failures.
  function sorterModel(s,rate,opt){
   const N=s.length,TWO_THIRDS=.6666;
   // opt.size: {fixed:number}|{rows:[[t,v],...]}, already converted to seconds (period) when -f is set.
   const P=[0],Q=[0],B=131072;
   // sorter.c scans the file twice with one read buffer. The second scan seeks to the start
   // without refilling the buffer, so its first block holds the block read last by the first scan.
   const buf=new Float32Array(B);let fp=0;
   const read=()=>{const n=Math.max(0,Math.min(B,N-fp));for(let k=0;k<n;k++)buf[k]=s[fp+k];fp+=n;};
   read();
   let bp=0,ts=0;
   const adv=()=>{if(++bp>=B){read();bp=0;}};
   while(buf[bp]<=0){if(++ts>=N)return {error:'Cannot locate any (+ve) peaks in the signal.'};adv();}
   while(ts<N){
    while(buf[bp]>=0){if(++ts>=N)break;adv();}
    while(buf[bp]<0){if(++ts>=N)break;adv();}
   }
   fp=0;bp=0;let i=0;
   let thispeak=-1,thispos=0,guard=0;
   while(buf[bp]<=0){i++;adv();if(++guard>N+B)return {error:'Cannot locate any (+ve) peaks in the signal.'};}
   while(i<N){
    if(buf[bp]>=0){if(buf[bp]>thispeak){thispeak=buf[bp];thispos=i;}}
    else{
     P.push(thispeak);Q.push(thispos);
     while(buf[bp]<0){if(++i>=N)break;adv();}
     thispeak=buf[bp];thispos=i;
    }
    i++;adv();
   }
   let peakcnt=P.length-1;
   if(peakcnt>0&&thispos!==Q[peakcnt]&&thispeak>0){P.push(thispeak);Q.push(thispos);peakcnt++;}
   if(peakcnt<4)return {error:'Insufficient signal peaks found to search for loudness elements.'};
   // Element size at time t, from the table or the fixed value.
   const sizeAt=t=>{
    const r=opt.size.rows;if(!r)return opt.size.fixed;
    if(t<=r[0][0])return r[0][1];if(t>=r[r.length-1][0])return r[r.length-1][1];
    let k=1;while(r[k][0]<t)k++;const [a,va]=r[k-1],[b,vb]=r[k];return va+(t-a)/(b-a)*(vb-va);
   };
   let groupCnt;
   const grouped=!!opt.size.rows||opt.size.fixed>0;
   if(grouped){
    let lmc=1,tp=2,finished=false;
    while(tp<peakcnt){
     while(P[tp]<=P[tp-1]){if(++tp>=peakcnt){finished=true;break;}}
     if(finished)break;
     P[lmc]=P[tp-1];Q[lmc]=Q[tp-1];lmc++;
     while(P[tp]>=P[tp-1]){if(++tp>=peakcnt)break;}
    }
    if(lmc<3)return {error:'Insufficient local minima found.'};
    let size=sizeAt(0),ed=Math.round(size*rate),lo=Math.round(ed*TWO_THIRDS),hi=ed+Math.trunc(ed/2);
    groupCnt=1;let m=1,startpos=Q[0],minpos=0,minmin;
    while(m<lmc){
     minmin=2;const sampdur=Q[m]-startpos;
     if(sampdur<=lo);
     else if(sampdur<hi){if(P[m]<minmin){minmin=P[m];minpos=Q[m];}}
     else{
      if(minmin===2){minmin=P[m];minpos=Q[m];}
      P[groupCnt]=minmin;Q[groupCnt]=minpos;startpos=minpos;
      if(opt.size.rows){size=sizeAt(startpos/rate);ed=Math.round(size*rate);lo=Math.round(ed*TWO_THIRDS);hi=ed+Math.trunc(ed/2);}
      groupCnt++;
     }
     m++;
    }
   }else groupCnt=peakcnt;
   const pos=Q.slice(0,groupCnt+1),len=new Array(groupCnt).fill(NaN);
   let eof=-1;
   for(let n=1;n<groupCnt;n++){
    let trof=P[n];
    while(trof>=0){pos[n]++;if(pos[n]>=N){eof=n;break;}trof=s[pos[n]];}
    len[n-1]=pos[n]-pos[n-1];
    if(eof>=0)break;
   }
   const G=groupCnt-1;
   const out={rate,elements:G,pos:pos.slice(0,G),len:len.slice(0,G),eof,maxSort:opt.maxSort||Infinity};
   if(eof>=0&&opt.mode<=2){out.error='CDP fails on this source in modes 1–2: the last element runs to the end of the file. Use another element size, trim the end of the source, or choose modes 3–5.';out.fatal=true;return out;}
   if(eof>=0&&eof<groupCnt-1)out.error='The last '+(groupCnt-1-eof)+' elements run past the end of the file. CDP leaves their lengths undefined.';
   const lv=[];
   if(opt.mode<=2){
    for(let n=1;n<groupCnt;n++){let mx=-2;for(let k=pos[n-1];k<pos[n];k++)mx=Math.max(mx,Math.abs(s[k]));lv.push(mx);}
   }
   out.levels=lv;
   if(opt.mode===5||eof>=0&&eof<groupCnt-1){out.order=null;return out;}
   if(G>out.maxSort){out.order=null;out.unsorted=true;return out;}
   const order=out.pos.map((p,k)=>({l:out.len[k],v:lv[k],k}));
   for(let n=0;n<G-1;n++)for(let m=n+1;m<G;m++){
    const A=order[n],B=order[m];
    if(opt.mode===1?A.v>B.v:opt.mode===2?A.v<B.v:opt.mode===3?A.l<B.l:A.l>B.l){order[n]=B;order[m]=A;}
   }
   out.order=order.map(o=>o.k);
   return out;
  }
  
  
  // Type 1 numeric curves. The graph, point editor, time ruler, file exchange and interpolation
  // code are shared with Hover. Only the parameter registry, limits and process-time binding differ.

  // MODULE: Sorter output. The predicted elements, their order and the output spacing.
  CDP.modules.sorterOut = function (ctx) {
    const state = ctx.state; window.SORTER_STATE = state;
    let model = null, modelKey = '', onsets = null, out = null, outFresh = false, lastFreq = false;
    const source = () => ctx.source, srcTL = () => ctx.curves;
    // The output-spacing timeline: one lane on the output clock, drawn in its own section.
    const outDef = {timeline: {init: d => d, range: [.00001, 32767]}, curveDomain: id => SORTER_DOMAIN(id)};
    const outLanes = [{id: 'pitch', native: 'opch', flag: '-o', desc: 'Output spacing', type: 'curve', unit: 'MIDI', range: [0, 127], init: 10, view: [0, 36], colorIndex: 1}];

    // Sorter element model. Port of the segmentation in sorter.c, checked sample for sample against cdp-wasm 0.7.0 renders.
    function sizeSpec() {
      const tables = {}, arg = srcTL().argument('esiz', tables);
      const conv = v => state.freq ? 1 / v : v;
      if (arg.startsWith('/')) return {rows: tables[arg].trim().split('\n').map(r => r.split(' ').map(Number)).map(([t, v]) => [t, conv(v)])};
      return {fixed: conv(Number(arg))};
    }
    // Finds the elements again when the source or the size has changed.
    function refreshModel() {
      if (!source() || !srcTL() || ctx.fitPending()) { model = null; onsets = null; return; }
      let spec; try { spec = sizeSpec(); } catch (e) { model = {error: e.message}; onsets = null; return; }
      const mode = ctx.mode, keyNow = JSON.stringify([source().name, source().d, spec, mode <= 2 ? 1 : mode < 5 ? 3 : 5]);
      if (keyNow !== modelKey) { modelKey = keyNow; const sortable = mode < 5; model = sorterModel(source().samples, source().rate, {size: spec, mode: sortable ? mode : 5, maxSort: 8000}); }
      onsets = null;
      if (model && !model.error && model.order && state.pchMode === 0) onsets = predictOnsets(model, mode < 5 ? model.order : null);
    }
    // Output onsets of the elements for the chosen spacing.
    function predictOnsets(m, order) {
      const rate = source().rate, B = 131072;
      const seq = order ?? m.pos.map((_, k) => k);
      if (state.opchMode === 0) { let t = 0; const times = []; for (const k of seq) { times.push(t / rate); t += m.len[k]; } return {times, end: t / rate, exact: !!order}; }
      if (state.opchMode !== 1) return null;
      const tables = {}, arg = out.argument('pitch', tables);
      let stepAt;
      if (arg.startsWith('/')) {
        const rows = tables[arg].trim().split('\n').map(r => r.split(' ').map(Number)).map(([t, v]) => [t, rate / mtoh(v)]);
        stepAt = t => { if (t <= rows[0][0]) return rows[0][1]; if (t >= rows[rows.length - 1][0]) return rows[rows.length - 1][1]; let k = 1; while (rows[k][0] < t) k++; const [a, va] = rows[k - 1], [b, vb] = rows[k]; return va + (t - a) / (b - a) * (vb - va); };
      } else { const fixed = Math.round(rate / mtoh(Number(arg))); stepAt = () => fixed; }
      const maxlen = Math.max(...m.len), B2 = Math.max(B, ((maxlen + 64) >> 8) + 1 << 8);
      let obuf = 0, written = 0, end = 0, step = Math.round(stepAt(0)); const times = [];
      for (const k of seq) {
        if (obuf >= B2) { obuf -= B2; written++; }
        const start = obuf, abs = written * B2 + start; times.push(abs / rate); end = Math.max(end, abs + m.len[k]);
        if (arg.startsWith('/')) step = Math.round(stepAt((written * B + start + step) / rate));
        obuf = start + step;
      }
      return {times, end: end / rate, exact: !!order};
    }
    // Text about the element at the cursor.
    function elementReadout() {
      const o = $('locread'); o.textContent = '';
      if (!source() || !srcTL()) return;
      const t = srcTL().cursor, at = srcTL().atCursor('esiz');
      let text = (state.freq ? 'esiz ' + fmt(at, 4) + ' Hz (' + fmt(1000 / at, 3) + ' ms)' : 'esiz ' + (at === 0 ? '0 · wavesets' : fmt(at * 1000, 3) + ' ms')) + ' at ' + seconds(t);
      if (model?.pos) {
        const f = Math.round(t * source().rate); const k = model.pos.findIndex((p, i) => f >= p && f < p + model.len[i]);
        if (k >= 0) {
          text += ' · element ' + (k + 1) + ' of ' + model.elements + ' · ' + fmt(model.pos[k] / source().rate, 4) + '–' + fmt((model.pos[k] + model.len[k]) / source().rate, 4) + ' s';
          if (model.levels?.length) text += ' · peak ' + fmt(model.levels[k], 3);
          if (model.order) text += ' · output position ' + (model.order.indexOf(k) + 1);
        }
      }
      o.textContent = text;
    }
    // Text about the prediction.
    function readoutLines() {
      if (!source() || !srcTL()) return [];
      const lines = [], sz = srcTL().lane('esiz'), fixedZero = !state.freq && !(sz.curve && sz.points.length) && sz.value === 0;
      if (model && !model.error) {
        let text = 'Predicted: ' + model.elements + ' elements';
        if (onsets) text += ', output ' + seconds(onsets.end);
        else if (state.pchMode > 0) text += state.meta > 0 ? ' before meta-grouping' : '';
        lines.push(text + '.');
        if (model.unsorted) lines.push('Order not predicted above ' + model.maxSort + ' elements. CDP’s sort slows with the square of the count.');
      }
      if (model?.error && !model.fatal) lines.push('Warning: ' + model.error);
      if (fixedZero) lines.push('esiz 0 cuts single wavesets. The splice is ignored.');
      else if (state.smooth > 0 && model?.len?.length) {
        const sizes = srcTL().rows('esiz').map(n => state.freq ? 1 / n.v : n.v), mn = Math.min(...(sz.curve && sz.points.length ? sizes : [state.freq ? 1 / sz.value : sz.value]));
        const cap = Math.floor(mn * .6666 / 2 * source().rate) / source().rate * 1000;
        if (cap < state.smooth) lines.push('CDP shortens the splice to ' + fmt(cap, 3) + ' ms.');
      }
      if (state.opchMode === 1) { const o = out.lane('pitch'); if (!(o.curve && o.points.length) && o.value > 0) lines.push('opch ' + fmt(o.value, 3) + ': one onset every ' + fmt(1000 / mtoh(o.value), 3) + ' ms.'); }
      return lines;
    }
    // Switching -f converts the drawn element sizes between seconds and Hz (v → 1/v).
    function toggleFrequency() {
      const d = ctx.d;
      srcTL().mapValues('esiz', v => {
        if (state.freq) return v > 0 ? clamp(1 / v, 2 / d, 2000) : clamp(1 / Math.max(.001, Math.min(d / 2, .1)), 2 / d, 2000);
        return clamp(1 / v, .001, Math.min(2000, d / 2));
      }, state.freq ? [Math.max(2 / d, 1), Math.min(2000, Math.max(2 / d * 10, 500))] : [0, Math.min(1, d / 2)]);
      srcTL().setMeta('esiz', {title: SORTER_TITLE(), unit: state.freq ? 'Hz' : 's'});
    }

    function mount(holder) {
      $('readout').after(el('div', {class: 'subtle', id: 'sorterRead'}));
      const section = CDP.timelineSection(outDef, 'o', {title: 'Output spacing · output time', oneLane: true});
      section.id = 'outputSection';
      $('mainlanes').closest('section').after(section);
      document.querySelector('main').append(...CDP.timelineDialogs('o'));
      $('odurationLabel').firstChild.textContent = 'Curve span (s) ';
      out = CDP.curveEditor(outDef, outLanes, ctx, {
        evalLimit: v => typeof v === 'function' ? v(ctx.d, ctx.rate, 1) : v, active: () => true, title: 'SORTER',
        markChanged: () => ctx.markChanged(), update: () => ctx.update(), drawSource: () => ctx.redrawSource(), fitPending: () => false,
        laneOverlay: (c, w, h, id, lane) => {   // predicted onsets
          if (!onsets) return;
          c.save(); c.globalAlpha = .75; let drawn = 0;
          for (const t of onsets.times) { if (t > lane.duration || ++drawn > 4000) break; const x = t / lane.duration * w; line(c, x, h - 9, x, h, '#172d31', 1); }
          c.restore();
        }}, 'o');
      $('timelineSection').id = 'sourceSection';
      $('sourceSection').querySelector('.ruler').setAttribute('aria-label', 'Element size · source time ruler');
    }
    function mountSource() {
      $('sourceView').before(el('label', {html: '<input type="checkbox" id="showElements" checked> Predicted elements'}));
      $('showElements').onchange = () => ctx.redrawSource();
      $('source').setAttribute('aria-label', 'Source audio display. Click to place the element-size cursor');
    }
    function update() {
      if (state.freq !== lastFreq) { lastFreq = state.freq; if (srcTL()) { toggleFrequency(); srcTL().sync(); return; } }   // sync runs update again
      if (source() && !outFresh) { outFresh = true; out.fresh(source().d); }
      refreshModel();
      $('sorterRead').replaceChildren(...readoutLines().map(t => el('div', {text: t})));
      $('outputSection').hidden = state.opchMode !== 1;
      out.redraw();
    }
    function problem() {
      const issue = srcTL().problem(); if (issue) return issue;
      const sz = srcTL().lane('esiz'), pts = sz.curve && sz.points.length ? srcTL().rows('esiz') : [{v: sz.value}];
      if (state.freq) { if (pts.some(n => n.v < 2 / source().d)) return 'With -f, every element frequency must be at least 2 ÷ source duration (' + fmt(2 / source().d, 4) + ' Hz).'; }
      else if (pts.some(n => n.v > 0 && n.v < .001)) return 'Element size must be 0 (wavesets) or at least 0.001 s.';
      const sizeCurve = sz.curve && sz.points.length > 0;
      if (state.pchMode > 0 && !(state.freq && sizeCurve)) return 'Transposition (-p) needs -f and an element-frequency curve, for example a pitch trace of the source.';
      if (state.opchMode === 2 && !(state.freq && sizeCurve && state.pchMode > 0)) return 'Following the transposition pitch (-o 128) needs -f, an element-frequency curve and -p. Without -p this build crashes.';
      if (state.opchMode === 1) {
        const o = out.lane('pitch');
        if (!(o.curve && o.points.length) && !(o.value > 0)) return 'A fixed output-spacing pitch must be above 0. Choose Off to place elements end to end.';
        const e = out.problem(); if (e) return e;
      }
      if (state.pchMode > 0 && state.meta > 0) {
        const longest = Math.max(...pts.map(n => 1 / n.v));
        if (state.meta <= longest) return 'Meta-group size must exceed the longest element period in the frequency curve (' + fmt(longest, 5) + ' s).';
      }
      if (model?.fatal) return model.error;
      return '';
    }
    // Draws the element boundaries on the source, with the output order when there are few elements.
    function drawSource(box) {
      const show = $('showElements').checked && model?.pos && !ctx.fitPending();
      const {ctx: c, w, h} = box;
      if (show) {
        const N = source().samples.length, G = model.elements, rank = new Map((model.order || []).map((k, i) => [k, i]));
        c.save();
        if (G <= 1500) {
          for (let k = 0; k < G; k++) {
            const x = model.pos[k] / N * w, x2 = (model.pos[k] + model.len[k]) / N * w;
            if (k % 2) { c.fillStyle = 'rgba(255,220,112,.13)'; c.fillRect(x, 0, x2 - x, h); }
            line(c, x, 0, x, h, 'rgba(255,220,112,.75)', 1);
          }
          if (G <= 48 && model.order) {
            c.font = '10px ui-monospace,monospace'; c.fillStyle = '#ffdc70';
            for (let k = 0; k < G; k++) { const x = model.pos[k] / N * w; if ((model.len[k] / N * w) > 14) c.fillText(String(rank.get(k) + 1), x + 3, 11); }
          }
        } else { c.fillStyle = 'rgba(255,220,112,.18)'; c.fillRect(0, 0, w, h); }
        c.restore();
      }
      elementReadout();
    }
    function restore(p) {
      if (!out.valid(p.outputAutomation)) throw Error('Incompatible or incomplete SORTER preset.');
      outFresh = true; modelKey = '';
      out.restore(p.outputAutomation);
      lastFreq = p.parameters.freq;   // after out.restore: its update runs before the library assigns the new state
    }
    function afterRestore() { srcTL().setMeta('esiz', {title: SORTER_TITLE(), unit: state.freq ? 'Hz' : 's'}); }
    return {mount, mountSource, update, problem, drawSource, restore,
      render: () => { if (srcTL() && srcTL().lane('esiz').title !== SORTER_TITLE()) afterRestore(); },
      laneOverlay: (c, w, h, id, lane) => {   // element starts on the esiz lane
        if (id !== 'esiz' || !model?.pos || !source() || model.elements > 600) return;
        c.save(); c.globalAlpha = .6;
        for (const p of model.pos) { const x = p / source().rate / lane.duration * w; line(c, x, h - 9, x, h, '#7a5b16', 1); }
        c.restore();
      },
      argument: tables => state.opchMode === 1 ? '-o' + out.argument('pitch', tables) : state.opchMode === 2 ? '-o128' : null,
      rendered: data => { const r = CDP.util.parseWave(data.out, true), predicted = onsets && !state.pchMode ? ' · predicted ' + seconds(onsets.end) : ''; return 'Rendered · ' + seconds(r.d) + predicted + ' · ' + r.channels + ' ch · ' + r.rate + ' Hz'; },
      save: () => ({outputAutomation: out.snapshot()})};
  };
  // Presets from the single-file editor hold both timelines in automation {source, output}.
  window.SORTER_IMPORT = function (p) {
    if (!p?.automation?.source || !p.automation.output) return p;
    return {...p, automation: p.automation.source, outputAutomation: p.automation.output};
  };
})();
CDP.process({
  key: 'sorter', program: 'sorter', argv0: 'sorter', title: 'SORTER', processId: 'cdp.sorter.sorter',
  paths: {cdp: 'Time domain › EXTEND › SORTER', soundshaper: 'Soundfile › RE-ORDER › SORTER', command: 'sorter sorter'},
  manual: 'sorter', engine: ['sorter'], output: '-f', mono: true,
  intro: 'Cut the source into elements and reorder them by level, length or at random. The waveform shows the predicted cuts, numbered by output position.',
  modes: [{label: 'Crescendo · increasing level'}, {label: 'Decrescendo · decreasing level'}, {label: 'Accelerando · longest to shortest'}, {label: 'Ritardando · shortest to longest'}, {label: 'Random order'}],
  timeline: {sourceClock: true, sectionTitle: 'Element size · source time', oneLane: true},
  fitMessage: 'Choose how to transfer the element-size curve to the new source.',
  fitDesc: s => 'The element-size curve was authored for ' + Number(s.toFixed(5)) + ' s.',
  curveDomain: id => SORTER_DOMAIN(id),
  params: [
    {id: 'esiz', native: 'esiz', type: 'curve', unit: 's', label: 'Element size (esiz, 0 or 0.001 s–source ÷ 2)', range: [d => SORTER_SIZE.lo(d), d => SORTER_SIZE.hi(d)], init: d => Math.min(.1, d / 2), view: d => [0, Math.min(1, d / 2)]},
    {id: 'seed', common: 'seed', native: 'seed', type: 'integer', range: [0, 256], init: 1, modes: [5], label: 'Random seed (seed, 0–256, 0 = new order each run)'},
    {id: 'smooth', native: 'smooth', flag: '-s', type: 'number', range: [0, 50], init: 5, label: 'Element splice (-s smooth, 0–50 ms)'},
    {id: 'opchMode', type: 'choice', label: 'Output spacing (-o opch)', options: ['Off (0)', 'MIDI pitch (1–127)', 'Follow -p pitch (128)'], args: ['', '', ''], init: 0},
    {id: 'pchMode', type: 'choice', label: 'Transposition (-p pch)', options: ['Off (0)', 'MIDI pitch (1–127)', 'Most common source pitch (128)'], args: ['', '', '-p128'], init: 0},
    {id: 'pch', native: 'pch', flag: '-p', type: 'number', range: [1, 127], init: 60, activeWhen: s => s.pchMode === 1, label: 'Target pitch (-p pch, 1–127 MIDI)'},
    {id: 'meta', native: 'meta', flag: '-m', type: 'number', range: [0, d => d / 3], init: 0, activeWhen: s => s.pchMode > 0, omitWhen: s => !(s.meta > 0), label: 'Meta-group size (-m meta, 0–source ÷ 3 s, 0 = off)'},
    {id: 'freq', flag: '-f', type: 'switch', label: 'Frequency input (-f, off = esiz in s, on = esiz in Hz)'}
  ],
  modules: [{use: 'sorterOut'}],
  // sorter.c accepts its options only in the order -s -o -p -m, then -f.
  argv: ['esiz', 'seed', 'smooth', 'opchMode', '@module:sorterOut', 'pchMode', 'pch', 'meta', 'freq'],
  importPreset: p => SORTER_IMPORT(p),
  notesHTML: '<summary>Engine notes · sorter.c behaviour not in the manual</summary><ul>' +
    '<li>Cuts fall at low points in the envelope of positive peaks. Each cut is the first low point at least 1.5 × esiz after the previous one, so elements are longer than esiz.</li>' +
    '<li>Options are accepted only in the order -s, -o, -p, -m, -f. The editor writes them in that order.</li>' +
    '<li>-o 128 without -p crashes. With -p, onsets follow the -p pitch, not the source median.</li>' +
    '<li>-p and -m need -f and a time-varying esiz. -m must exceed the longest period in the esiz curve.</li>' +
    '<li>CDP converts Hz and MIDI breakpoints to periods before interpolating. The editor adds breakpoints so the result follows the drawn line.</li>' +
    '<li>Sources over 131 072 frames: the second peak scan starts with the last buffer of the first scan, so early cuts follow the end of the file. The predicted cuts include this.</li>' +
    '<li>With esiz 0, modes 1 and 2 fail if the source ends without a final negative sample. The editor blocks that case.</li>' +
    '<li>Overlapping output (-o) is normalised to a 0.95 peak.</li></ul>',
  css: '.help pre{white-space:pre-wrap;background:var(--soft);padding:6px}#sorterRead div{margin:2px 0}#locread{min-height:1.4em;margin:2px 0}#sourceSection .subtle,#outputSection .subtle{margin:2px 0 4px;font-size:12px}'
});
