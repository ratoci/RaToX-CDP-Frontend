// CLICKNEW · clicknew clicks outfile clicktimes_datafile srate.
(function () {
  const settings = window.SYNTH_SETTINGS, rates = [44100, 48000], file = '/click-times.txt';
  const {el, cdpNumber, download} = CDP.util;
  // Reads click times from text. Comment lines start with ';'. Only decimal seconds are accepted.
  function parseTimes(text) {
    const tokens = text.split(/\r?\n/).filter(line => !line.trimStart().startsWith(';')).join(' ').trim().split(/\s+/).filter(Boolean);
    if (tokens.some(t => !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t) || !Number.isFinite(Number(t)))) throw Error('Use decimal times in seconds and semicolons at the start of comment lines.');
    return tokens.map(Number);
  }
  // MODULE: Click onset table (process-specific). Preset times are in output seconds.
  CDP.modules.clickOnsets = function (ctx) {
    let times = [0, .25, .5, .75], rows, status;
    const label = 'Click onsets (clicktimes_datafile, 0 to below 32767 s, ascending)';
    const changed = () => { status.textContent = ''; ctx.markChanged(); ctx.update(); };
    const table = () => times.map(cdpNumber).join('\n') + '\n';
    function render() {
      if (!rows) return;
      rows.replaceChildren(...times.map((time, index) => {
        const input = el('input', {type: 'number', min: 0, max: 32767, step: 'any', value: time ?? '',
          'aria-label': 'Click onset ' + (index + 1) + ' (clicktimes_datafile, seconds)'});
        input.oninput = () => { times[index] = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null; changed(); };
        return el('div', {class: 'controls'}, el('label', {}, 'Onset ' + (index + 1) + ' ', input, ' s'),
          el('button', {text: 'Remove', 'aria-label': 'Remove onset ' + (index + 1), onclick: () => { times.splice(index, 1); render(); changed(); }}));
      }));
    }
    function mount(holder) {
      rows = el('div', {id: 'clickOnsetRows'}); status = el('div', {class: 'subtle', role: 'status'});
      const load = el('input', {type: 'file', accept: '.txt,text/plain', 'aria-label': 'Load click times'});
      // Loads a times file. A file that cannot be read leaves the current times unchanged.
      load.onchange = async () => {
        const source = load.files[0]; load.value = '';
        if (!source) return;
        try { times = parseTimes(await source.text()); render(); changed(); }
        catch (e) { status.textContent = e.message; }
      };
      holder.append(el('h3', {text: label}), rows, el('div', {class: 'controls'},
        el('button', {text: 'Add onset', onclick: () => { times.push(times.length ? (times.at(-1) ?? 0) + .25 : 0); render(); changed(); }}),
        el('button', {text: 'Clear all', onclick: () => { times = []; render(); changed(); }}),
        el('label', {class: 'button'}, 'Load times TXT', load),
        // Saves the times as the text file CDP reads.
        el('button', {text: 'Save times TXT', onclick: () => {
          const error = problem();
          if (error) { status.textContent = error; return; }
          download('click-times.txt', table(), 'text/plain');
        }})), status);
      render();
    }
    function problem() {
      if (!times.length) return 'Enter at least one click onset.';
      if (times.some((t, i) => !Number.isFinite(t) || t < 0 || t >= 32767 || (i && t <= times[i - 1]))) return 'Click onsets must be strictly increasing and between 0 and 32767 seconds (upper limit excluded).';
      return '';
    }
    return {mount, render, earlyProblem: problem, save: () => ({clickOnsets: times.slice()}),
      restore(preset) {
        if (!Array.isArray(preset.clickOnsets) || preset.clickOnsets.some(t => t !== null && !Number.isFinite(t))) throw Error('Invalid click onset list.');
        times = preset.clickOnsets.slice();
      },
      times: () => times,
      argument(tables) { tables[file] = table(); return file; }
    };
  };
  CDP.process({
    key: 'clicknew', program: 'clicknew', argv0: 'clicks', title: 'CLICKNEW', processId: 'cdp.clicknew.clicks',
    paths: {cdp: 'Time domain › SYNTH › CLICKNEW', command: 'clicknew clicks'},
    manual: 'clicknew', engine: ['clicknew'], input: 'none',
    intro: 'Place identical mono clicks at specified output times.',
    params: [settings.rateField('srate', rates), {...settings.format, states: ['16-bit PCM', '32-bit float, blocked: CDP writes invalid samples']}],
    modules: [{use: 'clickOnsets'}], argv: ['@module:clickOnsets', 'sr'], outputPath: settings.outputPath,
    check(state, ctx) {
      if (!rates.includes(state.sr)) return 'Choose 44100 or 48000 Hz.';
      return window.CLICKNEW_FAULTS?.check(state, ctx.module('clickOnsets').times()) || '';
    },
    importPreset: settings.legacy('Clicknew', (p, {fields}) => ({...p, parameters: {sr: fields.srate.value, float: false},
      clickOnsets: parseTimes(fields.clicktimes_datafile.value)})),
    notes: [
      {id: 'CLICKNEW-001', text: 'The native float-output path writes non-finite samples and uses integer-scale amplitudes. The page blocks it. PCM16 is rendered by CDP.'},
      {id: 'CLICKNEW-002', text: 'Each click occupies 21 frames. CDP writes clicks over one another when they overlap and may address the previous buffer. The page checks the frame spacing before rendering.'},
      {id: 'CLICKNEW-003', text: 'The bundled engine accepts 44100 and 48000 Hz. Its manual lists additional rates that it rejects. It checks ascending times only within a data line, so the editor checks the whole list.'},
      {id: 'CLICKNEW-004', text: 'CDP generates one random click per render and repeats it at every onset. Its waveform can change between renders.'}
    ]
  });
})();
