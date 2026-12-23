// Native envelope file input and result modules. No conversion is applied to CDP's binary files.
(() => {
  const {el, download, fmt, seconds, parseWave, surface, line} = CDP.util;

  // Reads CDP's binary envelope: a WAV container whose header states the window size.
  function envelopeInfo(bytes) {
    const wave = parseWave(bytes, true);
    const header = new TextDecoder().decode(bytes.subarray(0, Math.min(bytes.length, 4096)));
    const windowSize = header.match(/window size\n([a-f0-9]{8})/i)?.[1];
    let milliseconds = 1000 / wave.rate;
    if (windowSize) {
      const property = Uint8Array.from(windowSize.match(/../g), hex => parseInt(hex, 16));
      const size = new DataView(property.buffer).getFloat32(0, true);
      if (Number.isFinite(size) && size > 0) milliseconds = size;
    }
    return {wave, milliseconds, duration: wave.samples.length * milliseconds / 1000};
  }

  // Draws an envelope as a contour.
  function contour(graph, info) {
    const g = surface(graph);
    if (!g) return;
    const {ctx: c, w, h} = g, envelope = info.wave.samples;
    line(c, 0, h - 1, w, h - 1, '#3f5555', 1);
    c.beginPath();
    for (let i = 0; i < envelope.length; i++) {
      const x = i * (w - 1) / Math.max(1, envelope.length - 1);
      const y = (1 - Math.max(0, Math.min(1, envelope[i]))) * (h - 2);
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = '#a4d2d1';
    c.stroke();
  }
  const windowInfo = info => info.wave.samples.length + ' windows · ' + fmt(info.milliseconds, 7) + ' ms per window';

  CDP.envelopeInfo = envelopeInfo;

  // opts.files: {path, label, modes, accept, parse(bytes)}, with optional mainPath, preview and onEnvelope.
  // wav: 'formants' or 'envelope' lets the slot take a mono WAV (CDP.wavAnalysis.slot). When the source was made from a WAV,
  // the slot is filled from the same WAV.
  CDP.modules.envelInput = (ctx, {files, preview, onEnvelope, mainPath = '/in.wav'}) => {
    const assets = new Map();
    const fields = [];
    const active = spec => !spec.modes || spec.modes.includes(ctx.mode);
    return {
      mount(holder) {
        for (const spec of files) {
          const id = 'envel-' + spec.path.slice(1).replace('.', '-');
          const message = el('span', {role: 'status', text: 'Choose a file.'});
          const input = el('input', {id, type: 'file', accept: spec.accept, 'aria-label': spec.label});
          const controls = el('div', {class: 'controls'}, el('label', {class: 'button'}, spec.label, input), message);
          const binary = spec.path.endsWith('.evl');
          const graph = preview && binary ? el('canvas', {class: 'canvas wave', 'aria-label': 'Loaded binary envelope contour'}) : null;
          const metadata = graph && el('p', {class: 'subtle'});
          const pane = graph && el('div', {hidden: true}, graph, metadata);
          const wrap = pane ? el('div', {}, controls, pane) : controls;
          const draw = () => {
            const info = assets.get(spec.path)?.info;
            if (info) contour(graph, info);
          };
          if (graph) new ResizeObserver(draw).observe(graph);
          const slot = spec.wav && CDP.wavAnalysis.available(spec.wav) && CDP.wavAnalysis.slot(ctx, {kind: spec.wav, auto: true,
            parse: bytes => ({bytes, info: spec.parse ? spec.parse(bytes) : envelopeInfo(bytes)}), say: text => { message.textContent = text; },
            use: asset => { if (asset) assets.set(spec.path, asset); else assets.delete(spec.path); }});
          let request = 0;
          input.onchange = slot ? () => { const file = input.files[0]; input.value = ''; if (file) slot.load(file); } : async () => {
            const file = input.files[0], sequence = ++request;
            input.value = '';
            if (!file) return;
            try {
              const bytes = new Uint8Array(await file.arrayBuffer());
              const info = spec.parse ? spec.parse(bytes) : spec.path.endsWith('.wav') ? parseWave(bytes) : envelopeInfo(bytes);
              if (sequence !== request) return;
              assets.set(spec.path, {bytes, info});
              message.textContent = file.name;
              if (binary) onEnvelope?.(info, ctx);
              if (pane) {
                metadata.textContent = windowInfo(info) + ' · ' + seconds(info.duration);
                pane.hidden = false;
                draw();
              }
              ctx.markChanged();
              ctx.update();
            } catch (error) {
              if (sequence === request) message.textContent = error.message;
            }
          };
          holder.append(wrap);
          fields.push({spec, wrap, slot});
        }
      },
      update() { for (const {spec, wrap} of fields) wrap.hidden = !active(spec); },
      sourceLoaded() { for (const {slot} of fields) if (slot) slot.sourceLoaded(); },
      get: path => assets.get(path)?.info,
      inputFiles() {
        const inputs = ctx.source ? {[mainPath]: ctx.source.bytes} : {}, used = files.filter(spec => active(spec) && assets.has(spec.path));
        // Formants made from a WAV get the sample type of the source in their header, as CDP requires.
        const typed = spec => spec.wav && ctx.source ? CDP.wavAnalysis.sameType([ctx.source, {...assets.get(spec.path).info, bytes: assets.get(spec.path).bytes}])[1] : assets.get(spec.path).bytes;
        for (const spec of used) inputs[spec.path] = typed(spec);
        return inputs;
      },
      earlyProblem() {
        for (const {slot} of fields) if (slot?.pending) return slot.pending;
        for (const spec of files) {
          if (active(spec) && !assets.has(spec.path)) return spec.label + ' before rendering.';
        }
        return '';
      }
    };
  };

  // opts: {name, binary(mode), textModes, report(mode)}. The standard Text result handles any text mode.
  CDP.modules.envelOutput = (ctx, opts) => {
    let current, countText, panel, graph, metadata, save, report;
    const text = opts.textModes && CDP.modules.textResult(ctx, {
      modes: opts.textModes, label: 'Breakpoint file written by CDP', name: opts.name + '.txt'
    });
    const binary = () => opts.binary?.(ctx.mode);
    const reportMode = () => opts.report?.(ctx.mode);
    function draw() {
      if (current?.info && binary()) contour(graph, current.info);
    }
    return {
      mountResult(holder) {
        graph = el('canvas', {class: 'canvas wave', 'aria-label': 'Binary envelope preview'});
        metadata = el('p', {class: 'subtle', text: 'Render to inspect the envelope.'});
        report = el('pre', {class: 'textresult'});
        save = el('button', {disabled: true, text: 'Save .evl envelope',
          onclick: () => download(opts.name + '.evl', current.bytes, 'application/octet-stream')});
        panel = el('div', {}, metadata, graph, save, report);
        holder.append(panel);
        text?.mountResult(holder);
        new ResizeObserver(draw).observe(graph);
      },
      update() {
        if (!panel) return;
        panel.hidden = !(binary() || reportMode());
        graph.hidden = metadata.hidden = save.hidden = !binary();
        report.hidden = !reportMode();
        text?.update();
        // The shell handles player visibility. Give its non-audio heading the native result type.
        if (!panel.hidden) document.getElementById('resultTitle').textContent = binary() ? 'Binary envelope result' : 'Peak count';
      },
      // Shows CDP's text report in the report modes; the other modes use the normal result.
      rendered(data) {
        if (reportMode()) {
          countText = new TextDecoder().decode(data.out);
          report.textContent = countText;
          return 'Rendered · ' + countText;
        }
        if (!binary()) return text?.rendered(data);
        const info = envelopeInfo(data.out);
        current = {bytes: data.out, info};
        metadata.textContent = windowInfo(info);
        save.disabled = false;
        draw();
        return 'Rendered · ' + metadata.textContent;
      },
      get bytes() { return current?.bytes; },
      get report() { return countText; },
      get text() { return text?.text; },
      hasData: () => binary() ? !!current?.bytes : reportMode() ? !!countText : !!text?.hasData()
    };
  };
})();
