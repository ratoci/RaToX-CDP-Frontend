// FILTER pages · which engine runs the CDP filter processes.
// Every FILTER page takes its program, argv0 and engine from FILTER_CMD, so a corrected filter kernel (a fixed
// cdp-wasm build, or another filter executable compiled to WebAssembly) can replace CDP's in this one place.
// A replacement must accept the same command lines (filter <process> <mode> infile outfile …). Its engine script
// (cdp-lib/engines/<name>.js) must be loaded by the thin pages in place of engines/filter.js, and the
// equivalence tests (tests/render.js) must then be run against it.
window.FILTER_KERNEL = {program: 'filter', engine: ['filter'], name: 'CDP8 filter (cdp-wasm 0.7.0)'};
window.FILTER_CMD = argv0 => ({program: window.FILTER_KERNEL.program, argv0, engine: window.FILTER_KERNEL.engine});
