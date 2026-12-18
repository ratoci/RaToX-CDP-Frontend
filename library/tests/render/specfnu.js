const path = require('path');
// SPECFNU-001: the text modes trap after CDP has written the file (double fclose), so cdp.run() cannot return it. The direct
// reference run loads cdp-wasm 0.7.0 itself, runs the same argv, and reads the file after the trap.
async function directText(_cdp, inputs, argv) {
  const dir = path.join(__dirname, '..', '..', '..', 'node_modules', 'cdp-wasm', 'wasm') + '/';
  const {default: createCDPCore} = await import(dir + 'cdp-core.js');
  const out = [];
  const M = await createCDPCore({noInitialRun: true, dynamicLibraries: ['specfnu.wasm'], locateFile: n => dir + n.split('/').pop(), print: l => out.push(l), printErr: l => out.push(l)});
  for (const [name, bytes] of Object.entries(inputs)) M.FS.writeFile(name, bytes);
  try { M.callMain(argv.slice()); } catch (e) { if (!/INFO: (Writing output|Extracting loudness contour)/.test(out.join('\n'))) throw e; }
  return new TextDecoder().decode(M.FS.readFile(argv.find(a => a.endsWith('/out.txt'))));
}

module.exports = {
  directText,
  program: 'specfnu', wav: 'vox01.wav', analysisSource: {flags: ['-c512']}, dataPanel: true,
  binaryModes: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 23], textModes: [7, 21, 22],
  list: [
    {name: 'mode 1 narrow with breakpoint factor', mode: 1, automation: {narrow: {curve: true, points: [[0, 2], [1, 4]]}}},
    {name: 'mode 2 squeeze around formant', mode: 2},
    {name: 'mode 3 invert', mode: 3},
    {name: 'mode 4 rotate', mode: 4},
    {name: 'mode 5 negative', mode: 5},
    {name: 'mode 6 suppress first formant', mode: 6},
    {name: 'mode 7 filter text through the SPECFNU-001 fault layer', mode: 7},
    {name: 'mode 8 relative formant movement', mode: 8, automation: {mov1: {value: 100}}},
    {name: 'mode 9 absolute formant frequencies', mode: 9},
    {name: 'mode 10 arpeggiate', mode: 10},
    {name: 'mode 11 octave shift', mode: 11},
    {name: 'mode 12 transpose', mode: 12},
    {name: 'mode 13 shift partial frequency', mode: 13},
    {name: 'mode 14 respace', mode: 14},
    {name: 'mode 15 invert pitch', mode: 15},
    {name: 'mode 16 exaggerate pitch range', mode: 16},
    {name: 'mode 17 harmonic field quantisation', mode: 17},
    {name: 'mode 18 randomise pitch', mode: 18, random: true},
    {name: 'mode 19 randomise partials', mode: 19, random: true},
    {name: 'mode 20 native pseudowave has no audio frames', mode: 20, renderError: 'zero audio frames'},
    {name: 'mode 21 peaks and troughs through the SPECFNU-001 fault layer', mode: 21},
    {name: 'mode 22 syllable troughs through the SPECFNU-001 fault layer', mode: 22},
    {name: 'mode 23 sinusoidal formants', mode: 23},
    {name: 'harmonic set data pasted into editor', mode: 17, paste: {path: '/pitchfield.txt', text: '#HS\n57 60 64 67\n', edit: true}, tables: {'/pitchfield.txt': '#HS\n57 60 64 67\n'}},
    {name: 'timed harmonic field', mode: 17, preset: {pitchfield: '#THF\n0 60 64 67\n0.5 61 65 68\n'}},
    {name: 'scale data', mode: 17, preset: {pitchfield: '#SCALE\n19 60\n'}},
    {name: 'pseudo-octave data', mode: 17, preset: {pitchfield: '#ELACS\n13 7 60\n'}},
    {name: 'pitch-field pasted for render still validated', mode: 17, paste: {path: '/pitchfield.txt', text: '#HS\n128\n'}, problem: /MIDI 0–127/},
    {name: 'small analysis native formant error', mode: 1, analysisSource: {flags: ['-c128']}, renderError: 'Formant array too small'},
    {name: 'missing marker', mode: 17, preset: {pitchfield: '60 64 67'}, problem: /valid pitch-field marker/},
    {name: 'incorrect marker position', mode: 17, preset: {pitchfield: '60\n#HS\n60'}, problem: /marker must precede/},
    {name: 'invalid MIDI pitch', mode: 17, preset: {pitchfield: '#HS\n128'}, problem: /MIDI 0–127/},
    {name: 'timed harmonic field mismatched widths', mode: 17, preset: {pitchfield: '#THF\n0 60 62\n1 61'}, problem: /equal-length/},
    {name: 'timed harmonic field starts late', mode: 17, preset: {pitchfield: '#THF\n1 60 62\n2 61 64'}, problem: /start at zero/},
    {name: 'too many scale data values', mode: 17, preset: {pitchfield: '#SCALE\n12 60 64'}, problem: /Scale requires/},
    {name: 'pseudo-octave too small', mode: 17, preset: {pitchfield: '#ELACS\n2 12 60'}, problem: /Pseudo-octave size/},
    {name: 'too many scale divisions', mode: 17, preset: {pitchfield: '#SCALE\n101 60'}, problem: /Scale division/},
    {name: 'reference pitch out of range', mode: 17, preset: {pitchfield: '#SCALE\n12 128'}, problem: /Reference pitch/},
    {name: 'invalid filter time order', mode: 7, preset: {filterdata: '1 0\n#HF\n60 64'}, problem: /segmentation times/},
    {name: 'invalid interval map', mode: 15, preset: {map: '1 -97'}, problem: /Mapping requires/},
    {name: 'invalid suppression digits', mode: 1, parameters: {off: 11}, problem: /distinct digits/},
    {name: 'both harmonic exclusions', mode: 1, parameters: {exclude: true, kill: true}, problem: /zero signal/},
    {name: 'both amplitude options', mode: 7, parameters: {keepAmplitude: true, inverseAmplitude: true}, problem: /amplitudes and their inverses/},
    {name: 'both arpeggiation directions', mode: 10, parameters: {down: true, cycle: true}, problem: /downwards and cyclically/},
    {name: 'reverse frequency bounds', mode: 12, parameters: {locut: 2000, hicut: 1000}, problem: /Low frequency cutoff/},
    {name: 'reverse pitch bounds', mode: 17, parameters: {lopch: 90, hipch: 70}, problem: /Minimum pitch/},
    {name: 'zero pitch random range', mode: 18, automation: {range: {value: 0}}, problem: /range is zero/},
    {name: 'rate beyond analysis frame rate', mode: 4, analysisSource: {flags: ['-c2048', '-o1']}, automation: {rspeed: {value: 300}}, problem: /Rate too high/},
    {name: 'mean pitch invalid as breakpoint pivot', mode: 15, automation: {about: {curve: true, points: [[0, 0], [1, 60]]}}, problem: /fixed value/}
  ]
};
