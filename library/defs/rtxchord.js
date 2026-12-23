// CHORD-002: RTX sequence mode renders each chord with CDP CHORD mode 1 and joins the WAV data.
window.RTX_CHORD = {
  check(ctx) {
    const {dur, sr, chans, float} = ctx.state;
    const count = ctx.module('chordInput').groups().length, frames = Math.round(dur * sr);
    if (Math.floor(frames / count) < Math.ceil(.04 * sr)) {
      return 'Allow at least 0.04 seconds per chord for CDP CHORD mode 1.';
    }
    if (frames * chans * (float ? 4 : 2) > 0xffffffff - 128) return 'The joined WAV exceeds the RIFF file size limit.';
    return '';
  },
  // Code added to the render worker.
  workerCode: function (CUSTOM) {
    // Splits a WAV into its format and its samples.
    function waveParts(bytes) {
      const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let format, pcm, hasFact = false;
      for (let p = 12; p + 8 <= bytes.length;) {
        const id = String.fromCharCode(...bytes.subarray(p, p + 4));
        const size = v.getUint32(p + 4, true), end = p + 8 + size, next = end + (size & 1);
        if (end > bytes.length) throw Error('A chord WAV ends inside a chunk.');
        if (id === 'fmt ') format = bytes.subarray(p, next);
        if (id === 'data') pcm = bytes.subarray(p + 8, end);
        if (id === 'fact') hasFact = true;
        p = next;
      }
      if (!format || !pcm) throw Error('A chord WAV is missing its format or samples.');
      const fmt = new DataView(format.buffer, format.byteOffset + 8, format.length - 8);
      const type = fmt.getUint16(0, true) === 0xfffe ? fmt.getUint16(24, true) : fmt.getUint16(0, true);
      return {format, pcm, stride: fmt.getUint16(12, true), fact: hasFact || type !== 1};
    }
    // Builds the header of the joined file.
    function joinedWave(format, fact, frames, bytes) {
      const data = 12 + format.length + (fact ? 12 : 0), out = new Uint8Array(data + 8 + bytes);
      const v = new DataView(out.buffer), tag = (at, name) => out.set(new TextEncoder().encode(name), at);
      tag(0, 'RIFF'); v.setUint32(4, out.length - 8, true); tag(8, 'WAVE'); out.set(format, 12);
      if (fact) { tag(data - 12, 'fact'); v.setUint32(data - 8, 4, true); v.setUint32(data - 4, frames, true); }
      tag(data, 'data'); v.setUint32(data + 4, bytes, true);
      return {out, offset: data + 8};
    }
    // Worker: runs CHORD once per chord and writes the parts one after another. This avoids CHORD-002.
    CUSTOM.rtxChord = async ({runs, tables, totalFrames}, run) => {
      let joined, format, offset = 0;
      for (const [i, {argv, file, frames}] of runs.entries()) {
        const [{bytes}] = await run(argv, {}, {[file]: tables[file]});
        const part = waveParts(bytes);
        if (part.pcm.length !== frames * part.stride) throw Error('CDP wrote an unexpected length for chord ' + (i + 1) + '.');
        if (!joined) {
          format = part.format;
          ({out: joined, offset} = joinedWave(format, part.fact, totalFrames, totalFrames * part.stride));
        } else if (part.format.length !== format.length || !format.every((b, j) => b === part.format[j])) {
          throw Error('CDP changed WAV format while rendering the chord sequence.');
        }
        joined.set(part.pcm, offset);
        offset += part.pcm.length;
        self.postMessage({progress: i + 1, total: runs.length});
      }
      return joined;
    };
  }
};

// MODULE: RTX chord. Splits the sequence into single chords for the worker.
CDP.modules.rtxChord = function (ctx) {
  // One run per chord, with lengths that add up to the exact total.
  function renderJob() {
    if (ctx.mode !== 3) return null;
    const {cdpNumber} = CDP.util, {argv} = ctx.command(), {dur, sr} = ctx.state;
    const [, , out, , rate, chans, , ...flags] = argv;
    const chords = ctx.module('chordInput').groups(), totalFrames = Math.round(dur * sr), tables = {};
    let start = 0;
    const runs = chords.map((notes, i) => {
      const end = Math.round((i + 1) * totalFrames / chords.length), frames = end - start;
      start = end;
      const file = '/chord-' + (i + 1) + '.txt';
      tables[file] = notes.join('\n') + '\n';
      return {argv: ['chord', '1', out, file, rate, chans, cdpNumber(frames / sr), ...flags], file, frames};
    });
    return {message: {custom: 'rtxChord', runs, tables, totalFrames}, tables,
      commandText: runs.map(({argv}) => 'synth ' + argv.join(' ')).join('\n')};
  }
  return {renderJob};
};
