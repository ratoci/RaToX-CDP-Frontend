// SYNFILT page · which engine runs CDP SYNFILT.
// The page takes its program and engine from SYNFILT_KERNEL, so another SYNFILT build can replace this one in this
// one place. A replacement must accept the same command lines (synfilt synfilt <mode> outfile …), its engine script
// (cdp-lib/engines/<name>.js) must be loaded by Synfilt.html, and tests/render.js Synfilt must then be run against it.
//
// Current kernel: synfilt.wasm from npm cdp-wasm 0.8.0, built from cdp-wasm-suite/CDP8 fc20fa4. That source is CDP8
// with Oliver Larkin's SYNFILT fixes (PR #1, branch fix/synfilt: 4556907, 8294a4c; e032f0f fixes is_dB in the core).
// CDP Release 8 and ComposersDesktop/CDP8 have the unfixed program; the desktop executable in cdpr8 is that one.
// The fixes change the rendered sound only where the original was faulty (SYNFILT-005, SYNFILT-006): see the notes.
window.SYNFILT_KERNEL = {
  program: 'synfilt', engine: ['synfilt'],
  name: 'SYNFILT with Oliver Larkin’s fixes (cdp-wasm 0.8.0)',
  fixed: ['SYNFILT-005', 'SYNFILT-006']
};
