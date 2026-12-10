(() => {
  const S = SPECTRAL;
  const {el, surface, parseWave, waveform, download, seconds} = CDP.util;
  const limits = maxGain => [
    S.number('lof', 'Low frequency cutoff', [5, S.nyq], 5, 'Hz', {flag: '-l', rangeText: '5 Hz to Nyquist'}),
    S.number('hif', 'High frequency cutoff', [5, S.nyq], S.nyq, 'Hz', {flag: '-h', rangeText: '5 Hz to Nyquist'}),
    S.number('gain', 'Output gain', [0.000002, maxGain], 1, '×', {flag: '-g', common: 'gain'})
  ];
  const limitArgs = ['lof', 'hif', 'gain'];
  const roles = (first, second) => ({use: 'labelledSources', analysis: true, roles: [first, second]});

  function parseFormants(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u32 = at => view.getUint32(at, true);
    const tag = at => String.fromCharCode(...bytes.subarray(at, at + 4));
    const bad = () => Error('Choose a binary formant file made by FORMANTS GET.');
    if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw bad();
    let dataBytes, validFormat = false;
    const props = new Map(), decoder = new TextDecoder();
    for (let at = 12; at + 8 <= bytes.length;) {
      const size = u32(at + 4), start = at + 8, end = start + size;
      if (end > bytes.length) throw bad();
      if (tag(at) === 'fmt ' && size >= 16) {
        const type = view.getUint16(start, true);
        const pcm = type === 65534 && size >= 40 ? view.getUint16(start + 24, true) : type;
        validFormat = pcm === 3 && view.getUint16(start + 2, true) === 1 && view.getUint16(start + 14, true) === 32;
      }
      if (tag(at) === 'data') dataBytes = size;
      if (tag(at) === 'LIST' && size >= 4 && tag(start) === 'adtl') {
        for (let p = start + 4; p + 8 <= end;) {
          const length = u32(p + 4), limit = p + 8 + length;
          if (limit > end) throw bad();
          if (tag(p) === 'note' && length >= 4 && tag(p + 8) === 'sfif') {
            const lines = decoder.decode(bytes.subarray(p + 12, limit)).split('\n');
            for (let i = 0; i + 1 < lines.length; i += 2) {
              if (!/^[\da-f]{8}$/i.test(lines[i + 1])) continue;
              const value = Uint8Array.from(lines[i + 1].match(/../g), hex => parseInt(hex, 16));
              props.set(lines[i], new DataView(value.buffer).getUint32(0, true));
            }
          }
          p = limit + length % 2;
        }
      }
      at = end + size % 2;
    }
    const bands = props.get('specenvcnt'), rate = props.get('original sample rate');
    const hop = props.get('decfactor'), window = props.get('analwinlen');
    const bins = props.get('orig channels') / 2;
    const frames = dataBytes / (4 * bands) - 2;  // CDP prepends two descriptor rows: band centres and upper edges.
    if (!validFormat || !props.has('is a formant file') || !bands || !rate || !hop || !window ||
        !Number.isInteger(bins) || bins < 2 || !Number.isInteger(frames) || frames < 1) throw bad();
    return {bytes, bands, rate, channels: 1, hop, window, bins, frames, d: frames * hop / rate};
  }

  const source = {
    label: 'Load formant file', prompt: 'Load a native CDP formant file', accept: '.for,.wav',
    parse: parseFormants, path: () => '/in.for',
    summary: f => f.bands + ' formant bands · ' + f.frames + ' frames · ' + seconds(f.d) + ' · ' + f.rate + ' Hz source'
  };
  const makeResult = kind => (ctx, opts) => {
    let result, plot, caption, messages, save;
    function draw() {
      if (!plot) return;
      const box = surface(plot);
      if (!box) return;
      box.ctx.fillStyle = '#283334';
      box.ctx.fillRect(0, 0, box.w, box.h);
      if (result?.view) waveform(box, result.view);
    }
    return {
      mountResult(holder) {
        caption = el('p', {class: 'subtle', text: kind === 'formants' ? 'GET writes binary envelope data for FORMANTS PUT or SEE.'
          : 'CDP writes a pseudo-WAV for visual inspection.'});
        save = el('button', {text: 'Download ' + (kind === 'formants' ? 'formant file' : 'data WAV'), disabled: true,
          onclick: () => download(result.name, result.bytes, kind === 'formants' ? 'application/octet-stream' : 'audio/wav')});
        if (kind === 'display') {
          plot = el('canvas', {class: 'canvas wave', role: 'img', 'aria-label': 'Formant pseudo-waveform'});
          messages = el('pre', {class: 'subtle', hidden: true, style: 'white-space:pre-wrap'});
          holder.append(plot, messages);
          new ResizeObserver(draw).observe(plot);
        }
        holder.append(caption, save);
      },
      rendered(data) {
        const isFormant = kind === 'formants', info = isFormant ? source.parse(data.out) : ctx.source;
        result = {bytes: data.out, name: ctx.source.name.replace(/\.[^.]+$/, '') + '-' + opts.suffix + (isFormant ? '.for' : '.wav'),
          view: isFormant ? null : parseWave(data.out)};
        caption.textContent = isFormant ? source.summary(info) : '0 s to ' + seconds(info.d) + ' of source analysis · inspection only.';
        if (messages) {
          messages.textContent = (data.stdout || '').split(/[\r\n]+/).filter(line => line.startsWith('INFO:')).join('\n');
          messages.hidden = !messages.textContent;
        }
        save.disabled = false;
        draw();
        return 'Rendered · ' + info.frames + ' analysis frames';
      },
      hasData: () => !!result,
      get bytes() { return result?.bytes; }
    };
  };
  CDP.modules.formantFileResult = makeResult('formants');
  CDP.modules.formantDisplay = makeResult('display');

  function display(suffix) {
    return {textResult: true, resultTitle: 'Formant display', outputPath: () => '/out.wav', outPattern: '^out\\.wav$',
      modules: [{use: 'formantDisplay', key: 'textResult', suffix}]};
  }
  window.FORMANTS = {source, limits, limitArgs, roles, display,
    quickNote: {id: 'FORMANTS-001', text: 'CDP also accepts -i for quick formant search. Place it after the extraction spacing and before the process flags.'}};
})();
