(() => {
  const {seconds, fmt} = CDP.util;
  const S = SPECTRAL;

  // CDP stores float32 data in a RIFF file with binary-pitch/transposition properties
  // in the sfif note. Use the analysis clock, since the WAV clock is for interchange.
  const source = {
    label: 'Load binary pitch data', prompt: 'Load a native CDP pitch or transposition file', accept: '.frq,.for,.trn,.wav',
    parse(bytes) {
      const bad = () => Error('Choose a binary REPITCH GETPITCH pitch file or REPITCH COMBINE transposition file.');
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const tag = i => view.getUint32(i);
      if (bytes.length < 44 || tag(0) !== 0x52494646 || tag(8) !== 0x57415645) throw bad();
      let pcm = false, data, size;
      const properties = new Map(), decoder = new TextDecoder();
      for (let at = 12; at + 8 <= bytes.length;) {
        const length = view.getUint32(at + 4, true), start = at + 8, end = start + length;
        if (end > bytes.length) throw bad();
        if (tag(at) === 0x666d7420 && length >= 16) {
          const type = view.getUint16(start, true);
          const format = type === 65534 && length >= 40 ? view.getUint16(start + 24, true) : type;
          pcm = format === 3 && view.getUint16(start + 2, true) === 1 && view.getUint16(start + 14, true) === 32;
        }
        if (tag(at) === 0x64617461) { data = start; size = length; }
        if (tag(at) === 0x4c495354 && length >= 4 && tag(start) === 0x6164746c) {
          for (let p = start + 4; p + 8 <= end;) {
            const n = view.getUint32(p + 4, true), limit = p + 8 + n;
            if (limit > end) throw bad();
            if (tag(p) === 0x6e6f7465 && n >= 4 && tag(p + 8) === 0x73666966) {
              const lines = decoder.decode(bytes.subarray(p + 12, limit)).split('\n');
              for (let i = 0; i + 1 < lines.length; i += 2) {
                if (/^[\da-f]{8}$/i.test(lines[i + 1])) {
                  const value = Uint8Array.from(lines[i + 1].match(/../g), hex => parseInt(hex, 16));
                  properties.set(lines[i], new DataView(value.buffer));
                }
              }
            }
            p = limit + n % 2;
          }
        }
        at = end + length % 2;
      }
      const rate = properties.get('original sample rate')?.getUint32(0, true);
      const frameRate = properties.get('arate')?.getFloat32(0, true);
      const transposition = properties.has('is a transpos file');
      if (!pcm || !size || size % 4 || !rate || !Number.isFinite(frameRate) || frameRate <= 0 ||
          (!transposition && !properties.has('is a pitch file'))) throw bad();
      const frames = size / 4;
      let negative = false, pitched = false, unity = transposition;
      for (let i = 0; i < frames; i++) {
        const value = view.getFloat32(data + i * 4, true);
        if (!Number.isFinite(value)) throw Error('The CDP pitch data contains a non-finite value.');
        negative ||= value < 0;
        pitched ||= value > 0.000002;
        unity &&= value === 1;
      }
      return {bytes, rate, channels: 1, frameRate, frames, d: frames / frameRate, transposition, negative, pitched, unity};
    },
    summary: a => (a.transposition ? 'CDP transposition ratios' : 'CDP pitch data') + ' · ' + a.frames + ' frames · ' +
      fmt(a.frameRate, 3) + ' frames/s · ' + seconds(a.d) + ' · ' + a.rate + ' Hz source',
    path: () => '/in.wav'
  };
  const requirePitch = (_state, ctx) => ctx.source.transposition ? 'Load binary pitch data from REPITCH GETPITCH for this process.' : '';
  const requireValidPitch = (_state, ctx) => requirePitch(_state, ctx) || (ctx.source.pitched ? '' : 'CDP: “No valid pitches found in input data.”');
  const getpitch = 'Load a binary pitch file from REPITCH GETPITCH mode 1.';
  function process(name, def) {
    S.process('PITCHINFO', 'pitchinfo' + name, 'pitchinfo', name, {sourceFile: source, ...def});
  }
  window.PITCHINFO = {process, requirePitch, requireValidPitch, getpitch};
})();
