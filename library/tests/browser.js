// The browser for every test: one place to launch it.
//
// Why not plain chromium.launch()? Playwright's default "headless shell" build crashes the whole tab on Linux when
// a WebAssembly program reads or writes outside its memory (a CDP fault such as STRANGE-005 or FTURANAL-001):
// the shell has no handler for the guard-page signal that V8 uses to turn that into the normal
// "memory access out of bounds" error. Real browsers (Chrome, Safari, Firefox) and Node report the error, so the
// tests should see what a user sees.
//
// 1. Use the full Chromium build in headless mode (Playwright channel "chromium"), which handles the trap.
// 2. If that build is not installed, use the headless shell with V8's explicit bounds checks
//    (--wasm-enforce-bounds-checks): same results, the trap becomes the normal error, wasm runs a little slower.
const {chromium} = require('playwright');
const BOUNDS = '--js-flags=--wasm-enforce-bounds-checks';
async function launch(opts = {}) {
  try { return await chromium.launch({...opts, channel: 'chromium'}); }
  catch (e) {
    if (!/Executable doesn't exist|not found|install/i.test(e.message)) throw e;
    return chromium.launch({...opts, args: [...(opts.args || []), BOUNDS]});
  }
}
module.exports = {launch};
