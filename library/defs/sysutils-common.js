// SYSUTILS pages · the text programs of the SYSUTILS chapter (COLUMNS, GETCOL, PUTCOL, VECTORS, ASCIIGET).
// Every page takes its program and engine from SYSUTILS_CMD, so a corrected kernel can replace CDP's here.
// These programs leave their output file open when main() returns. A native exit flushes it; in the browser the
// engine stays alive, so the text never reaches the file (SYSUTILS-001). The page's own job (flushedText) closes the
// engine's streams (FS.quit) before it reads the file, as the HOUSEKEEP pages do for SORT.
window.SYSUTILS_KERNEL = {
  name: 'CDP8 SYSUTILS text programs (cdp-wasm 0.7.0)',
  engines: {columns: ['columns'], getcol: ['getcol'], putcol: ['putcol'], vectors: ['vectors'], asciiget: ['asciiget']}
};
window.SYSUTILS_CMD = program => ({program, argv0: '', engine: window.SYSUTILS_KERNEL.engines[program] || [program]});

window.SYSUTILS = (() => {
  const paths = (name, command) => ({cdp: 'Time domain › SYSUTILS › ' + name, command});
  const note = (id, text) => ({id, text});
  // Worker job: one CDP run, streams flushed, then the output file (data.out) or, with no output file, what CDP printed.
  function workerCode(CUSTOM) {
    // Worker: runs a program that never closes its output file, flushes it and returns the text (SYSUTILS-001).
    CUSTOM.flushedText = async (data, _run, stdout) => {
      if (!coreModule) coreModule = await WebAssembly.compile(Uint8Array.from(atob(data.core), c => c.charCodeAt(0)));
      const printed = [];
      const engine = await createCDPCore({
        noInitialRun: true,
        instantiateWasm(imports, done) { done(new WebAssembly.Instance(coreModule, imports), coreModule); return {}; },
        dynamicLibraries: Object.keys(data.side),
        locateFile: name => 'data:application/wasm;base64,' + data.side[name.split('/').pop()],
        print: line => { stdout.push(String(line)); printed.push(String(line)); },
        printErr: line => { stdout.push(String(line)); printed.push(String(line)); }
      });
      for (const [name, bytes] of Object.entries(data.tables || {})) engine.FS.writeFile(name, bytes);
      let code;
      try { code = engine.callMain(data.argv.slice()) ?? 0; } catch (error) { if (typeof error?.status !== 'number') throw error; code = error.status; }
      engine.FS.quit();
      if (code !== (data.successCode ?? 0)) throw Error(printed.join('\n') || 'CDP exit ' + code);
      if (data.out) {
        let bytes;
        try { bytes = engine.FS.readFile(data.out); } catch (e) { throw Error(printed.join('\n') || 'CDP wrote no output file.'); }
        // An empty file with printed lines: the operation reports instead of writing (VECTORS -C).
        if (!bytes.length && printed.length) bytes = new TextEncoder().encode(printed.join('\n') + '\n');
        return {outs: [{name: data.name, bytes}]};
      }
      return {outs: [{name: data.name, bytes: new TextEncoder().encode(printed.join('\n') + '\n')}]};
    };
  }
  // Module: replaces the plain run with the flushedText job. opts: {name (download name), out ('/out.txt', or null when
  // the result is printed), successCode}.
  CDP.modules.flushedText = (ctx, opts = {}) => ({
    // The render job for the worker function above.
    renderJob() {
      const {argv, tables} = ctx.command();
      return {message: {custom: 'flushedText', argv, tables, out: opts.out === undefined ? '/out.txt' : opts.out, name: opts.name || 'out.txt', successCode: opts.successCode},
        commandText: ctx.program() + ' ' + argv.join(' '), tables};
    }
  });
  // A text input file of the command (textFile module). Lines of numbers are checked when `numbers` is set.
  function input(key, file, label, init, extra = {}) {
    return {use: 'textFile', key, file, rows: 6, label, init, loadFromPanel: true,
      check: extra.check || (t => t.trim() ? '' : key + ': enter some text.'), ...extra};
  }
  // Registers one SYSUTILS page.
  function define(key, def) {
    const program = def.program || key;
    CDP.process({key, ...SYSUTILS_CMD(program), title: key.toUpperCase(), processId: 'cdp.sysutils.' + key, manual: key,
      input: 'none', textResult: true, dataPanel: true, workerCode, paths: paths(key.toUpperCase(), program), ...def,
      modules: [...def.modules, {use: 'flushedText', name: def.resultName || key + '.txt', out: def.printed ? null : '/out.txt', successCode: def.successCode},
        {use: 'textResult', name: def.resultName || key + '.txt'}]});
  }
  const NOTES = [note('SYSUTILS-001', 'Engine. The program leaves its output file open when it ends. Natively the system closes it; in cdp-wasm 0.7.0 the file stays empty (a direct cdp-wasm run writes 0 bytes). The page closes the engine’s files before reading the result, so it shows what CDP wrote.')];
  return {paths, note, input, define, NOTES, workerCode};
})();
