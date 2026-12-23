// PHASOR · definition for cdp-lib
// CDP: phasor phasor infile outfile streams phasfrq shift ochans [-ooffset] [-s] [-e]
// Model of one packet: calculate_phase_shifts() and calculate_streams() in dev/standnew/phasor.c (CDP8),
// ported in PHASOR_PACKET below. Ranges from the same file and checked with cdp-wasm 0.7.0.
(function () {
  // One packet as CDP computes it: length in samples (floor(rate ÷ phasfrq), raised to a multiple of 4) and,
  // for each stream after the first, the read increment per sample (a frequency ratio) and the lead over
  // stream 0 in samples. Stream k reaches at most shift × k ÷ (streams − 1) semitones: up over the first
  // quarter, back to 0 at the middle, down to the same amount below, back to 0 at the end, so it resyncs.
  // The lead is kept at most every `step` samples (about 4000 points), so a 100 s packet needs no large arrays.
  window.PHASOR_PACKET = function (streams, frq, shift, rate, points = 4000) {
    let cnt = Math.floor(rate / frq); while (cnt % 4) cnt++;
    const midway = cnt / 2, quartway = Math.floor(midway / 2), minshift = shift / (streams - 1), step = Math.max(1, Math.ceil(cnt / points)), out = [];
    for (let n = 0; n < streams - 1; n++) {
      const thismax = Math.min(shift, (n + 1) * minshift) / 12, pos = thismax / quartway;
      // frequency ratio at sample k: rising A (0..quartway−1), mirrored B (quartway..midway−2), 1 at midway−1,
      // and in the second half the inverse (negated octaves). R holds A once, so long packets stay cheap.
      const R = new Float64Array(quartway); for (let k = 0; k < quartway; k++) R[k] = 2 ** Math.min((k + 1) * pos, thismax);
      const half = k => k < quartway ? R[k] : k < midway - 1 ? R[midway - 2 - k] : 1;
      let sum = 0; for (let k = 0; k < midway; k++) { const r = half(k); sum += r + 1 / r; }
      const error = (sum - cnt) / cnt, lead = new Float32Array(Math.ceil(cnt / step)); let at = 0;
      for (let k = 0; k < cnt; k++) { const r = k < midway ? half(k) : 1 / half(k - midway); at += r - error; if (k % step === 0) lead[k / step] = at - k; }   // stream 0 reads sample k; stream n+1 reads at
      out.push({semitones: thismax * 12, lead});
    }
    return {cnt, step, streams: out};
  };
  // PHASOR-006 model: the packet sequence and CDP's input-buffer refills (dev/standnew/phasor.c). The input buffer
  // holds the longest packet (ceil(rate ÷ phasfrq), to a multiple of 4, + 16, to a multiple of 256). Before each
  // packet CDP refills it only when the packet would not fit after the current read position. In calculate_streams
  // every stream after the first clamps its read position at the packet length, measured from the start of the
  // buffer, not from the packet start, and then interpolates with the unclamped fraction. When a packet starts
  // later in the buffer (no refill), nearly every sample of those streams is extrapolated far outside the signal;
  // the normalising pass then scales the whole output down to almost nothing. With a fixed phasfrq every packet
  // refills, so this never shows. Returns the start times of the packets that start without a refill.
  window.PHASOR_STALE = function (frqAt, dur, rate) {
    let maxlen = 0;
    for (let t = 0; t < dur; ) { const f = frqAt(t); maxlen = Math.max(maxlen, Math.ceil(rate / f)); t += 1 / f; }
    while (maxlen % 4) maxlen++; maxlen += 16;
    const ibuflen = Math.ceil(maxlen / 256) * 256, stale = [];
    let pos = 0, t = 0;
    while (t < dur) {
      const f = frqAt(t); let cnt = Math.floor(rate / f); while (cnt % 4) cnt++;
      if (pos + cnt + 1 >= ibuflen) pos = 0; else if (pos > 0) stale.push(t);
      pos += cnt; t += 1 / f;
    }
    return stale;
  };
  // Time offset of each stream in samples (-o): round(k ÷ (streams − 1) × offset).
  window.PHASOR_OFFSETS = (streams, ms, rate) => Array.from({length: streams}, (_, k) => Math.round(k / (streams - 1) * Math.round(ms / 1000 * rate)));

  // Page module: one packet at the timeline cursor, the lead of each stream over stream 0 in ms.
  CDP.modules.phasorPacket = function (ctx) {
    const {$, surface, line, fmt, seconds, el} = CDP.util;
    const INK = ['#d8ffff', '#f0a050', '#9cc5d6', '#c4e08a', '#e08ac4', '#e0d68a', '#8ae0c4', '#b0a0ff'];
    let cacheKey = '', cache = null;
    // The predicted packet at the cursor. Computed again only when a value has changed.
    function packet() {
      if (!ctx.curves) return null;
      const s = ctx.state, frq = ctx.curves.atCursor('phasfrq'), shift = ctx.curves.atCursor('shift');
      const k = [s.streams, frq, shift, ctx.rate].join();
      if (k !== cacheKey) { cacheKey = k; cache = {frq, shift, ...window.PHASOR_PACKET(s.streams, frq, shift, ctx.rate)}; }
      return cache;
    }
    function draw() {
      const box = surface('phasorPlot'), p = packet(); if (!box || !p) return;
      const {ctx: g, w, h} = box, s = ctx.state, rate = ctx.rate, offs = window.PHASOR_OFFSETS(s.streams, s.offset, rate);
      // lead of stream k in ms over the packet: pitch lead minus its fixed offset (an offset stream plays later)
      const leadMs = (k, i) => ((k ? 1 + p.streams[k - 1].lead[i] : 0) - offs[k]) / rate * 1000, n = Math.ceil(p.cnt / p.step);
      let lo = 0, hi = 0; for (let k = 0; k < s.streams; k++) for (let i = 0; i < n; i++) { const v = leadMs(k, i); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const pad = Math.max(.05, (hi - lo) * .1); lo -= pad; hi += pad;
      const X = i => i * p.step / p.cnt * w, Y = v => h - 14 - (v - lo) / (hi - lo) * (h - 24);
      g.fillStyle = '#172e31'; g.fillRect(0, 0, w, h); g.font = '11px ui-monospace, monospace';
      const step = 10 ** Math.floor(Math.log10((hi - lo) / 2)), first = Math.ceil(lo / step) * step;
      for (let v = first; v <= hi; v += step) { line(g, 0, Y(v), w, Y(v), Math.abs(v) < 1e-9 ? '#4f7a7e' : '#2b4a4e', 1); g.fillStyle = '#7fa5a8'; g.fillText(fmt(v, 4) + ' ms', 4, Y(v) - 2); }
      for (const q of [.25, .5, .75]) line(g, q * w, 0, q * w, h, '#2b4a4e', 1);
      g.fillStyle = '#7fa5a8'; g.fillText('0', 2, h - 2); g.fillText(seconds(p.cnt / rate), w - 60, h - 2);
      for (let k = s.streams - 1; k >= 0; k--) {
        g.beginPath();
        for (let i = 0; i < n; i++) { const x = X(i), y = Y(leadMs(k, i)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.strokeStyle = INK[k]; g.lineWidth = k ? 1.6 : 1; g.stroke();
      }
      const maxLead = p.streams.length ? p.streams[p.streams.length - 1].lead.reduce((m, v) => Math.max(m, v), 0) : 0;
      $('phasorInfo').textContent = 'One packet at the cursor (' + seconds(ctx.curves.cursor) + '): ' + p.cnt + ' samples (' + seconds(p.cnt / rate) + ', phasfrq ' + fmt(p.frq, 4) + ' Hz). Each line is one stream: how far ahead of the source it plays, in ms (white: stream 1, the source unchanged). The last stream is transposed by up to ' + fmt(p.shift, 4) + ' semitones, the others by equal steps less: up in the first quarter, down in the third, so each drifts ahead and is back in step at the end of the packet. The last stream leads by at most ' + fmt(maxLead / rate * 1000, 4) + ' ms' + (s.offset > 0 ? '; -o shifts the streams later by 0 to ' + fmt(s.offset, 4) + ' ms' : '') + '. Mixed together, the changing time differences give the phasing.';
    }
    function mount(holder) {
      holder.append(el('div', {class: 'filterbank', html: '<h3>Packet at the timeline cursor</h3><canvas id="phasorPlot" class="canvas bankplot" aria-label="Lead of each stream over one packet"></canvas><div class="subtle" id="phasorInfo"></div>'}));
      new ResizeObserver(draw).observe($('phasorPlot'));
    }
    return {mount, render: draw, update: draw, laneOverlay: draw, sourceLoaded: draw};
  };
})();
// PHASOR-006 guard: a time-varying phasfrq that leaves packets starting inside the input buffer (see PHASOR_STALE).
function phasorStale(c) {
  const d = c.source?.d, lane = c.curves?.lane('phasfrq');
  if (!d || !lane?.curve || !lane.points?.length) return '';
  const stale = window.PHASOR_STALE(t => c.curves.valueAt('phasfrq', t), d, c.rate);
  if (!stale.length) return '';
  const rows = c.curves.rows('phasfrq'), lo = Math.min(...rows.map(r => r.v)), hi = Math.max(...rows.map(r => r.v)), U = CDP.util;
  return 'CDP fault: with this phasfrq curve ' + stale.length + ' packet' + (stale.length === 1 ? '' : 's') + ' (first at ' + U.seconds(stale[0]) + ') would start without CDP refilling its input buffer. CDP then reads the transposed streams from the wrong place and extrapolates far outside the signal: the result is loud clicks and noise, and the normalising pass turns the rest of the output almost silent. The rule is a ratio, not absolute limits: CDP’s input buffer is as long as the longest packet (rounded up to 256 samples), and it is refilled only when the next packet does not fit after the previous one, so any two packets in a row must together be at least that long. In practice the highest phasfrq must stay below about twice the lowest (now ' + U.fmt(lo, 4) + ' to ' + U.fmt(hi, 4) + ' Hz, ratio ' + U.fmt(hi / lo, 3) + '); at high rates slightly less, because the 256-sample rounding is then a larger share of a packet.';
}
CDP.process({
  key: 'phasor', program: 'phasor', argv0: 'phasor', title: 'PHASOR', processId: 'cdp.phasor.phasor',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › PHASOR', command: 'phasor phasor'},
  manual: 'phasor', engine: ['phasor'], output: '-f', mono: true,
  intro: 'Splits a mono source into 2 to 8 streams and plays them together. Every stream after the first is transposed slightly up and then down within each packet, so it drifts ahead of the source and comes back; the changing time differences between the streams give phasing. The streams can be spread over 1 to 8 output channels and offset in time.',
  timeline: {sourceClock: true},
  params: [
    {id: 'streams', native: 'streams', type: 'integer', desc: 'Number of streams', range: [2, 8], init: 2},
    {id: 'phasfrq', native: 'phasfrq', type: 'curve', desc: 'Packets per second', unit: 'Hz', range: [.01, 100], rangeText: '0.01–100 Hz', note: 'read once per packet; keep its range within about 2×', init: 1, view: [0, 10]},
    {id: 'shift', native: 'shift', type: 'curve', desc: 'Largest transposition in a packet', unit: 'semitones', range: [0, 12], rangeText: '0–12 semitones', note: '0 = no phasing', init: .5, view: [0, 4]},
    {id: 'ochans', common: 'channels', native: 'ochans', type: 'integer', desc: 'Output channels', range: [1, 8], rangeText: '1–8, not more than streams', init: 1},
    {id: 'offset', native: 'offset', flag: '-o', type: 'number', desc: 'Time offset of the most offset stream', unit: 'ms', range: [0, 500], rangeText: '0–500 ms', note: 'fixed value only', init: 0, omitWhen: s => s.offset === 0},
    {id: 'surround', flag: '-s', type: 'switch', desc: 'Output channels surround the audience (more than 2 channels)'},
    {id: 'warn', flag: '-e', type: 'switch', desc: 'Print rounding-error warnings in the render log'}
  ],
  modules: [{use: 'phasorPacket'}],
  argv: ['streams', 'phasfrq', 'shift', 'ochans', 'offset', 'surround', 'warn'],
  check: (s, c) => s.ochans > s.streams ? 'Output channels (' + s.ochans + ') must not exceed the number of streams (' + s.streams + '): CDP stops with “Number of output channels exceeds number of streams”.'
    : s.surround && s.ochans <= 2 ? 'Surround (-s) needs more than 2 output channels: CDP stops with “No sound-surround possible with ' + s.ochans + ' output channels”.'
    : phasorStale(c),
  notes: [
    {id: 'PHASOR-001', text: 'Output length. CDP works a whole packet at a time and writes every packet to its end, so the output is padded with silence up to the end of the last packet (and lengthened by the -o offset). With a slow phasfrq this is long: a 1 s source gives 2 s at 0.5 Hz and 100 s at 0.01 Hz, all silent after the first second.'},
    {id: 'PHASOR-002', text: 'Time-varying values. phasfrq and shift may be breakpoint curves, but CDP reads them once per packet, at its start: a change within a packet takes effect at the next packet. The manual warns that extreme phasfrq changes or reversals give anomalous output. -o takes a fixed value only (“brkpnt_files not permitted”).'},
    {id: 'PHASOR-003', text: 'Stream layout. Stream 1 is the source unchanged. Stream k is transposed up to shift × (k − 1) ÷ (streams − 1) semitones, so only the last stream reaches the full shift. With as many output channels as streams each stream has its own channel; with fewer, the streams are panned along a line of channels, or round a circle with -s. With -o, stream k is delayed by (k − 1) ÷ (streams − 1) × offset.'},
    {id: 'PHASOR-004', text: 'Level. CDP makes two passes: if the mixed streams peak above 0.95, the whole output is scaled so the peak is 0.95. There is no gain parameter.'},
    {id: 'PHASOR-005', text: 'Input. The source must be mono (“must be mono”). -e prints a warning for each packet where a stream’s read position was clamped; the count appears in the render log.'},
    {id: 'PHASOR-006', text: 'CDP fault: a phasfrq curve with a wide range breaks the output. CDP sizes its input buffer for the longest packet and refills it only when the next packet does not fit after the current one. In a packet that starts without a refill, every stream after the first clamps its read position at the packet length counted from the start of the buffer, not from the packet start, and interpolates with the unclamped fraction (calculate_streams in dev/standnew/phasor.c), so it produces values far outside the signal. The output has loud clicks and noise, and the normalising pass makes everything else almost silent. A fixed phasfrq refills before every packet and is not affected. The rule is a ratio, not absolute limits: any two packets in a row must together be at least as long as the input buffer (the longest packet, rounded up to 256 samples), so a curve whose highest value is below about twice its lowest is safe (1 to 2.2 Hz renders cleanly, 3.5 to 7.5 Hz already has a few broken packets, 10 to 22 Hz many); the page computes CDP’s packet sequence and refuses the render when a packet would be affected. Checked against CDP’s own -e warnings on 9 curves.'}
  ],
  readout: (s, c) => { const f = c.curves.atCursor('phasfrq'); return 'At cursor · packet ' + CDP.util.fmt(1000 / f, 5) + ' ms · shift ' + CDP.util.fmt(c.curves.atCursor('shift'), 4) + ' semitones · ' + s.streams + ' streams on ' + s.ochans + ' channel' + (s.ochans === 1 ? '' : 's'); }
});
