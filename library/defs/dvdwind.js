// DVDWIND · definition for cdp-lib
// CDP: dvdwind dvdwind infile outfile contraction clipsize
// Both values are read at the source start of each clip (source clock). The waveform shows the clips CDP keeps.
(function () {
  const {$} = CDP.util;
  // Kept clips: replay CDP's read loop on the breakpoint tables of the current command.
  CDP.modules.keptClips = function (ctx) {
    // Value of a CDP argument over time: a fixed number or the breakpoint table the page wrote.
    function readSetting(arg, tables) {
      if (!Object.hasOwn(tables, arg)) return () => Number(arg);
      const points = tables[arg].trim().split(/\n/).map(row => row.trim().split(/\s+/).map(Number)); let i = 0;
      return t => { while (i + 1 < points.length && points[i + 1][0] <= t) i++; const [left, value] = points[i], next = points[i + 1]; return !next || t <= left ? value : value + ((t - left) / (next[0] - left)) * (next[1] - value); };
    }
    // The parts of the source that DVDWIND keeps, computed with CDP's rounding in frames.
    function keptClips() {
      const source = ctx.source, {argv, tables} = CDP.page.command(), ratio = readSetting(argv[3], tables), ms = readSetting(argv[4], tables);
      const end = Math.round(source.d * source.rate), clips = [];
      for (let start = 0; start < end;) {
        const t = start / source.rate, length = Math.round(ms(t) * .001 * source.rate), advance = Math.round(length * ratio(t));
        if (!(advance >= length && length > 0)) return [];
        clips.push([start, Math.min(end, start + length)]); start += advance;
      }
      return clips;
    }
    let cache = null, key = '';
    // Shades the kept clips on the source waveform and reports their number.
    function drawSource(box) {
      const label = $('keptInfo');
      if (!$('showKept').checked || !ctx.curves || !CDP.page || CDP.page.problem()) { label.textContent = ''; return; }
      let clips;
      try { const k = JSON.stringify(CDP.page.command()) + ctx.source.d; if (k !== key) { cache = keptClips(); key = k; } clips = cache; }
      catch (error) { label.textContent = error.message; return; }
      const {ctx: c, w, h} = box, scale = w / (ctx.source.d * ctx.source.rate);
      c.fillStyle = 'rgba(46,160,125,.27)'; for (const [a, b] of clips) c.fillRect(a * scale, 0, (b - a) * scale, h);
      c.fillStyle = '#16836b'; for (const [a, b] of clips) c.fillRect(a * scale, h - 5, (b - a) * scale, 5);
      label.textContent = clips.length + ' retained clips · green = kept · unshaded = skipped';
    }
    function mountSource(holder) {
      holder.append(CDP.util.el('div', {class: 'controls', html: '<label><input type="checkbox" id="showKept" checked> Show kept regions</label><div class="subtle" id="keptInfo"></div>'}));
      $('showKept').onchange = () => ctx.redrawSource();
    }
    return {mountSource, drawSource};
  };
})();
CDP.process({
  key: 'dvdwind', program: 'dvdwind', argv0: 'dvdwind', title: 'DVDWIND', processId: 'cdp.dvdwind.dvdwind',
  paths: {cdp: 'Time domain › EXTEND › DVDWIND', soundshaper: 'Soundfile › EXTEND/SEGMENT › DVDWIND', command: 'dvdwind dvdwind'},
  manual: 'dvdwind', engine: ['dvdwind'], output: '-f',
  intro: 'Read a clip, skip forward, then read again. Contraction sets the advance as a multiple of clip length. Each read samples both settings at its source start. At 100 ms and 3× CDP keeps 100 ms and skips 200 ms.',
  timeline: {sourceClock: true},
  params: [
    {id: 'ratio', native: 'contraction', type: 'curve', desc: 'Contraction', unit: '×', range: [1, 3600], init: 2, view: [1, 10]},
    {id: 'clip', native: 'clipsize', type: 'curve', desc: 'Clip length', unit: 'ms', range: [10, 2000], init: 100, view: [10, 500]}
  ],
  modules: [{use: 'keptClips'}],
  argv: ['ratio', 'clip']
});
