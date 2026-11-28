// Render scenarios for GENERATORS LOGISTIC (tests/render.js). The engine (logistic.wasm) is built for this page from
// CDP8 source and is not in cdp-wasm 0.7.0, so the direct run uses a copy of the package with it added.
module.exports = {
  program: 'logistic', generator: true, extraEngines: ['logistic'], textSet: true, textSetFirst: 1,
  list: [
    {name: 'R 3.2, four files (cycle of two values)', parameters: {r: 3.2, count: 4}, fileCount: 4},
    {name: 'R 3.9 chaotic, 2 s limit', parameters: {r: 3.9, limit: 2, count: 2}, fileCount: 2},
    {name: 'R range 2.8 to 3.5, three files', parameters: {rMode: 1, rlo: 2.8, rhi: 3.5, count: 3}, fileCount: 3,
      tables: {'/r.txt': '2.8 3.5\n'}},
    {name: 'time-step range with randomisation', parameters: {tMode: 1, steplo: .05, stephi: .2, timerand: .3, count: 2}, fileCount: 2},
    {name: 'pitch range under a semitone', parameters: {pmin: 60, pmax: 60.5}, problem: 'The MIDI pitch range must be at least one semitone.'}
  ]
};
