// MODIFY pages · which engine runs each MODIFY-family program, and settings shared by the MODIFY pages.
// Every MODIFY page takes its program, argv0 and engine from MODIFY_CMD, so a corrected kernel (a fixed cdp-wasm build,
// or a program compiled to WebAssembly from patched source) can replace CDP's in this one place. A replacement must
// accept the same command lines. Its engine script (cdp-lib/engines/<name>.js) must be loaded by the thin pages in place
// of the current one, and the render tests (tests/render.js) must then be run against it.
window.MODIFY_KERNEL = {
  name: 'CDP8 MODIFY programs (cdp-wasm 0.7.0)',
  // program → engine side modules (all in npm cdp-wasm 0.7.0).
  engines: {modify: ['modify'], newdelay: ['newdelay'], phase: ['phase'], verges: ['verges'], dshift: ['dshift']}
};
window.MODIFY_CMD = (program, argv0) => ({program, argv0, engine: window.MODIFY_KERNEL.engines[program] || [program]});

window.MODIFY_COMMON = {
  paths: (name, command) => ({cdp: 'Time domain › MODIFY › ' + name, soundshaper: 'not yet verified', command}),
  // Breakpoint times of the MODIFY processes are times in the source.
  timeline: {sourceClock: true},
  mono: (_s, c) => c.source && c.source.channels !== 1 ? 'This mode works only on mono files.' : '',
  stereo: (_s, c) => c.source && c.source.channels !== 2 ? 'This mode works only on stereo files.' : '',
  // CDP's FLTERR (1e-6 relative tolerance in many range checks).
  FLTERR: 0.000002,
  // prescale: CDP accepts 1/32767 to 2 for SPACE and SCALEDPAN (default 0.7).
  prescale: (extra = {}) => ({id: 'prescale', native: 'prescale', flag: '-p', type: 'number', desc: 'Input level before panning',
    range: [1 / 32767, 2], rangeText: '1/32767–2', init: .7, ...extra}),
  // The pan position lane of SPACE 1 and SCALEDPAN: −1 = left, 1 = right; beyond ±1 (to ±256) the sound sits beyond a speaker.
  pan: (extra = {}) => ({id: 'pan', native: 'pan', type: 'curve', desc: 'Pan position', range: [-256, 256],
    rangeText: '−256 to 256, −1 = left speaker, 1 = right speaker', init: 0, view: [-1.5, 1.5], ...extra}),
  note: (id, text) => ({id, text}),
  // “Open in …” buttons for a pan file (SPACE 3, SPACEFORM).
  panOpen: [{label: 'Open in SPACE (mode 1, PAN)', page: 'Space.html', file: '/pan.txt', mode: 1, type: 'breakpoints'},
    {label: 'Open in SCALEDPAN', page: 'Scaledpan.html', file: '/pan.txt', type: 'breakpoints'},
    {label: 'Open in DSHIFT', page: 'Dshift.html', file: '/pan.txt', type: 'breakpoints', sound: false}]
};
