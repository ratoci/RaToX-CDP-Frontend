// DISTORT pages · which engine runs each DISTORT-family program, and settings shared by the DISTORT pages.
// Every DISTORT page takes its program, argv0 and engine from DISTORT_CMD, so a corrected kernel (a fixed cdp-wasm
// build, or a DISTORT program compiled to WebAssembly from patched source) can replace CDP's in this one place.
// A replacement must accept the same command lines (distort <process> [mode] infile outfile …). Its engine script
// (cdp-lib/engines/<name>.js) must be loaded by the thin pages in place of the current one, and the render tests
// (tests/render.js) must then be run against it.
window.DISTORT_KERNEL = {
  name: 'CDP8 DISTORT programs (cdp-wasm 0.7.0)',
  // program → engine side modules. All of them ship in npm cdp-wasm 0.7.0 except where noted.
  engines: {distort: ['distort'], clip: ['clip'], quirk: ['quirk'], distcut: ['distcut'], distmark: ['distmark'],
    distmore: ['distmore'], distortt: ['distortt'], distrep: ['distrep'], distshift: ['distshift'], scramble: ['scramble'],
    splinter: ['splinter'],
    // DISTWARP is in the CDP8 source but not built by CDP8 or cdp-wasm: engine compiled for this project (tools/build-engines.md).
    distwarp: ['distwarp']}
};
window.DISTORT_CMD = (program, argv0) => ({program, argv0, engine: window.DISTORT_KERNEL.engines[program] || [program]});

// Shared parts of the DISTORT definitions.
window.DISTORT_COMMON = {
  // CDP: "DISTORT PROCESSES WORK ONLY ON mono FILES." The engine stops with an error for other files; the page says so first.
  mono: (_s, ctx) => ctx.source && ctx.source.channels !== 1 ? 'This process works only on mono files.' : '',
  // -s skipcycles: a fixed whole number of wavecycles left out at the start (the output starts after them).
  skip: (extra = {}) => ({id: 'skip', native: 'skipcycles', flag: '-s', type: 'integer', desc: 'Wavecycles to skip at the start',
    range: [0, 32767], note: 'left out of the output', init: 0, omitWhen: s => s.skip === 0, ...extra}),
  // A wavecycle count read from a breakpoint file at source time (rounded to a whole number by CDP).
  count: (id, native, desc, lo, hi, init, extra = {}) => ({id, native, type: 'curve', integer: true, desc, range: [lo, hi], init,
    view: [lo, Math.min(hi, Math.max(lo + 8, init * 4))], ...extra}),
  paths: (name, command) => ({cdp: 'Time domain › DISTORT › ' + name, soundshaper: 'not yet verified', command}),
  // The time-varying parameters of the waveset processes are read at the time in the source where each wavecycle starts.
  timeline: {sourceClock: true},
  note: (id, text) => ({id, text})
};
