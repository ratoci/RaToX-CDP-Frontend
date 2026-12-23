// PORTSF identifies an extensible WAV by its subformat and recognised speaker layout.
window.MCToolkitWave = (() => {
  const layouts = new Map([[0x4, 1], [0x3, 2], [0x33, 4], [0x107, 4], [0x3f, 6], [0x37, 5], [0x13f, 7], [0xff, 8], [0x2d033, 8]]);
  // Reads the format of a WAV or AMB file: channels, rate, speaker mask and whether it is Ambisonic.
  function header(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let offset = 12; offset + 8 <= bytes.length;) {
      const size = view.getUint32(offset + 4, true), start = offset + 8;
      if (view.getUint32(offset, false) === 0x666d7420 && size >= 16) {
        const tag = view.getUint16(start, true);
        const extended = size >= 40 && tag === 0xfffe && view.getUint16(start + 16, true) === 22;
        const sampleType = extended ? view.getUint16(start + 24, true) : tag;
        // NJOIN ranks integer 32-bit above float32, then the smaller PCM word sizes.
        const precision = sampleType === 3 ? 31 : view.getUint16(start + 14, true);
        if (!extended) return {extended, format: 'standard', precision};
        const mask = view.getUint32(start + 20, true), channels = view.getUint16(start + 2, true);
        const ambisonic = view.getUint16(start + 28, true) === 0x721 && view.getUint16(start + 30, true) === 0x11d3;
        const knownGuid = ambisonic
          ? view.getUint32(start + 32, false) === 0x8644c8c1 && view.getUint32(start + 36, false) === 0xca000000
          : view.getUint32(start + 28, false) === 0x00001000 && view.getUint32(start + 32, false) === 0x800000aa && view.getUint32(start + 36, false) === 0x00389b71;
        const format = ambisonic ? 'ambisonic' : mask === 0 ? 'generic' : layouts.get(mask) === channels ? mask : 'other';
        return {extended, knownGuid, ambisonic, format, precision};
      }
      offset = start + size + size % 2;
    }
    return {extended: false, format: 'standard'};
  }
  return {header};
})();
