// CDP binary pitch and transposition data · one reader for every page that loads it (REPITCH, PITCHINFO, SPEC BARE).
// CDP8 writes a float32 mono RIFF/WAVE file and stores its properties in a LIST/adtl "note" chunk that starts "sfif":
// name/hex-value line pairs ("is a pitch file" or "is a transpos file", "arate" = windows per second as float,
// "original sample rate", "analwinlen", "decfactor"). Pitch values: Hz, −1 no pitch (NOT_PITCH), −2 no sound
// (NOT_SOUND) (include/globcon.h). Transposition values: frequency ratios.
// CDP_PITCH_DATA.parse(bytes) → {bytes, kind 'pitch'|'transpos', transposition, values (Float32Array), frames,
//   frameRate, d, rate, channels: 1, window, hop, negative, pitched, unity}. Throws a plain-language error.
(() => {
  // Reads CDP's binary pitch and transposition files: a mono float WAV whose header holds CDP properties.
  function parse(bytes) {
    const bad = () => Error('Choose a CDP binary pitch file (.frq) from REPITCH GETPITCH or GENERATE, or a transposition file from REPITCH COMBINE.');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tag = i => view.getUint32(i);
    if (bytes.length < 44 || tag(0) !== 0x52494646 || tag(8) !== 0x57415645) throw bad();
    let floatMono = false, data, size;
    const properties = new Map(), decoder = new TextDecoder('latin1');
    for (let at = 12; at + 8 <= bytes.length;) {
      const length = view.getUint32(at + 4, true), start = at + 8, end = start + length;
      if (end > bytes.length) throw bad();
      if (tag(at) === 0x666d7420 && length >= 16) {
        const type = view.getUint16(start, true);
        const format = type === 65534 && length >= 40 ? view.getUint16(start + 24, true) : type;
        floatMono = format === 3 && view.getUint16(start + 2, true) === 1 && view.getUint16(start + 14, true) === 32;
      }
      if (tag(at) === 0x64617461) { data = start; size = length; }
      if (tag(at) === 0x4c495354 && length >= 4 && tag(start) === 0x6164746c) {
        for (let p = start + 4; p + 8 <= end;) {
          const n = view.getUint32(p + 4, true), limit = p + 8 + n;
          if (limit > end) throw bad();
          if (tag(p) === 0x6e6f7465 && n >= 4 && tag(p + 8) === 0x73666966) {
            const lines = decoder.decode(bytes.subarray(p + 12, limit)).split('\n');
            for (let i = 0; i + 1 < lines.length; i++) {
              if (!/^[\da-f]{8}$/i.test(lines[i + 1])) continue;
              const value = Uint8Array.from(lines[i + 1].match(/../g), hex => parseInt(hex, 16));
              properties.set(lines[i], new DataView(value.buffer)); i++;
            }
          }
          p = limit + n % 2;
        }
      }
      at = end + length % 2;
    }
    const int = k => properties.get(k)?.getInt32(0, true) || 0;
    const transposition = !!int('is a transpos file'), pitch = !!int('is a pitch file');
    const rate = int('original sample rate'), frameRate = properties.get('arate')?.getFloat32(0, true);
    if (!floatMono || !size || size % 4 || !rate || !Number.isFinite(frameRate) || frameRate <= 0 || (!transposition && !pitch)) throw bad();
    const frames = size / 4, values = new Float32Array(frames);
    let negative = false, pitched = false, unity = transposition;
    for (let i = 0; i < frames; i++) {
      const value = view.getFloat32(data + i * 4, true);
      if (!Number.isFinite(value)) throw Error('The CDP pitch data contains a non-finite value.');
      values[i] = value; negative ||= value < 0; pitched ||= value > 0.000002; unity &&= value === 1;
    }
    return {bytes, kind: transposition ? 'transpos' : 'pitch', transposition, values, frames, frameRate, d: frames / frameRate,
      rate, channels: 1, bins: int('orig channels') / 2, originalSampleType: int('original sampsize'), window: int('analwinlen'), hop: int('decfactor'), negative, pitched, unity};
  }
  window.CDP_PITCH_DATA = {parse};
})();
