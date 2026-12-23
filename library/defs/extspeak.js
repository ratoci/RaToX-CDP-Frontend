// GENERATORS EXTSPEAK · CDP8 dev/standnew/extspeak.c (CDP8 does not build it: “waiting for code fix from TW”)
// CDP: extspeak extspeak 1-18 infile0 infile1 [infile2 …] outfile params
//   1, 2, 4, 5    wsize splice offset N gain seed      3, 6    pattern wsize splice offset N gain
//   7, 8, 10, 11  cuts splice offset N gain seed       9, 12   cutspat splice offset N gain
//   13, 14, 16, 17 cuts+targets splice gain seed       15, 18  cuts+tgts+pat splice gain
// Flags by mode: 1, 7 -t -e -k -i -o -r · 2, 3, 8, 9 -t -e -k -i -o · 4, 10 -t -e -k -r · 5, 6, 11, 12 -t -e -k ·
//   13 -t -e -o -r · 14, 15 -t -e -o · 16 -t -e -r · 17, 18 -t -e. N and gain may vary over time.
// Syllables of infile0 use the ENVSPEAK segment editor (same detection: extspeak.c exttrofsget = envspeak.c).
// Engine: extspeak.wasm, compiled for this page from the CDP8 source (see tools/build-engines.md).
(function () {
  const {fmt, parseWave} = CDP.util;
  const range = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
  const ENV = range(1, 6), CUTS = range(7, 18), TARGET = range(13, 18), WITH_OFFSET = range(1, 12);
  const PATTERN = [3, 6, 9, 12, 15, 18], SEEDED = [1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17];
  const MIX = [4, 5, 6, 10, 11, 12, 16, 17, 18];
  const FLAGS = {1: 'tekior', 7: 'tekior', 2: 'tekio', 3: 'tekio', 8: 'tekio', 9: 'tekio', 4: 'tekr', 10: 'tekr',
    5: 'tek', 6: 'tek', 11: 'tek', 12: 'tek', 13: 'teor', 14: 'teo', 15: 'teo', 16: 'ter', 17: 'te', 18: 'te'};
  const flagModes = letter => range(1, 18).filter(m => FLAGS[m].includes(letter));
  const order = m => [1, 4, 7, 10, 13, 16].includes(m) ? 'each file in turn (or -r: at random)' : PATTERN.includes(m) ? 'the order in the pattern' : 'a random permutation, renewed when all are used';
  const where = m => m <= 6 ? 'syllables found from the envelope' : m <= 12 ? 'syllables at your cuts' : 'the syllables you name, at your cuts';
  const kinds = ['envelope', 'envelope', 'envelope', 'envelope', 'envelope', 'envelope', 'cuts', 'cuts', 'cuts', 'cuts', 'cuts', 'cuts', 'named syllables', 'named syllables', 'named syllables', 'named syllables', 'named syllables', 'named syllables'];
  const picks = ['in turn or at random', 'permuted', 'pattern'];
  const MODES = range(1, 18).map(m => ({label: (MIX.includes(m) ? 'Mix into' : 'Replace') + ' · ' + kinds[m - 1] + ' · ' + picks[(m - 1) % 3]}));
  const nums = text => text.split(/\s+/).filter(Boolean);
  let first = {key: '', wav: null};
  // The syllables belong to bank slot 1 (infile0), whichever slot is shown.
  function infile0(ctx) {
    if (ctx.slot === 0 || !ctx.bank.length) return ctx.source;
    const b = ctx.bank[0], key = b.name + ':' + b.bytes.length;
    if (first.key !== key) { first = {key, wav: Object.assign(parseWave(b.bytes), {name: b.name})}; }
    return first.wav;
  }
  // CUTSPAT / CUTS+TARGETS / CUTS+TGTS+PAT: the cut times, then “#” lines with the other data in the same file.
  // With targets and a pattern, CDP reads the pattern first and the targets second (EXTSPEAK-008).
  function cutsText(cuts, ctx) {
    const lines = cuts.map(t => t.toFixed(6)), m = ctx.mode, text = key => nums(ctx.module(key).text()).join(' ');
    if ([9, 12, 15, 18].includes(m)) lines.push('#', text('pattern'));
    if (TARGET.includes(m)) lines.push('#', text('targets'));
    return lines.join('\n') + '\n';
  }
  function check({n, T, seg, state, mode, ctx}) {
    const files = ctx.bank.length;
    if (files < 2) return 'EXTSPEAK needs at least two input files: infile0 (the syllables to change) and one or more files of new syllables. Load them together.';
    // EXTSPEAK-009: the permuted modes loop forever with only one file of new syllables.
    if ([2, 5, 8, 11, 14, 17].includes(mode) && files < 3) return 'The permuted modes (2, 5, 8, 11, 14, 17) need at least two files of new syllables (three input files in all). With one, CDP never finishes. Load another file, or use the “in turn” mode.';
    if (ctx.slot !== 0 && ctx.source && infile0(ctx).rate !== ctx.source.rate) return 'All input files must share the sample rate.';
    if (ENV.includes(mode) && n === 0) return 'No syllable boundaries found in infile0. Try a smaller window (wsize).';
    if (CUTS.includes(mode) && !seg.trofs.length) return 'Place the cut times on infile0 (bank slot 1): click to add, Shift-click to remove.';
    // check_extspeak_param_validity_and_consistency: every syllable must exceed two splices.
    let last = 0;
    for (let i = 0; i <= n; i++) {
      if (T[i] - last < seg.minseg) return 'Syllable ' + (i + 1) + ' is too short for two splices (' + 2 * state.splice + ' ms). CDP stops with “syllab too short”. Move the cuts apart or shorten the splice.';
      last = T[i] - seg.gp;
    }
    if (n <= 1) return 'CDP needs at least three syllables in infile0 (found ' + (n + 1) + ').';
    if (WITH_OFFSET.includes(mode) && state.offset >= n - 2) return 'Offset (' + state.offset + ') must be smaller than the number of syllables minus 3 (' + (n - 2) + ').';
    if ([1, 4, 7, 10].includes(mode) && state.rand && files < 3) return 'Random selection (-r) needs at least two files of new syllables.';
    if (PATTERN.includes(mode)) {
      const p = nums(ctx.module('pattern').text());
      if (!p.length) return 'Enter a pattern: file numbers 1 to ' + (files - 1) + ', for example “1 2 1”.';
      if (p.some(v => !/^\d+$/.test(v) || +v < 1 || +v > files - 1)) return 'Pattern values must be file numbers from 1 to ' + (files - 1) + ' (infile1 to infile' + (files - 1) + ').';
    }
    if (TARGET.includes(mode)) {
      const t = nums(ctx.module('targets').text());
      if (!t.length) return 'Enter the syllables to target: numbers from 1 to ' + (n + 1) + ', or -1 for the last one.';
      if (t.some(v => !/^-?\d+$/.test(v) || !(+v === -1 || (+v >= 1 && +v <= n + 1)))) return 'Target syllables must be numbers from 1 to ' + (n + 1) + ', or -1 for the last syllable.';
    }
    return '';
  }
  // Text for each mode: its parameters and what the new syllables do.
  const MODE_TEXT = m => {
    const params = (TARGET.includes(m) ? '' : 'offset, N, ') + 'gain' + (SEEDED.includes(m) ? ', seed' : '') + (PATTERN.includes(m) ? ', pattern' : '') + (TARGET.includes(m) ? ', targets' : '');
    const what = MIX.includes(m) ? 'New syllables are mixed into ' : 'New syllables replace ';
    return [params, what + where(m) + ' of infile0, taken from the other files in ' + order(m) + '.'];
  };

  CDP.process({
    key: 'extspeak', program: 'extspeak', argv0: 'extspeak', title: 'EXTSPEAK', processId: 'cdp.extspeak.extspeak',
    manual: 'extspeak', manualLabel: 'CDP usage text', engine: ['extspeak'], output: '', input: 'bank', dataPanel: true,   // output: no -f (EXTSPEAK-007)
    paths: {cdp: 'Outside the CDP manuals › GENERATORS › EXTSPEAK', soundshaper: 'not in Soundshaper', command: 'extspeak extspeak'},
    intro: 'Replace, or mix into, syllables of infile0 (bank slot 1) with syllables taken whole from the other files (slots 2 onwards, one syllable per file). Modes 1–6 find the syllables of infile0 from its envelope, as ENVSPEAK does; modes 7–18 use cuts you place on infile0; modes 13–18 change only the syllables you name.',
    modes: MODES,
    timeline: {desc: 'Curve span', unit: 's', range: [.01, 32767], init: 4, snap: true, label: () => 'Curve span (s, infile0 time)'},
    params: [
      {id: 'wsize', native: 'wsize', type: 'integer', desc: 'Envelope window', unit: 'ms', range: [5, 1000], init: 50, modes: ENV},
      {id: 'splice', native: 'splice', type: 'integer', desc: 'Splice', unit: 'ms', range: [2, 100], init: 15, common: 'splice'},
      {id: 'offset', native: 'offset', type: 'integer', desc: 'Syllables left unchanged at the start', range: [0, 100], init: 0, modes: WITH_OFFSET},
      {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 64], note: '0 = different each run', init: 1, modes: SEEDED, common: 'seed'},
      {id: 'transpose', flag: '-t', type: 'switch', desc: 'Resize by transposing (default: cut or pad with silence)'},
      {id: 'env', flag: '-e', type: 'switch', desc: 'Follow the level of each original syllable'},
      {id: 'keep', flag: '-k', type: 'switch', desc: 'N counts the original syllables kept, not the new ones', modes: flagModes('k')},
      {id: 'inject', flag: '-i', type: 'switch', desc: 'Insert new syllables between the originals', modes: flagModes('i')},
      {id: 'orig', flag: '-o', type: 'switch', desc: 'Keep the new syllables at their own length', modes: flagModes('o')},
      {id: 'rand', flag: '-r', type: 'switch', desc: 'Choose each new syllable at random', modes: flagModes('r')},
      {id: 'N', native: 'N', type: 'curve', desc: 'New syllables per original (with -k: originals per new one)', range: [0, 100], init: 1, integer: true, modes: WITH_OFFSET, view: [0, 8]},
      {id: 'gain', native: 'gain', type: 'curve', desc: 'Gain of the new syllables', unit: 'dB', range: [-96, 0], init: 0, view: [-36, 0]}
    ],
    modules: [
      {use: 'syllables', kind: m => m <= 6 ? 'env' : 'cut', cutMode: m => m + 6, check, modeText: MODE_TEXT, cutsText, source: infile0,
        offset: ctx => WITH_OFFSET.includes(ctx.mode) ? ctx.state.offset : 0,
        readTime: (i, b, n) => i === 0 ? 0 : i === n - 1 ? b[n] : b[i + 1] + (b[i + 1] - b[i]) / 2},   // EXTSPEAK-002
      {use: 'textFile', key: 'pattern', file: '/pattern.txt', modes: PATTERN, rows: 2, init: '1 2 1\n',
        label: 'Pattern (pattern: the order of the new-syllable files, 1 = infile1 …, repeated). Modes 9, 12, 15 and 18 write it into the cut file after a “#” line.'},
      {use: 'textFile', key: 'targets', file: '/targets.txt', modes: TARGET, rows: 2, init: '2 4\n',
        label: 'Syllables to target (numbers counted from 1 in infile0, -1 = the last). Written into the cut file after a “#” line.'}
    ],
    argv: m => {
      const flags = [...FLAGS[m]].map(c => ({t: 'transpose', e: 'env', k: 'keep', i: 'inject', o: 'orig', r: 'rand'})[c]);
      if (m <= 6) return [...(PATTERN.includes(m) ? ['@module:pattern'] : []), 'wsize', 'splice', 'offset', 'N', 'gain', ...(SEEDED.includes(m) ? ['seed'] : []), ...flags];
      if (m <= 12) return ['@module:syllables', 'splice', 'offset', 'N', 'gain', ...(SEEDED.includes(m) ? ['seed'] : []), ...flags];
      return ['@module:syllables', 'splice', 'gain', ...(SEEDED.includes(m) ? ['seed'] : []), ...flags];
    },
    notes: [
      {id: 'EXTSPEAK-001', text: 'Build. CDP8 has the source (dev/standnew/extspeak.c) but its build line is commented out (“waiting for code fix from TW”), and Release 8 does not install it. This page runs extspeak.wasm, compiled from that source against the cdp-wasm 0.7.0 core. A later fix by the author may change the results.'},
      {id: 'EXTSPEAK-002', text: 'N and gain are read once per syllable, at the end of the syllable plus half its length (inside the next syllable): get_syllable_time adds half the length to the end time instead of the start. The first syllable is read at 0 and the last at the end of the file. The bars in each lane show the value each syllable receives.'},
      {id: 'EXTSPEAK-003', text: 'The usage groups the modes as “1-3,6-9 replace, 4-6,10-12 mix, 12-15 replace specified, 16-18 mix specified”. The program works as listed on this page: 1–3 and 7–9 replace (or inject), 4–6 and 10–12 mix, 13–15 replace and 16–18 mix into the targeted syllables.'},
      {id: 'EXTSPEAK-004', text: 'Seed 0 seeds the random generator from the clock, so each render differs. Any other seed repeats the same choices.'},
      {id: 'EXTSPEAK-005', text: 'When new syllables are injected (-i) the program turns off -t and -e and sets -o, with a warning. -o with -t also warns that -t has no effect.'},
      {id: 'EXTSPEAK-006', text: 'Syllables of infile0 are found as in ENVSPEAK (the same routine). Each file of new syllables is used whole as one syllable. All files must share the sample rate and channel count.'},
      {id: 'EXTSPEAK-007', text: 'With three or more input files CDP does not accept the -f (32-bit float) prefix on the output name: it takes the last input file for the output and stops with “Cannot open output file”. The page writes 16-bit output.'},
      {id: 'EXTSPEAK-008', text: 'Modes 15 and 18 (cuts, targets and pattern in one file): the usage text gives the order cut times, “#”, targets, “#”, pattern, but CDP reads the data after the first “#” as the pattern and after the second as the targets. The page writes the order CDP reads: cut times, “#”, pattern, “#”, targets.'},
      {id: 'EXTSPEAK-009', text: 'Permuted modes (2, 5, 8, 11, 14, 17) with only one file of new syllables: after each permutation CDP draws new ones until the first syllable differs from the last one used. With one syllable they are always the same, so the program never ends (checked with cdp-wasm: mode 11 with two input files ran until stopped; with three it finished). The page asks for at least three input files in these modes.'}
    ]
  });
})();
