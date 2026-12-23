// HOUSEKEEP's utility commands stage named files in a private Worker filesystem.
(() => {
  const {el, $, download, parseWave} = CDP.util;
  const reserved = new Set(['dev', 'home', 'proc', 'tmp']);
  const safeName = name => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(name) && !reserved.has(name);
  const waveName = name => /\.wav$/i.test(name);
  const escapePattern = name => name.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');

  // MODULE: file assets. Files of any type for the processes that work on names and lists.
  CDP.modules.housekeepAssets = (ctx, opts) => {
    let entries = [], select, list, input, firstName, message, request = 0;
    const taken = new Set(opts.reserved || []);
    const valid = name => safeName(name) && !taken.has(name);
    // A safe and unique file name for the engine.
    function assignName(original, names) {
      let name = original.replace(/[^A-Za-z0-9_.-]/g, '_');
      if (!valid(name)) name = 'file_' + name;
      const dot = name.lastIndexOf('.'), stem = dot < 1 ? name : name.slice(0, dot), suffix = dot < 1 ? '' : name.slice(dot);
      for (let index = 2; names.has(name) || !valid(name); index++) name = stem + '_' + index + suffix;
      return name;
    }
    function update() {
      select.textContent = typeof opts.label === 'function' ? opts.label(ctx.mode) : opts.label;
      list.replaceChildren(...entries.map((entry, i) => {
        const earlier = el('button', {text: 'Earlier', disabled: i === 0, 'aria-label': 'Move ' + entry.name + ' earlier',
          onclick: () => { [entries[i - 1], entries[i]] = [entries[i], entries[i - 1]]; changed(); }});
        const later = el('button', {text: 'Later', disabled: i === entries.length - 1, 'aria-label': 'Move ' + entry.name + ' later',
          onclick: () => { [entries[i + 1], entries[i]] = [entries[i], entries[i + 1]]; changed(); }});
        const name = el('input', {type: 'text', value: entry.name, 'aria-label': 'CDP name for ' + entry.original});
        // Renames a file, if the new name is valid and free.
        name.onchange = () => {
          const next = name.value.trim();
          if (next === entry.name) return;
          if (!valid(next) || entries.some(file => file.name === next)) {
            name.value = entry.name;
            message.textContent = 'Choose a unique filename using letters, digits, periods, hyphens or underscores.';
            return;
          }
          entry.name = next; changed();
        };
        const role = opts.role?.(i, ctx.mode);
        return el('li', {}, el('div', {class: 'controls'}, el('label', {}, 'CDP filename ', name), earlier, later,
          el('button', {text: 'Remove', 'aria-label': 'Remove ' + entry.name, onclick: () => { entries.splice(i, 1); changed(); }})),
          el('small', {text: entry.original + ' · ' + entry.bytes.length.toLocaleString() + ' bytes' + (role ? ' · ' + role : '')}));
      }));
    }
    function changed() { message.textContent = ''; update(); ctx.markChanged(); ctx.update(); }
    function mount(holder) {
      select = el('span');
      input = el('input', {type: 'file', id: 'housekeepInput', multiple: true, accept: opts.accept || '', 'aria-label': 'Load input files'});
      message = el('p', {class: 'subtle', role: 'status'});
      list = el('ol', {'aria-label': 'Ordered input files', id: 'housekeepInputList'});
      holder.append(el('div', {class: 'controls'}, el('label', {class: 'button'}, select, input), el('button', {text: 'Clear files',
        onclick: () => { request++; entries = []; changed(); }})), el('p', {class: 'subtle', text: opts.help || 'Files are staged in this order under the CDP filenames shown below.'}), message, list);
      if (opts.target) {
        firstName = el('input', {type: 'text', value: 'source.wav', id: 'housekeepTarget'});
        holder.append(el('label', {}, opts.target + ' ', firstName));
        firstName.oninput = () => { ctx.markChanged(); ctx.update(); };
      }
      // Loads files. A newer choice cancels an older one.
      input.onchange = async () => {
        const files = [...input.files]; input.value = '';
        const ticket = ++request;
        try {
          const bytes = await Promise.all(files.map(async file => new Uint8Array(await file.arrayBuffer())));
          if (request !== ticket) return;
          const names = new Set(entries.map(entry => entry.name));
          files.forEach((file, i) => {
            const name = assignName(file.name, names); names.add(name);
            entries.push({name, original: file.name, bytes: bytes[i]});
          });
          changed();
        } catch (error) { if (request === ticket) message.textContent = error.message; }
      };
      update();
    }
    return {
      mount, render: update,
      entries: () => entries,
      target: () => firstName?.value.trim() || '',
      ...(opts.target ? {
        save: () => ({target: firstName.value}),
        restore(doc) {
          if (typeof doc.target !== 'string') throw Error('Expected a base filename.');
          firstName.value = doc.target;
        }
      } : {})
    };
  };

  // Native process exit closes buffered streams. callMain stays alive in a
  // Worker, so SORT 1/2 need the same flush before the result files are read.
  function fileWorker(CUSTOM) {
    // Worker: runs a HOUSEKEEP command on a set of files and returns every file it leaves, not one fixed output.
    CUSTOM.housekeepFiles = async (data, _run, stdout) => {
      if (!coreModule) coreModule = await WebAssembly.compile(Uint8Array.from(atob(data.core), c => c.charCodeAt(0)));
      const engine = await createCDPCore({
        noInitialRun: true,
        instantiateWasm(imports, done) { done(new WebAssembly.Instance(coreModule, imports), coreModule); return {}; },
        dynamicLibraries: Object.keys(data.side),
        locateFile: name => 'data:application/wasm;base64,' + data.side[name.split('/').pop()],
        print: line => stdout.push(String(line)),
        printErr: line => stdout.push(String(line))
      });
      for (const [name, bytes] of Object.entries({...data.inputs, ...data.tables})) engine.FS.writeFile(name, bytes);
      const code = engine.callMain(data.argv.slice()) ?? 0;
      engine.FS.quit();
      if (code !== 0) throw Error(stdout.join('\n') || 'CDP exit ' + code);
      const pattern = data.pattern && new RegExp(data.pattern);
      const names = pattern ? engine.FS.readdir('/').filter(name => pattern.test(name) && !(name in data.inputs) && !(name in data.tables)) : [];
      if (names.length) return {outs: names.map(name => ({name, bytes: engine.FS.readFile(name)}))};
      if (!data.report) throw Error('CDP wrote no output file.');
      const message = stdout.join('\n').trim() || data.empty;
      return {outs: [{name: data.report, bytes: new TextEncoder().encode(message)}], logOnly: true};
    };
  }

  // MODULE: file job. Sends all loaded files to the worker function above.
  CDP.modules.housekeepFileJob = (ctx, opts) => ({
    // The render job: arguments, files and the pattern of the outputs to return.
    renderJob() {
      const {argv, tables} = ctx.command();
      const entries = ctx.module('housekeepAssets').entries();
      const pattern = typeof opts.pattern === 'function' ? opts.pattern(ctx) : opts.pattern;
      return {
        argv, tables, commandText: 'housekeep ' + argv.join(' '),
        message: {custom: 'housekeepFiles', argv, tables,
          inputs: Object.fromEntries(entries.map(({name, bytes}) => [name, bytes])),
          pattern, report: opts.report, empty: opts.empty || 'No output files were created.'}
      };
    }
  });

  // COPY can return a WAV, CDP binary data, or text. The ordinary result
  // player handles WAVs and every output retains the engine's filename.
  CDP.modules.housekeepCopies = ctx => {
    let list, files = [];
    // Plays a file if it is a readable WAV; otherwise the player stays hidden.
    function playback(file) {
      let wave = false;
      if (waveName(file.name)) {
        try { parseWave(file.bytes); wave = true; } catch { /* Preserve the original file for download. */ }
      }
      $('result').hidden = $('resultend').parentElement.hidden = $('download').hidden = !wave;
      $('outAudio').pause(); $('outAudio').hidden = !wave;
      if (wave) ctx.showResult(file.bytes, {filename: file.name});
    }
    return {
      mountResult(holder) {
        $('resultTitle').textContent = 'Result files';
        list = el('ol', {'aria-label': 'Output files', id: 'housekeepCopyResults'});
        holder.append(list);
      },
      // Lists the returned files with audition and download buttons.
      rendered(data) {
        files = data.logOnly ? [] : data.outs.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
        list.replaceChildren(...files.map(file => el('li', {}, el('span', {text: file.name + ' · '}),
          waveName(file.name) ? el('button', {text: 'Audition', 'aria-label': 'Audition ' + file.name, onclick: () => playback(file)}) : null,
          el('button', {text: 'Download ' + file.name, onclick: () => download(file.name, file.bytes, waveName(file.name) ? 'audio/wav' : 'application/octet-stream')}))));
        if (files.length) playback(files[0]);
        else {
          $('result').hidden = $('resultend').parentElement.hidden = $('download').hidden = $('outAudio').hidden = true;
          $('outAudio').pause();
          list.append(el('li', {text: 'No new copies were written.'}));
        }
        return 'Rendered · ' + files.length + ' ' + (files.length === 1 ? 'file' : 'files');
      },
      files: () => files, hasData: () => files.length > 0
    };
  };
  Object.assign(HOUSEKEEP, {
    fileWorker, safeName, escapePattern,
    assets: opts => ({use: 'housekeepAssets', ...opts}),
    job: opts => ({use: 'housekeepFileJob', ...opts}),
    entries: ctx => ctx.module('housekeepAssets').entries()
  });
})();
