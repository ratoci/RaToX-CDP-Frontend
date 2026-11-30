// NEWTEX · definition for cdp-lib
// CDP: newtex newtex 1 inf outf transposes dur chans maxrange step spacetype [flags]
//      newtex newtex 2 inf1 inf2 [inf3 …] outf dur chans maxrange step spacetype delay [flags]
//      newtex newtex 3 inf1 [inf2 …] outf dur chans maxrange step spacetype loc amb gstep [flags]
//      flags: [-ssplice] [-nnumber] [-rrotspeed] [-efrom -Etime] [-cto -Ctime] [-x] [-j]   (new/newtex.c; mono sources only)
// Types: mode 1 "diDDi", mode 2 "diDDid", mode 3 "diDDiDDD"; flags "dIididd" (mode 1) or "diididd" (modes 2–3), switches x j.
// Ranges: dur 0–32767 s, chans 2–16, maxrange 1–8 (mode 1 default 3, else 2), step 0.004–100 s (0.1), spacetype 0–14 (1–14
// need 8 output channels), delay 0–32767 s, loc, amb, gstep 0–32767 s, splice 2–50 ms (5), number 0–32 (mode 1) or 0–132,
// from and to 0–16, the two times 0–32767 s, rotspeed −20 to 20. Times in the transposes file start at 0 and increase.
(function () {
  const G = window.GRAIN_COMMON;
  const SPACE = ['0 · random positions', '1 · alternate left and right sides', '2 · alternate front and back', '3 · rotating',
    '4 · random permutations of the 8 channels', '5 · as 4, plus all pairs of channels', '6 · as 4, plus small and large triangles', '7 · as 4, plus square, diamond and all at once',
    '8 · alternate all-left and all-right', '9 · alternate all-front and all-back', '10 · alternate square and diamond', '11 · rotate triangle (speakers 2 apart) clockwise',
    '12 · rotate triangle (speakers 3 apart) clockwise', '13 · rotate triangle (speakers 2 apart) anticlockwise', '14 · rotate triangle (speakers 3 apart) anticlockwise'];
  // The transposes file (mode 1): lines of "time ratio level ratio level …", the same count on every line (newtex.c handle_the_special_data).
  function checkTransposes(t) {
    const lines = t.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';'));
    if (!lines.length) return 'transposes: enter at least one line.';
    let count = 0, last = -1, level = 0;
    for (const [i, l] of lines.entries()) {
      const v = l.split(/\s+/).map(Number);
      if (v.some(x => !Number.isFinite(x))) return 'transposes line ' + (i + 1) + ': numbers only.';
      if (v.length < 3 || v.length % 2 === 0) return 'transposes line ' + (i + 1) + ': a time, then pairs of ratio and level.';
      if (i === 0) { count = v.length; if (v[0] !== 0) return 'transposes: the first time must be 0.'; }
      else { if (v.length !== count) return 'transposes line ' + (i + 1) + ' must have ' + count + ' entries, like line 1.'; if (v[0] <= last) return 'transposes line ' + (i + 1) + ': times must increase.'; }
      last = v[0];
      for (let k = 1; k < v.length; k += 2) {
        if (v[k] < 1) return 'transposes line ' + (i + 1) + ': ratios must be 1 or more (NEWTEX-002).';
        if (k > 1 && v[k] <= v[k - 2]) return 'transposes line ' + (i + 1) + ': ratios must increase along the line.';
        level = Math.max(level, Math.abs(v[k + 1]));
      }
    }
    return level ? '' : 'transposes: at least one level must be other than 0.';
  }
  const curve = (id, native, desc, range, init, extra = {}) => ({id, native, type: 'curve', desc, range, init, ...extra});
  CDP.process({
    key: 'newtex', ...GRAIN_CMD('newtex', 'newtex'), title: 'NEWTEX', processId: 'cdp.newtex.newtex',
    paths: G.paths('NEWTEX', 'newtex newtex'), manual: 'newtex', dataPanel: true,
    timeline: {native: 'dur', desc: 'Duration of the output', unit: 's', range: [.01, 32767], rangeText: '0–32767 s', init: 6, sourceLocation: 'loc'},
    intro: 'A texture of segments cut from mono sources, faded in and out at random and placed in a multichannel space. Mode 1: transposed copies of one source; mode 2: several sources at their own pitch; mode 3: segments read by drunken walks in the sources. Random: each render differs.',
    modes: [{label: 'Transpositions of one source'}, {label: 'Several sources at their own pitch'}, {label: 'Drunken-walk reads from the sources'}],
    sourceCheck: (_s, c) => c.source && c.source.channels !== 1 ? 'NEWTEX works only on mono files.' : '',
    params: [
      {id: 'chans', native: 'chans', type: 'integer', desc: 'Output channels', range: [2, 16], rangeText: '2–16', init: 2},
      curve('maxrange', 'maxrange', 'Range of transpositions', [1, 8], 3, {unit: 'octaves', rangeText: '1–8 octaves', view: [1, 8], modes: [1]}),
      curve('maxsnd', 'maxrange', 'Soundings of each source at the same time', [1, 8], 2, {rangeText: '1–8', view: [1, 8], modes: [2, 3]}),
      curve('step', 'step', 'Average time between changes of the texture', [.004, 100], .1, {unit: 's', rangeText: '0.004–100 s', view: [0, 1]}),
      {id: 'stype', native: 'spacetype', type: 'choice', desc: 'Spatialisation', options: SPACE, init: 0},
      {id: 'delay', native: 'delay', type: 'number', desc: 'Delay between identical components', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: .05, modes: [2]},
      curve('loc', 'loc', 'Locus: source time the reads centre on', [0, 32767], 0, {unit: 's', rangeText: '0–32767 s (source time)', view: [0, 2], modes: [3]}),
      curve('amb', 'amb', 'Ambitus: range around the locus where reads start (NEWTEX-003)', [0, 32767], .5, {unit: 's', rangeText: '0–32767 s', view: [0, 2], modes: [3]}),
      curve('gstep', 'gstep', 'Largest random step between one read start and the next', [0, 32767], .1, {unit: 's', rangeText: '0–32767 s', view: [0, 1], modes: [3]}),
      {id: 'splice', native: 'splice', flag: '-s', type: 'number', desc: 'Splice at the entry and exit of each component', unit: 'ms', range: [2, 50], rangeText: '2–50 ms', init: 5, common: 'splice'},
      curve('numC', 'number', 'Components chosen for each event', [0, 32], 0, {flag: '-n', integer: true, rangeText: '0–32; 0 = flag left out', view: [0, 8], modes: [1]}),
      {id: 'numI', native: 'number', flag: '-n', type: 'integer', desc: 'Components chosen for each event', range: [0, 132], rangeText: '0–132; 0 = flag left out', init: 0, modes: [2, 3], omitWhen: s => !s.numI},
      {id: 'rot', native: 'rotspeed', flag: '-r', type: 'number', desc: 'Rotation speed (spacetypes that rotate)', range: [-20, 20], rangeText: '−20 to 20; 0 = flag left out', init: 0, omitWhen: s => !s.rot, activeWhen: s => s.stype > 0},
      {id: 'efrom', native: 'from', flag: '-e', type: 'integer', desc: 'Emerge: channel the sound emerges from', range: [0, 16], rangeText: '0–16; 0 = no emerge', init: 0, omitWhen: s => !s.efrom || !s.etime, activeWhen: s => s.stype > 0},
      {id: 'etime', native: 'time', flag: '-E', type: 'number', desc: 'Emerge: time to spread out', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: 0, omitWhen: s => !s.efrom || !s.etime, activeWhen: s => s.stype > 0},
      {id: 'cto', native: 'to', flag: '-c', type: 'integer', desc: 'Converge: channel the sound converges to', range: [0, 16], rangeText: '0–16; 0 = no converge', init: 0, omitWhen: s => !s.cto || !s.ctime, activeWhen: s => s.stype > 0},
      {id: 'ctime', native: 'time', flag: '-C', type: 'number', desc: 'Converge: time to converge, at the end', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: 0, omitWhen: s => !s.cto || !s.ctime, activeWhen: s => s.stype > 0},
      {id: 'excl', flag: '-x', type: 'switch', desc: 'Change all components (as far as possible) from event to event'},
      {id: 'jump', flag: '-j', type: 'switch', desc: 'All components at the same position in each event', activeWhen: s => s.stype > 0}],
    modules: [
      {use: 'textFile', key: 'transposes', modes: [1], file: '/transposes.txt', rows: 4, check: checkTransposes,
        label: 'transposes: each line “time ratio level ratio level …”; times from 0, ratios 1 or more and increasing along a line, levels −1 to 1 (negative inverts the phase)',
        init: '0 1 1 2 0.7 3 0.5\n3 1 0.5 1.5 1 2 0.5\n'},
      {use: 'labelledSources', modes: [2, 3], title: 'Sources (inf1, inf2 …)', byMode: {
        2: {roles: ['Source 1 (inf1)', 'Source 2 (inf2)'], more: n => 'Source ' + n + ' (inf' + n + ')', min: 2},
        3: {roles: ['Source 1 (inf1)'], more: n => 'Source ' + n + ' (inf' + n + ')', min: 1}},
        check: list => list.some(f => f.channels !== 1) ? 'NEWTEX works only on mono files.' : ''}],
    argv: m => ({1: ['@module:transposes', '@duration', 'chans', 'maxrange', 'step', 'stype'], 2: ['@duration', 'chans', 'maxsnd', 'step', 'stype', 'delay'],
      3: ['@duration', 'chans', 'maxsnd', 'step', 'stype', 'loc', 'amb', 'gstep']}[m].concat(['splice', 'numC', 'numI', 'rot', 'efrom', 'etime', 'cto', 'ctime', 'excl', 'jump'])),
    check: s => s.stype > 0 && s.chans !== 8 ? 'Spacetypes 1–14 need 8 output channels (chans 8).' : '',
    notes: [
      G.note('NEWTEX-001', 'Documentation. The usage text calls the modes 0 and 1 in the descriptions of maxrange; they are modes 1 and 2–3. The manual gives mode 3 a transposes file; CDP mode 3 takes none (only mode 1 does).'),
      G.note('NEWTEX-002', 'Documentation. The usage text says nothing about the range of the ratios in the transposes file; CDP refuses ratios below 1 (“Invalid transpositions … less than 1”).'),
      G.note('NEWTEX-003', 'Documentation. The manual gives the ambitus amb in milliseconds; CDP multiplies amb, loc and gstep by the sample rate, so all three are seconds.'),
      G.note('NEWTEX-004', 'Flags with no value (-x, -j) must follow the flags with values; the page writes them last. Spacetypes 1–14 need 8 output channels (“Special Spatialisation types Only available for 8-channel output”).')]
  });
})();
