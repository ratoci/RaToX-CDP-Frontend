// RTX Ceracu: the original page has no preset()/command() functions. apply sets its fields and stream rows,
// then builds the preset the way its Save preset button does. "command" is the settings object the engine
// receives; with --render both pages render in their own worker and the WAVs are compared byte for byte.
const n = (count, o = {}) => ({count, lo: 0, hi: 0, filter: 'off', low: 100, high: 3000, ...o});
const old = {
  apply: `const $ = id => document.getElementById(id);
    for (const [k, v] of Object.entries(sc.set || {})) $(k).value = v;
    if (sc.rows) rows = JSON.parse(JSON.stringify(sc.rows));
    fields(); changed();
    return JSON.parse(JSON.stringify({process: processId, version: 1, name: $('presetName').value, reference, parameters: settings()}));`,
  problem: `return document.getElementById('validation').textContent;`,
  command: `return {argv: [processId, JSON.stringify(settings())], tables: {}};`,
  result: 'result',
  // Error cases: set the same values on the new page's controls (a preset with them would not load in either page).
  applyNew: `const $ = id => document.getElementById(id), map = {ring: '0', linear: '1', random: '2'};
    for (const [k, v] of Object.entries(sc.set || {})) { const e = $('f-' + k); e.value = k === 'layout' ? map[v] : v; e.dispatchEvent(new Event('input')); }
    if (sc.rows) CDP.page.module('ceracu').setRows(sc.rows);`
};
const ids = {fast: 'f-fast', cycles: 'f-cycles', channels: 'f-channels', layout: 'f-layout', seed: 'f-seed'};
module.exports = {
  wavs: ['mono-a.wav'], old, n,
  controlIds: ids, controlValues: {layout: {ring: '0', linear: '1', random: '2'}},
  cases: [
    {name: 'defaults'},
    {name: 'line, 4 channels, 2 cycles, seed 5', set: {layout: 'linear', channels: 4, cycles: 2, seed: 5}},
    {name: 'random speakers, 6 channels, four streams', set: {layout: 'random', channels: 6, seed: 991}, rows: [n(2, {lo: -7, hi: 7}), n(3, {filter: 'LP', low: 300, high: 4000}), n(5, {lo: 3, hi: 12, filter: 'HP', low: 500, high: 5000}), n(7)]},
    {name: 'fastest interval 0 (source length), mono output', set: {fast: 0, channels: 1}},
    {name: 'ring, 5 channels, short interval, 3 cycles', set: {fast: .15, channels: 5, cycles: 3}, rows: [n(4), n(6, {lo: -2, hi: 2}), n(9, {filter: 'HP', low: 2000, high: 8000})]},
    {name: 'one stream (error)', rows: [n(3)], direct: true},
    {name: 'repeated count (error)', rows: [n(3), n(3)], direct: true},
    {name: 'pitch bounds reversed (error)', rows: [n(3), n(4, {lo: 5, hi: 2})], direct: true},
    {name: 'cutoff above half the sample rate (error)', rows: [n(3), n(4, {filter: 'LP', low: 100, high: 40000})], direct: true},
    {name: 'blank interval (error)', set: {fast: ''}, direct: true},
    {name: 'too many attacks (error)', set: {cycles: 1024}, direct: true},
    {name: 'seed out of range (error)', set: {seed: -1}, direct: true}
  ]
};
