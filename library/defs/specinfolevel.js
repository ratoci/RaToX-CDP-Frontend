// SPECINFO LEVEL: the WAV header is for interchange. The time axis follows analysis frames.
CDP.modules.spectralLevel = (ctx) => {
  const {el, waveform, surface, parseWave, download, seconds} = CDP.util;
  let bytes, filename, plot, caption, save;
  return {
    mountResult(holder) {
      plot = el('canvas', {id: 'levelFrames', class: 'canvas wave', 'aria-label': 'Level across analysis frames'});
      caption = el('p', {class: 'subtle', text: 'CDP writes a pseudo-WAV for inspection. Do not play the file.'});
      save = el('button', {text: 'Download level data WAV', disabled: true, onclick: () =>
        download(filename, bytes, 'audio/wav')});
      holder.append(plot, caption, save);
    },
    // Draws the level file and offers it for download. It is made for inspection, not listening.
    rendered(data) {
      const level = parseWave(data.out), box = surface(plot.id);
      if (box) { box.ctx.fillStyle = '#283334'; box.ctx.fillRect(0, 0, box.w, box.h); waveform(box, level); }
      bytes = data.out; filename = ctx.source.name.replace(/\.[^.]+$/, '') + '-specinfo-level.wav'; save.disabled = false;
      caption.textContent = '0 s to ' + seconds(ctx.source.d) + ' of analysis · one level sample per frame · inspection only.';
      return 'Rendered · ' + ctx.source.frames + ' analysis frames';
    },
    hasData: () => !!bytes,
    get bytes() { return bytes; }
  };
};
(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfolevel', 'specinfo', 'level', {
    intro: 'Measure the changing level of the analysis. CDP writes one sample per analysis frame in a pseudo-soundfile.',
    textResult: true, resultTitle: 'Level data', outputPath: () => '/out.wav', outPattern: '^out\\.wav$',
    modules: [{use: 'spectralLevel', key: 'textResult'}], argv: [],
    notes: [{id: 'SPECINFO-001', text: 'LEVEL stores one level per analysis frame in a pseudo-WAV. The displayed time axis uses the analysis frame rate. The native file is available for inspection and the page offers no audio playback.'}]
  });
})();
