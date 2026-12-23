// EXTEND DOUBLETS · definition for cdp-lib
// CDP: extend doublets infile outfile segdur repets [-s]
// segdur is read on the source clock, once per new segment. With source markers the segment starts are placed on
// the waveform and segdur is written as a time/length table derived from them.
(function () {
  const {$, line} = CDP.util;
  // MODULE: Doublet markers. Marks on the waveform that define the segments, instead of a segment duration.
  CDP.modules.doubletMarkers = function (ctx) {
    let markers = [];
    const state = ctx.state, on = () => !!state.markers;
    // Unsynced CDP consumes the splice as input but omits it from its control clock.
    // Leave one frame at EOF: CDP drops the group if its final read reaches EOF.
    function markerRows() {
      const source = ctx.source, starts = [0, ...markers], rows = []; let clock = 0;
      for (let i = 0; i < starts.length; i++) {
        const gap = (starts[i + 1] ?? source.d) - starts[i];
        const length = state.sync ? gap / state.count + .005 : gap - (i === starts.length - 1 ? 1 / source.rate : 0);
        rows.push([clock, length]); clock += (length - .005) * (state.sync ? state.count : 1);
      }
      return rows;
    }
    const pointerTime = e => { const b = $('source').getBoundingClientRect(); return CDP.util.clamp((e.clientX - b.left) / b.width, 0, 1) * ctx.source.d; };
    // Click adds a marker on a sample frame; Shift-click removes the nearest one.
    function pointerDown(e) {
      const source = ctx.source;
      if (!on() || e.button !== 0 || !source || CDP.page.fitPending()) return false;
      const t = Math.round(pointerTime(e) * source.rate) / source.rate;
      if (e.shiftKey && markers.length) { const near = markers.reduce((a, b) => Math.abs(t - a) <= Math.abs(t - b) ? a : b); markers = markers.filter(v => v !== near); }
      else if (t > 0 && t < source.d && !markers.includes(t)) markers = [...markers, t].sort((a, b) => a - b);
      ctx.markChanged(); ctx.update(); ctx.redrawSource(); return true;
    }
    function drawSource(box) { if (!on()) return; const {ctx: c, w, h} = box; for (const t of markers) { const x = t / ctx.source.d * w; line(c, x, 0, x, h, '#ffdc70', 2); } }
    function problem() {
      if (!on() || !ctx.source) return '';
      return markerRows().some(([t, d]) => d < .01 || d > Math.min(ctx.source.d, 10)) ? 'Adjust marker spacing: each derived segment must be 10 ms to min(source length, 10 s), including the 5 ms splice.' : '';
    }
    function argument(tables) {
      if (!on()) return ctx.curves.argument('segment', tables);
      tables['/segment.txt'] = markerRows().map(x => x.join(' ')).join('\n') + '\n'; return '/segment.txt';
    }
    function update() { $('dur').closest('section').hidden = on(); }
    function bindSource(fit, ratio, d) { markers = markers.map(t => fit ? t * ratio : t).filter(t => t < d); }
    function save() { return {markers: [...markers]}; }
    function restore(p) {
      if (p.markers !== undefined && !(Array.isArray(p.markers) && p.markers.every((t, i) => Number.isFinite(t) && t > 0 && t < p.reference?.seconds && (!i || t > p.markers[i - 1])))) throw Error('Invalid source markers.');
      markers = (p.markers || []).slice();
    }
    return {pointerDown, drawSource, problem, replacesCurves: on, argument, update, bindSource, save, restore};
  };
})();
CDP.process({
  key: 'doublets', program: 'extend', argv0: 'doublets', title: 'DOUBLETS', processId: 'cdp.extend.doublets',
  paths: {cdp: 'Time domain › EXTEND › DOUBLETS', soundshaper: 'Soundfile › EXTEND/SEGMENT › REPEAT', command: 'extend doublets'},
  manual: 'doublets', engine: ['extend'], output: '-f',
  intro: 'Set the length of each source segment and the number of times it plays. CDP reads length once per new segment. Enable source markers to place the next segment starts on the waveform. In sync mode these mark the starts of repeat groups.',
  timeline: {sourceClock: true},
  params: [
    {id: 'markers', type: 'switch', desc: 'Use source markers', label: 'Use source markers (click waveform to add, Shift-click nearest to remove)'},
    {id: 'count', native: 'repets', type: 'integer', desc: 'Plays per segment', range: [2, 32], init: 2},
    {id: 'sync', flag: '-s', type: 'switch', desc: 'Keep pace with the source (skip ahead)'},
    {id: 'segment', native: 'segdur', type: 'curve', desc: 'Segment length', unit: 's', range: [.01, d => Math.max(.01, Math.min(d, 10))], rangeText: '0.01 s to the lesser of 10 s or the source', init: d => Math.min(.1, Math.max(.01, d)), view: d => d > .01 ? [.01, Math.min(d, 1)] : null}
  ],
  modules: [{use: 'doubletMarkers'}],
  argv: ['@module:doubletMarkers', 'count', 'sync']
});
