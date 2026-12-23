// The plain REPITCH transformations share the existing pitch source, trace and native binary result.
(() => {
  // Registers one plain REPITCH page that reads and writes binary pitch data.
  function pitch(key, def) {
    REPITCH.process('repitch' + key, key, {
      params: [], argv: [], sourceFile: REPITCH.source, refreshInitials: true, outputPath: () => '/out.frq', outPattern: '^out\\.frq$',
      resultTitle: 'Pitch data result', ...def,
      modules: [{use: 'pitchView'}, {use: 'pitchResult', key: 'textResult', name: () => key}, ...(def.modules || [])]
    });
  }
  // One definition for the two processes that mark regions as unpitched (−1) or silent (−2).
  function insert(key, kind, native) {
    const path = '/regions.txt';
    pitch(key, {
      modes: SPECTRAL.modes('Time in seconds', 'Source sample-frame counts'),
      intro: 'Mark pairs of boundaries in the binary pitch track as ' + kind + '. The last rounded window of each region is included.',
      dataPanel: true, argv: ['@module:regions'],
      notes: [{id: 'Regions', text: 'CDP replaces every window from the first to the last of a region, both included, with ' + (key === 'insertsil' ? '−2 (no signal)' : '−1 (no pitch)') + ', so even a very short region changes one window. A region after the last window is skipped; when no region lies in the file CDP stops with “No insertions made” (dev/repitch/repitch.c, pitch_insert).'}],
      modules: [SPECTRAL.textFile('regions', 'Regions (' + native + ', boundary pairs from 0 to file length in seconds or source sample frames)', '0 0.1\n')],
      check(_s, ctx) {
        const values = ctx.command().tables[path]?.replace(/;[^\n]*/g, '').trim().split(/\s+/).filter(Boolean).map(Number) || [];
        if (!values.length) return 'No data in textdata file /regions.txt';
        if (values.length % 2 || values.some(v => !Number.isFinite(v))) return 'Data in textdata file /regions.txt not paired correctly.';
        const {source, mode} = ctx;
        if (!source) return '';
        const max = source.d * (mode === 2 ? source.rate : 1);
        for (let i = 0; i < values.length; i += 2) {
          const [a, b] = [values[i], values[i + 1]];
          if (a < 0 || b > max || b < 0 || a > max) return 'Time in datafile out of range.';
          if (Math.abs(a - b) < .000002) return 'Times in datafile equivalent.';
          if (a > b) return 'Times in datafile reversed.';
        }
        return '';
      }
    });
  }
  window.REPITCH_PLAIN = {pitch, insert};
})();
