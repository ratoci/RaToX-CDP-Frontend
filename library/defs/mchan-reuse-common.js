// The MCHZIG and PANORAMA readers use fgets(200) and CDP's decimal number reader.
window.MCHAN_REUSE = {
  // Numbers in the order CDP reads them. A line longer than 199 bytes is split, because fgets splits it.
  numbers(text) {
    const bytes = new TextEncoder().encode(text), decoder = new TextDecoder(), values = [];
    for (let start = 0, end = 0; end < bytes.length;) {
      const byte = bytes[end++];
      if (byte !== 10 && end - start < 199 && end < bytes.length) continue;
      const row = decoder.decode(bytes.subarray(start, end)).split('\0', 1)[0].trim();
      for (const token of row.split(/[ \t\r\n\v\f]+/)) {
        if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) break;
        values.push(Number(token));
      }
      start = end;
    }
    return values;
  }
};
