(() => {
  const {el, surface, parseWave, waveform, download, seconds} = CDP.util;
  // MODULE: pitch display. Draws the pitch file that SEE writes as a waveform file.
  CDP.modules.pitchinfoSee = ctx => {
    let plot, caption, save, result;
    function draw() {
      const box = surface(plot);
      if (!box) return;
      box.ctx.fillStyle = '#283334';
      box.ctx.fillRect(0, 0, box.w, box.h);
      if (result?.wave) waveform(box, result.wave);
    }
    return {
      mountResult(holder) {
        plot = el('canvas', {class: 'canvas wave', role: 'img', 'aria-label': 'CDP pitch or transposition trace'});
        caption = el('p', {class: 'subtle', text: 'The pseudo-WAV is for visual inspection only.'});
        save = el('button', {text: 'Download data WAV', disabled: true, onclick: () =>
          download(result.name, result.bytes, 'audio/wav')});
        holder.append(plot, caption, save);
        new ResizeObserver(draw).observe(plot);
      },
      // Reads the written file. Values that are not finite are accepted only for a unity-scale input.
      rendered(data) {
        let wave;
        try {
          wave = parseWave(data.out);
        } catch (error) {
          if (!ctx.source.unity || error.message !== 'Non-finite sample in WAV.') throw error;
        }
        result = {wave, bytes: data.out, name: ctx.source.name.replace(/\.[^.]+$/, '') + '-pitchinfo-see.wav'};
        caption.textContent = wave ? '0 s to ' + seconds(ctx.source.d) + ' · one value per pitch frame · inspection only.'
          : 'CDP wrote non-finite values for unity transposition ratios. The download retains the native bytes.';
        save.disabled = false;
        draw();
        return wave ? 'Rendered · ' + ctx.source.frames + ' data frames' : 'Rendered · non-finite data';
      },
      hasData: () => !!result,
      get bytes() { return result?.bytes; }
    };
  };

  PITCHINFO.process('see', {
    intro: 'View the pitch or transposition trace as a pseudo-WAV. Use REPITCH GETPITCH for pitch data and REPITCH COMBINE for binary transposition data.',
    modes: SPECTRAL.modes('Pitch with a scale factor', 'Transposition with automatic scaling'),
    params: [SPECTRAL.number('scalefact', 'Pitch viewing scale', [0.000002, 10000], (_d, rate) => Math.max(0.000002, 2 / rate), '×', {modes: [1]})],
    argv: ['scalefact'], textResult: true, resultTitle: 'Pitch or transposition trace',
    outputPath: () => '/out.wav', outPattern: '^out\\.wav$', modules: [{use: 'pitchinfoSee', key: 'textResult'}],
    notes: [{id: 'PITCHINFO-004', text: 'SEE uses the input header to choose pitch or transposition handling. Mode 2 can display a pitch file with the default scale of 1/Nyquist. Transposition files use automatic scaling in either mode. COMBINEB writes text; use COMBINE for binary data.'},
      {id: 'PITCHINFO-005', text: 'A transposition file containing only ratios of 1 makes CDP divide by zero during automatic scaling. CDP writes non-finite data.'}]
  });
})();
