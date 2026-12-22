// Render scenarios for GENERATORS EXTSPEAK (tests/render.js). Three inputs: infile0 (gaps.wav, the syllables to change)
// and two files of new syllables. The engine (extspeak.wasm) is built for this page from CDP8 source.
const cuts = [0.38, 0.76, 1.14, 1.52];
module.exports = {
  program: 'extspeak', extraEngines: ['extspeak'], wavs: ['gaps.wav', 'mono-a.wav', 'mono-b.wav'],
  list: [
    {name: 'mode 1 envelope, in turn', mode: 1},
    {name: 'mode 3 envelope, pattern', mode: 3, preset: {pattern: '2 1 1'}},
    {name: 'mode 4 mix, at random (seeded)', mode: 4, parameters: {rand: true, seed: 7}},
    {name: 'mode 9 cuts, pattern', mode: 9, preset: {markers: cuts, pattern: '2 1'}},
    {name: 'mode 15 cuts, targets, pattern (EXTSPEAK-008 order)', mode: 15, preset: {markers: cuts, targets: '1 3 -1', pattern: '2'},
      tables: {'/cuts.txt': '0.380000\n0.760000\n1.140000\n1.520000\n#\n2\n#\n1 3 -1\n'}},
    {name: 'mode 18 mix into targets, pattern', mode: 18, preset: {markers: cuts, targets: '2 4', pattern: '2 1'}},
    {name: 'permuted mode with one file of new syllables (EXTSPEAK-009)', mode: 11, wavs: ['gaps.wav', 'mono-a.wav'], preset: {markers: cuts}, problem: /With one, CDP never finishes/},
    {name: 'mode 11 permuted, three files', mode: 11, preset: {markers: cuts}},
    {name: 'one input file only', mode: 1, wavs: ['gaps.wav'], problem: /at least two input files/}
  ]
};
