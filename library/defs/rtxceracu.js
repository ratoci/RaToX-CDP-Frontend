// RTX CERACU and RTX CERACU 2 · definitions for cdp-lib
// Not CDP processes: the page renders with its own JavaScript engine in a worker; no CDP program runs.
// Ported from the single-file RTXCeracu and RTXCeracu2 editors. The engine below is their engine code,
// unchanged; v2 (RTX Ceracu 2) adds the rate curve and onset randomisation. Presets keep the original
// format ({process, version 1, name, reference, parameters}), so presets load in both directions.
window.CDP_DEFS = window.CDP_DEFS || {};
(function () {
  const {$, el, clamp, line, surface, parseWave} = CDP.util;
  const seconds = v => Number(v.toFixed(4)) + ' s';
  const LAYOUT = ['ring', 'linear', 'random'];

  // ------------------------------------------------------------ engine (also runs in the render worker)
  // Times and lengths are integer frames throughout the schedule.
  function ceracuEngine(v2) {
    const processId = v2 ? 'rtx.ceracu2' : 'rtx.ceracu';
    function between(value, min, max, integer = false) {
      return Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
    }
    // Checks a setting before it is used, also for loaded presets.
    function validate(s) {
      if (!s || !between(s.fast, 0, 3600) || !between(s.cycles, 1, 1024, true) ||
          !between(s.channels, 1, 16, true) || !between(s.seed, 0, 4294967295, true) ||
          !['linear','ring','random'].includes(s.layout)) throw Error('Check the clock, channels, layout and seed.');
      if (v2 && (!between(s.jitter,0,1) || !between(s.rateRatio,.1,10) || !between(s.warp,.1,10)))
        throw Error('Use onset randomisation 0–1, final rate 0.1–10 and curve warp 0.1–10.');
      if (Array.isArray(s.rows) && s.rows.length < 2) throw Error('Add at least two repetition streams with different counts to render.');
      if (!Array.isArray(s.rows) || s.rows.length > 32)
        throw Error('Choose between 2 and 32 streams.');
      const counts = new Set();
      for (const r of s.rows) {
        if (!r || !between(r.count, 1, 8192, true) || counts.has(r.count))
          throw Error('Each count must be a distinct integer from 1 to 8192.');
        counts.add(r.count);
        if (!between(r.lo,-48,48) || !between(r.hi,r.lo,48)) throw Error('Order pitch bounds within ±48 semitones.');
        if (!['off','LP','HP'].includes(r.filter) || !between(r.low,1,96000) || !between(r.high,r.low,96000))
          throw Error('Order cutoff bounds between 1 and 96000 Hz.');
      }
      if (s.cycles * [...counts].reduce((a,b)=>a+b,0) > 8192) throw Error('This editor supports 8192 attacks per take.');
    }
    function gcd(a,b) { while (b) [a,b] = [b,a%b]; return a; }
    // Counter-based draws keep voices and pitch/filter streams independent.
    function draw(seed, count, index, salt) {
      let x = seed ^ Math.imul(count,0x9e3779b1) ^ Math.imul(index+1,0x85ebca77) ^ salt;
      x = Math.imul(x ^ x>>>16,0x21f0aaad);
      x = Math.imul(x ^ x>>>15,0x735a2d97);
      return ((x ^ x>>>15)>>>0) / 4294967296;
    }
    // Computes every event of the piece: the exact cycle length, the start frames, the lengths and the output
    // channels.
    function schedule(s, frames, hz) {
      validate(s);
      if (!Number.isSafeInteger(frames) || frames < 1 || !Number.isInteger(hz) || hz < 1) throw Error('Invalid source format.');
      const rows = [...s.rows].sort((a,b)=>a.count-b.count);
      let multiple = 1;
      for (const r of rows) {
        multiple = multiple/gcd(multiple,r.count)*r.count;
        if (multiple > 32000000) throw Error('These counts require too long a common cycle.');
        if (r.filter !== 'off' && r.high >= hz/2) throw Error('Active cutoffs must be below '+hz/2+' Hz for this source.');
      }
      const fastest = s.fast === 0 ? frames : Math.max(1,Math.round(s.fast*hz));
      const cycle = multiple*Math.ceil(fastest*rows.at(-1).count/multiple);
      let end, boundaries;
      // RTX Ceracu 2: integrate the local interval multiplier over the unwarped score clock.
      const total = cycle*s.cycles;
      // Frame on a clock that speeds up or slows down along the curve (RTX Ceracu 2 only).
      function clock(frame) {
        if (s.rateRatio===1) return frame;
        return frame*(1+(1/s.rateRatio-1)*(frame/total)**s.warp/(s.warp+1));
      }
      if (v2) {
        boundaries = Array.from({length:s.cycles+1},(_,i)=>Math.round(clock(i*cycle)));
        end = boundaries.at(-1);
      } else end = cycle*s.cycles;
      const events = [];
      for (const [lane,r] of rows.entries()) {
        const pos = s.channels===1 ? 0 : (s.channels===2 || s.layout==='linear' ?
          (s.channels-1)*lane/(rows.length-1) : s.channels*lane/rows.length);
        const left = Math.floor(pos), frac = pos-left, norm = Math.hypot(1-frac,frac);
        for (let i=0;i<r.count*s.cycles;i++) {
          const st = r.lo+(r.hi-r.lo)*draw(s.seed,r.count,i,0x243f6a88);
          const speed = 2**(st/12), length = Math.ceil(frames/speed);
          let start;
          if (v2) {
            const step=cycle/r.count, nominal=i*step;
            let time=clock(nominal);
            if(s.jitter && i%r.count!==0){
              const offset=(draw(s.seed,r.count,i,0x6b8b4567)-.5)*s.jitter;
              const gap=offset<0 ? time-clock(nominal-step) : clock(nominal+step)-time;
              time+=offset*gap;
            }
            start=Math.round(time);
          } else start = i*(cycle/r.count);
          const cutoff = r.filter==='off' ? null : r.low*(r.high/r.low)**draw(s.seed,r.count,i,0x13198a2e);
          const speaker = s.layout === 'random' ? Math.floor(draw(s.seed,r.count,i,0xa4093822)*s.channels) : null;
          events.push({lane,count:r.count,index:i,start,length,st,speed,cutoff,filter:r.filter,
            left:speaker ?? left,right:((speaker ?? left)+1)%s.channels,
            g1:speaker===null?(1-frac)/norm:1,g2:speaker===null?frac/norm:0});
          end = Math.max(end,start+length);
        }
      }
      if (end*s.channels > 32000000) throw Error('Take exceeds 32 million output samples. Shorten the cycle, source or channel count.');
      return v2 ? {cycle,boundaries,end,events} : {cycle,end,events};
    }
    // Blackman-windowed sinc, widened in source samples on upward transpositions.
    const radius = 16, resolution = 2048;
    let kernel = null;
    // Reads the source at a fractional position with a windowed sinc kernel.
    function interpolate(input, pos, scale) {
      const span=radius/scale, first=Math.max(0,Math.ceil(pos-span)), last=Math.min(input.length-1,Math.floor(pos+span));
      let sample=0;
      for(let k=first;k<=last;k++) sample+=input[k]*kernel[Math.min(radius*resolution,Math.round(Math.abs(pos-k)*scale*resolution))];
      return sample*scale;
    }
    // Coefficients of a second-order low-pass or high-pass filter.
    function biquad(type,cutoff,hz) {
      const angle=2*Math.PI*cutoff/hz, c=Math.cos(angle), alpha=Math.sin(angle)/Math.SQRT2;
      const b0=(type==='LP' ? 1-c : 1+c)/(2*(1+alpha));
      return [b0,(type==='LP'?2:-2)*b0,-2*c/(1+alpha),(1-alpha)/(1+alpha)];
    }
    function render(s,input,hz,progress=()=>{}) {
      kernel ||= Float64Array.from({length:radius*resolution+1},(_,i)=>{
        const x=i/resolution, a=Math.PI*x;
        return (i ? Math.sin(a)/a : 1)*(.42+.5*Math.cos(a/radius)+.08*Math.cos(2*a/radius));
      });
      const plan=schedule(s,input.length,hz), out=new Float32Array(plan.end*s.channels);
      for(const [i,e] of plan.events.entries()) {
        let z1=0,z2=0;
        const coeff=e.cutoff===null?null:biquad(e.filter,e.cutoff,hz);
        const scale=Math.min(1,1/e.speed);
        for(let j=0;j<e.length;j++) {
          let sample=e.speed===1 ? input[j] : interpolate(input,j*e.speed,scale);
          if(coeff) {
            const [b0,b1,a1,a2]=coeff, y=b0*sample+z1;
            z1=b1*sample-a1*y+z2; z2=b0*sample-a2*y; sample=y;
          }
          const p=(e.start+j)*s.channels;
          out[p+e.left]+=sample*e.g1;
          if(e.g2) out[p+e.right]+=sample*e.g2;
        }
        if(i%8===0) progress(i+1,plan.events.length);
      }
      let peak=0;
      for(const value of out) peak=Math.max(peak,Math.abs(value));
      if(!Number.isFinite(peak)) throw Error('Output exceeded floating-point range.');
      const gain=peak>.99?.99/peak:1;
      const buffer=new ArrayBuffer(44+out.byteLength), v=new DataView(buffer);
      function tag(p,name){for(let i=0;i<4;i++)v.setUint8(p+i,name.charCodeAt(i));}
      tag(0,'RIFF');v.setUint32(4,buffer.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
      v.setUint32(16,16,true);v.setUint16(20,3,true);v.setUint16(22,s.channels,true);
      v.setUint32(24,hz,true);v.setUint32(28,hz*s.channels*4,true);v.setUint16(32,s.channels*4,true);v.setUint16(34,32,true);
      tag(36,'data');v.setUint32(40,out.byteLength,true);
      for(let i=0;i<out.length;i++)v.setFloat32(44+i*4,out[i]*gain,true);
      return {buffer,gain};
    }
    return {processId, validate, schedule, render};
  }
  // The render worker receives the engine as source text.
  const workerCode = v2 => 'function (CUSTOM) { const E = (' + ceracuEngine + ')(' + v2 + ');\n' +
    'CUSTOM.rtxCeracu = data => { const {buffer, gain} = E.render(data.settings, data.input, data.hz, (done, total) => self.postMessage({progress: done, total}));\n' +
    '  return {outs: [{name: "out.wav", bytes: new Uint8Array(buffer)}], gain}; }; }';

  // ------------------------------------------------------------ MODULE: streams, attack timing, output events
  CDP.modules.ceracu = function (ctx, opts) {
    const v2 = !!opts.v2, E = ceracuEngine(v2), state = ctx.state;
    const neutral = count => ({count, lo: 0, hi: 0, filter: 'off', low: 100, high: 3000});
    let rows = [neutral(3), {...neutral(4), lo: -.3, hi: .3, filter: 'LP', low: 1200, high: 6000}, {...neutral(5), lo: -12, hi: -5, filter: 'HP', high: 900}];
    let plan = null, selected = 0;
    // The same object, in the same key order, as the original pages' settings().
    function settings() {
      const s = {rows};
      if (v2) Object.assign(s, {jitter: state.jitter, rateRatio: state.rateRatio, warp: state.warp});
      return Object.assign(s, {fast: state.fast, cycles: state.cycles, channels: state.channels, layout: LAYOUT[state.layout], seed: state.seed});
    }
    function check() {
      plan = null;
      try { const s = settings(); E.validate(s); if (ctx.source) plan = E.schedule(s, ctx.source.samples.length, ctx.source.rate); return ''; }
      catch (err) { return err.message; }
    }
    function changed() { ctx.markChanged(); ctx.update(); }
    // Builds one table row for each layer.
    function fields() {
      $('rows').replaceChildren();
      rows.forEach((r, i) => {
        const tr = $('rows').insertRow();
        tr.insertCell().textContent = String(i + 1).padStart(2, '0');
        const inputs = {};
        for (const [key, label] of Object.entries({count: 'Count', lo: 'Pitch minimum', hi: 'Pitch maximum', filter: 'Filter', low: 'Cutoff minimum', high: 'Cutoff maximum'})) {
          const input = document.createElement(key === 'filter' ? 'select' : 'input');
          if (key === 'filter') for (const [value, text] of [['off', 'Off'], ['LP', 'Low-pass'], ['HP', 'High-pass']]) input.add(new Option(text, value));
          else { input.type = 'number'; input.step = key === 'count' ? '1' : 'any'; }
          input.value = r[key]; input.setAttribute('aria-label', 'Stream ' + (i + 1) + ' ' + label);
          inputs[key] = input;
          // Stores a changed cell.
          input.oninput = () => {
            r[key] = key === 'filter' ? input.value : input.valueAsNumber;
            if (key === 'filter') inputs.low.disabled = inputs.high.disabled = r.filter === 'off';
            changed();
          };
          tr.insertCell().append(input);
        }
        inputs.low.disabled = inputs.high.disabled = r.filter === 'off';
        const remove = el('button', {text: 'Remove'});
        remove.onclick = () => { rows.splice(i, 1); fields(); changed(); }; tr.insertCell().append(remove);
      });
      $('add').disabled = rows.length >= 32; $('clearRows').disabled = !rows.length;
    }
    function mount(holder) {
      const params = holder.closest('section'), sections = [];
      // The seed button sits next to the seed field (Common settings).
      const reroll = el('button', {id: 'reroll', text: 'New seed'});
      reroll.onclick = () => { state.seed = crypto.getRandomValues(new Uint32Array(1))[0]; ctx.sync(); ctx.markChanged(); ctx.update(); };
      $('f-seed').closest('label').after(reroll);
      if (v2) {
        const timing = el('section', {class: 'section', html: '<div class="head"><h2>Attack timing</h2></div><div id="timing" class="controls timing"></div>' +
          '<div class="subtle">Final rate 2 doubles the attack rate, 0.5 halves it. Warp below 1 brings the change forward, above 1 delays it. Randomisation keeps cycle downbeats together.</div>' +
          '<svg viewBox="0 0 600 54" preserveAspectRatio="none" style="display:block;width:100%;height:54px;margin-top:6px;background:#172e31" role="img" aria-label="Relative attack spacing across the score"><path id="curvePath" fill="none" stroke="#9dcbb7" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' +
          '<div class="axis"><span>Initial spacing ×1</span><span id="finalSpacing"></span></div>'});
        for (const id of ['jitter', 'rateRatio', 'warp']) timing.querySelector('#timing').append($('f-' + id).closest('label'));
        sections.push(timing);
      }
      sections.push(el('section', {class: 'section', html: '<div class="head"><h2>Repetition streams</h2><div class="controls"><button id="clearRows">Clear all</button><button id="add">Add stream</button></div></div>' +
        '<div class="scroll"><table><thead><tr><th>Stream</th><th>Count</th><th>Pitch min (st)</th><th>Pitch max (st)</th><th>Filter</th><th>Min Hz</th><th>Max Hz</th><th></th></tr></thead><tbody id="rows"></tbody></table></div>'}));
      sections.push(el('section', {class: 'section', html: '<div class="head"><h2>Output events</h2><label><input type="checkbox" id="showLength"> Show selected duration</label><span id="summary" class="subtle"></span></div>' +
        '<div class="axis"><span>0 s</span><span id="end"></span></div><canvas id="lanes" aria-label="Repetition lanes, click an attack to inspect" tabindex="0"></canvas>' +
        '<div class="controls"><button id="prev" aria-label="Previous event">‹</button><button id="next" aria-label="Next event">›</button><output id="event"></output></div>'}));
      params.after(...sections);
      $('clearRows').onclick = () => { rows = []; selected = 0; fields(); changed(); };
      $('add').onclick = () => { let n = 1; while (rows.some(r => r.count === n)) n++; rows.push(neutral(n)); fields(); changed(); };
      $('showLength').onchange = drawLanes;
      $('prev').onclick = () => selectEvent(-1); $('next').onclick = () => selectEvent(1);
      $('lanes').onkeydown = e => { if (['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); selectEvent(e.key === 'ArrowRight' ? 1 : -1); } };
      // Click on a lane selects the nearest event.
      $('lanes').onclick = e => {
        if (!plan) return; const rect = e.target.getBoundingClientRect(), y = e.clientY - rect.top, lane = clamp(Math.floor((y - 6) / 35), 0, rows.length - 1);
        const t = (e.clientX - rect.left - 53) / (rect.width - 59) * span();
        let best = Infinity;
        plan.events.forEach((v, i) => { if (v.lane !== lane) return; const distance = Math.abs(v.start - t); if (distance <= best) { best = distance; selected = i; } });
        drawLanes();
      };
      new ResizeObserver(drawLanes).observe($('lanes').parentNode);
      fields();
    }
    const cycleSpan = () => v2 ? plan.boundaries.at(-1) : plan.cycle * state.cycles;
    const span = () => $('showLength').checked ? plan.end : cycleSpan();
    function selectEvent(delta) { if (plan) { selected = clamp(selected + delta, 0, plan.events.length - 1); drawLanes(); } }
    // Draws the spacing curve and the final spacing.
    function drawTiming() {
      const {rateRatio, warp} = state, path = $('curvePath'), label = $('finalSpacing');
      if (!(rateRatio >= .1 && rateRatio <= 10 && warp >= .1 && warp <= 10)) { path.removeAttribute('d'); label.textContent = ''; return; }
      const final = 1 / rateRatio, high = Math.max(1, final), low = Math.min(1, final);
      const coords = Array.from({length: 151}, (_, i) => {
        const x = i / 150, spacing = 1 + (final - 1) * x ** warp;
        const y = high === low ? 27 : 46 - 38 * (spacing - low) / (high - low);
        return (i ? 'L' : 'M') + (x * 600) + ' ' + y;
      });
      path.setAttribute('d', coords.join(' ')); label.textContent = 'Final spacing ×' + Number(final.toFixed(3));
    }
    // Draws the predicted events, one lane per layer.
    function drawLanes() {
      const canvas = $('lanes'), n = rows.length, source = ctx.source;
      canvas.style.height = (n * 35 + 12) + 'px';
      const box = surface('lanes'); if (!box) return;
      const {ctx: c, w, h} = box, margin = 53, width = w - margin - 6;
      $('end').textContent = plan ? seconds(plan.end / source.rate) : '';
      $('summary').textContent = plan ? plan.events.length + ' attacks · ' + (v2 ? 'clock ' + seconds(plan.boundaries.at(-1) / source.rate) : 'cycle ' + seconds(plan.cycle / source.rate)) : (source ? '' : 'Load a source to preview attacks');
      const sorted = [...rows].sort((a, b) => a.count - b.count);
      sorted.forEach((r, i) => {
        const y = 6 + i * 35; c.fillStyle = '#c1d4b5'; c.font = '12px monospace'; c.fillText('×' + (Number.isFinite(r.count) ? r.count : '?'), 6, y + 20);
        line(c, margin, y + 31, w - 6, y + 31, '#3f5555');
      });
      $('prev').disabled = !plan || selected === 0; $('next').disabled = !plan || selected === plan.events.length - 1;
      if (!plan) { $('event').textContent = ''; return; }
      const total = span();
      $('end').textContent = seconds(total / source.rate);
      const toX = t => margin + t / total * width;
      if (v2) for (const t of plan.boundaries) line(c, toX(t), 2, toX(t), h - 3, '#879d91');
      else for (let t = 0; t <= plan.cycle * state.cycles; t += plan.cycle) line(c, toX(t), 2, toX(t), h - 3, '#879d91');
      // One event bar; the active one also shows its length.
      function bar(e, active) {
        const x = toX(e.start), y = 12 + e.lane * 35;
        c.fillStyle = active ? '#ffd080' : ['#9dcbb7', '#7cbcc3', '#bdabc8'][e.lane % 3];
        c.fillRect(x, y, active ? 3 : 2, 14);
        if (active && $('showLength').checked) c.fillRect(x, y + 15, Math.max(1, toX(e.start + e.length) - x), 3);
      }
      plan.events.forEach(e => bar(e, false));
      const e = plan.events[selected]; bar(e, true);
      $('event').textContent = 'Count ' + e.count + ' · attack ' + (e.index + 1) + ' · ' + seconds(e.start / source.rate) + ' · ' + e.st.toFixed(2) + ' st · ' + (e.cutoff ? e.filter + ' ' + e.cutoff.toFixed(0) + ' Hz' : 'filter off') + ' · length ' + seconds(e.length / source.rate) + ' · speaker ' + (e.left + 1) + (e.g2 ? ' / ' + (e.right + 1) : '');
    }
    function update() {
      check(); selected = Math.min(selected, (plan?.events.length || 1) - 1);
      if (v2) drawTiming();
      drawLanes();
    }
    return {
      mount, update, earlyProblem: check, noSourceProblem: check,
      idleStatus: () => check() ? 'Check the stream and clock settings.' : ctx.source ? 'Ready to render.' : 'Load a mono WAV.',
      // What the equivalence test compares: the settings object the engine receives.
      command: () => ({argv: [E.processId, JSON.stringify(settings())], tables: {}}),
      renderJob: () => ({message: {custom: 'rtxCeracu', settings: settings(), input: ctx.source.samples, hz: ctx.source.rate},
        commandText: (v2 ? 'RTX Ceracu 2' : 'RTX Ceracu') + ' · rendered in the page, no CDP program\nsettings ' + JSON.stringify(settings(), null, 1), tables: {}}),
      rendered: data => { const r = parseWave(data.out, true); return 'Rendered · ' + seconds(r.d) + ' · ' + r.channels + ' ch · ' + r.rate + ' Hz · gain ' + (20 * Math.log10(data.gain)).toFixed(2) + ' dB'; },
      downloadBase: () => ctx.source.name.replace(/\.wave?$/i, ''),
      save: () => ({parameters: JSON.parse(JSON.stringify(settings()))}),
      restore: p => { rows = p.parameters.rows.map(r => ({...r})); fields(); },
      setRows: list => { rows = list.map(r => ({...r})); fields(); changed(); },   // test hook: settings no preset can hold (error cases)
      importPreset(p) {
        if (v2 && p?.process === 'rtx.ceracu' && p.version === 1) p = {...p, process: 'rtx.ceracu2', parameters: {...p.parameters, jitter: 0, rateRatio: 1, warp: 1}};
        if (p?.process !== E.processId || p.version !== 1 || typeof p.name !== 'string') throw Error('Choose an RTX Ceracu' + (v2 ? ' 2' : '') + ' v1 preset.');
        E.validate(p.parameters);
        // The original kept the loaded source as reference; a preset loaded before a source brings its own.
        const s = ctx.source, ref = s ? {name: s.name, rate: s.rate, seconds: s.d} : p.reference?.seconds > 0 && p.reference?.rate > 0 ? p.reference : {name: '', rate: ctx.rate, seconds: ctx.d};
        return {...p, mode: 1, reference: ref, automation: null, parameters: {...p.parameters, layout: LAYOUT.indexOf(p.parameters.layout)}};
      }
    };
  };

  // ------------------------------------------------------------ definition
  CDP_DEFS.rtxceracu = function (opts = {}) {
    const v2 = !!opts.v2, name = v2 ? 'RTX Ceracu 2' : 'RTX Ceracu';
    const notes = [
      '<p>Each count sets the number of attacks in one shared cycle. Ring and Line place streams from slowest to fastest. Random chooses a single output speaker for each attack using the seed. Repeated choices are possible. The clock rounds up to a common multiple of the counts in source frames.</p>',
      v2 ? '<p>The rate curve spans the complete sequence of cycles. Final rate is relative to the starting tempo. Warp shapes the transition in attack spacing. At randomisation 1 an interior attack can move up to halfway towards its preceding or following grid onset. Each cycle starts together. These controls affect attack times only.</p>' : '',
      '<p>Clear all empties the stream table. Add at least two streams to render. Each line shows the attacks for one count. Select an attack and enable Show selected duration to see where its voice ends.</p>',
      '<p>Each attack draws a pitch in semitones and a cutoff in octaves. Equal bounds give a fixed value. Lower pitches lengthen each voice. The 12 dB/octave Butterworth filter follows resampling and runs for the sounding length of that voice. Change the seed for a new take.</p>',
      '<p>The final voices play to their ends. WAV export retains the source sample rate and writes 32-bit float. The mix is attenuated only when the peak exceeds 0.99. Maximum take size is 8192 attacks and 32 million interleaved samples.</p>'].join('');
    let mod = null;
    return {
      key: v2 ? 'rtxceracu2' : 'rtxceracu', title: name.toUpperCase(), processId: v2 ? 'rtx.ceracu2' : 'rtx.ceracu', noCDP: true, mono: true,
      paths: {group: 'RTX Processes', cdp: 'Time domain › Cyclic repetition', commandHTML: 'Not a CDP process · rendered in the page by its own engine'},
      manualLabel: 'Process notes', manualHTML: '<h2>' + name + '</h2>' + notes, downloadSuffix: v2 ? 'rtxceracu2' : 'rtxceracu',
      logNote: 'RTX Ceracu runs no CDP program. The log shows the settings the page’s engine receives.',
      intro: name + ' is not a CDP process. Each stream repeats the whole source a set number of times (its count) in one shared cycle, with a pitch and a filter cutoff drawn for each attack from the stream’s bounds.' +
        (v2 ? ' Attack timing can speed up or slow down across the take, and interior attacks can be moved off the grid.' : ''),
      workerCode: workerCode(v2), engine: [],
      params: [
        {id: 'fast', type: 'number', desc: 'Fastest interval', unit: 's', range: [0, 3600], note: '0 = source duration', init: .6},
        {id: 'cycles', type: 'integer', desc: 'Cycles', range: [1, 1024], init: 1},
        {id: 'layout', type: 'choice', desc: 'Speakers', label: 'Speakers (ring, line or random)', options: ['Ring', 'Line', 'Random'], init: 0},
        ...(v2 ? [
          {id: 'jitter', type: 'number', desc: 'Onset randomisation', range: [0, 1], init: 0},
          {id: 'rateRatio', type: 'number', desc: 'Final rate', unit: '×', range: [.1, 10], init: 1},
          {id: 'warp', type: 'number', desc: 'Curve warp', range: [.1, 10], init: 1}] : []),
        {id: 'channels', type: 'integer', desc: 'Output channels', range: [1, 16], init: 2, common: 'channels'},
        {id: 'seed', type: 'integer', desc: 'Random seed', range: [0, 4294967295], init: 17, common: 'seed'}],
      argv: ['fast', 'cycles', 'layout', 'jitter', 'rateRatio', 'warp'],
      modules: [{use: 'ceracu', v2}],
      importPreset: (p, ctx) => (mod ||= ctx.module('ceracu')).importPreset(p),
      notesHTML: '<summary>Engine notes · the page’s own engine</summary><ul>' +
        '<li>Resampling uses a Blackman-windowed sinc of radius 16, widened on upward transpositions. A voice at 0 st copies the source samples.</li>' +
        '<li>Pitch is drawn uniformly in semitones and cutoff uniformly in octaves, from a counter-based generator keyed by seed, count and attack, so adding or removing a stream does not change the others.</li>' +
        '<li>The cycle is the fastest interval × the largest count, rounded up to a common multiple of all counts in source frames. Fastest interval 0 uses the source length.</li>' +
        '<li>Ring and Line pan each stream between two adjacent speakers at equal power. Random sends each attack to one speaker.</li>' +
        (v2 ? '<li>The rate curve changes attack times only; voices keep their pitch and length. Cycle starts are rounded to the frame and stay unrandomised.</li>' : '') +
        '<li>Output is 32-bit float at the source rate. The mix is scaled to a 0.99 peak only when it exceeds 0.99; the status line shows that gain.</li></ul>',
      css: 'table{border-collapse:collapse;width:100%}th,td{padding:4px 6px;text-align:left;border-bottom:1px solid var(--line)}th{font-size:12px}td input[type=number]{width:5.5em}.scroll{overflow:auto}' +
        '#f-seed{width:8em}#lanes{width:100%;display:block;background:#172e31;border-radius:3px;cursor:crosshair}#event{font:12px ui-monospace,monospace}#rows tr td:first-child{font-family:monospace}'
    };
  };
})();
