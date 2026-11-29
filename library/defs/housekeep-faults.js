// HOUSEKEEP engine-fault layer. The faithful command builders are in the process definitions.
window.HOUSEKEEP_FAULTS = {
  retiredExtraction(mode) {
    return mode === 5 ? 'HOUSEKEEP-EXTRACT-001 · CDP no longer implements mode 5.' : '';
  },
  pairexRight(state, source) {
    // dev/standnew/pairex.c checks chan1 twice and can read a different frame for chan2.
    return state.right > source.channels && state.right <= 8
      ? 'PAIREX-001 · The right source channel must be between 1 and ' + source.channels + '.' : '';
  },
  copyText(file) {
    // The engine classifies headered CDP data separately from word lists.
    const type = String.fromCharCode(...file.bytes.subarray(0, 4));
    if (['RIFF', 'FORM', 'RF64'].includes(type)) return '';
    const text = new TextDecoder().decode(file.bytes);
    if (text.includes('\0')) return '';
    const encoder = new TextEncoder();
    return text.split(/\r?\n/).some(line => encoder.encode(line).length >= 199)
      ? 'HOUSEKEEP-COPY-001 · Keep each text line under 199 UTF-8 bytes. CDP can split a longer line in the middle of a word.' : '';
  }
};
