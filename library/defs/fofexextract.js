// FOFEX EXTRACT · definition for cdp-lib
// CDP: fofex extract 1 infile outfiles 0|excludefile pitch-brkpnt-data minlevel fofcnt [-w]
//      fofex extract 2 infile outfile pitch-brkpnt-data time fofcnt [-w]
//      fofex extract 3 infile generic_outfile_name 0|excludefile pitch-brkpnt-data minlevel fofcnt [-w]
// standalone/fofex.c: modes 1 and 3 "Ddi" with the exclude file (FOFEX_EXCLUDES), mode 2 "Ddi" without it; flag -w in all
// three. Ranges (setup_fofex_param_ranges_and_defaults): minlevel −60 to 0 dB (0), time 0 to the duration (mode 2), fofcnt 1–16
// (1). The usage text leaves out fofcnt and -w in mode 2 and the exclude file in mode 3 (PSOW-022). The exclude file holds
// start–end pairs as sample counts (get_fofex_exclude_data rounds each value). Mode 1 writes the fofbank (a sound with the
// header property “is a fofbank file”) and a fofinfo text file, named outfile + “.txt” (PSOW-021); mode 3 writes out0.wav,
// out1.wav … from the generic name.
(function () {
  const P = window.PSOW_COMMON, {el, download, zipFiles} = CDP.util;
  const base = c => (c.source?.name || 'voice').replace(/\.wav$/i, '');
  // Mode 1: the fofinfo file beside the fofbank in the Result player, saved as a pair or handed to FOFEX CONSTRUCT.
  CDP.modules.fofbankResult = ctx => {
    let box, pre, openMsg, made = null, bank = null, info = null;
    function mountResult(holder) {
      pre = el('pre', {id: 'fofInfo', class: 'textresult'});
      box = el('div', {hidden: true}, el('h3', {text: 'fofinfo file (fofinf for FOFEX CONSTRUCT)'}),
        el('p', {class: 'subtle', text: 'One line per semitone step from the lowest to the highest pitch: the number of the FOF in the fofbank to use from that pitch up, and the period of that pitch in samples. The Result player above plays the fofbank: the FOFs one after another, from the lowest pitch, each padded to the length of the longest.'}), pre,
        el('div', {class: 'controls'},
          el('button', {id: 'fofInfoSave', text: 'Save fofinfo', onclick: () => download(base(ctx) + '-fofinfo.txt', info, 'text/plain')}),
          el('button', {id: 'fofZip', text: 'Download fofbank and fofinfo as ZIP', onclick: () => download(base(ctx) + '-fofbank.zip', zipFiles({[base(ctx) + '-fofbank.wav']: bank, [base(ctx) + '-fofinfo.txt']: new TextEncoder().encode(info)}), 'application/zip')}),
          // Opens the FOF bank and its fofinfo file in FOFEX CONSTRUCT as one package.
          el('button', {id: 'fofOpen', text: 'Open in FOFEX CONSTRUCT', onclick: () => {
            CDP.package.open(CDP.package.make({from: {key: ctx.key, mode: made.mode, title: 'FOFEX EXTRACT'}, to: {page: 'FofexConstruct.html', mode: null},
              files: [{id: 'f1', name: base(ctx) + '-fofbank.wav', type: 'sound', bytes: bank, madeBy: {key: ctx.key, mode: made.mode, preset: made, inputs: []}},
                {id: 'f2', name: base(ctx) + '-fofinfo.txt', type: 'text', bytes: new TextEncoder().encode(info)}],
              inputs: [{slot: 'source', file: 'f1'}, {slot: '/fofinf.txt', file: 'f2'}]}), openMsg, 'Opened in a new tab.');
          }})), openMsg = el('div', {class: 'subtle openMsg', role: 'status'}));
      holder.append(box);
    }
    // After mode 1: keeps both output files and counts the FOFs in the bank.
    function rendered({outs}) {
      box.hidden = ctx.mode !== 1; if (ctx.mode !== 1) return;
      const b = outs.find(o => o.name === 'out.wav'), t = outs.find(o => o.name === 'out.wav.txt'); if (!b || !t) return 'Rendered · CDP did not write both files';
      made = CDP.page.preset(); bank = b.bytes; info = new TextDecoder().decode(t.bytes); pre.textContent = info;
      const w = CDP.util.parseWave(bank), unit = P.fofUnit(bank), n = unit ? Math.floor(w.samples.length / unit) - 1 : 0;
      return 'Rendered · fofbank of ' + n + ' FOFs, each stored in ' + unit + ' samples · fofinfo of ' + info.split(/\n/).filter(l => l.trim()).length + ' semitone steps';
    }
    return {mountResult, rendered};
  };
  CDP.process({
    key: 'fofexextract', ...PSOW_CMD('fofex', 'extract'), title: 'FOFEX EXTRACT', processId: 'cdp.fofex.extract',
    paths: P.paths('FOFEX EXTRACT', 'fofex extract'), manual: 'fofexextract', dataPanel: true, mono: true,
    outputPath: () => '/out.wav', outPattern: m => m === 1 ? '^out\\.wav(\\.txt)?$' : m === 3 ? '^out\\d+\\.wav$' : undefined,
    intro: 'Cuts the pitch-synchronous grains (FOFs) out of a vocal sound. Mode 1 writes them, sorted by pitch, to a fofbank with a fofinfo file for FOFEX CONSTRUCT; mode 2 writes the grain at one time; mode 3 writes every grain as its own file. minlevel drops grains much quieter than the loudest.',
    modes: [{label: 'All FOFs to a fofbank (for FOFEX CONSTRUCT)'}, {label: 'One FOF at a time'}, {label: 'All FOFs as separate files'}],
    params: [
      {id: 'minlevel', native: 'minlevel', type: 'number', desc: 'Drop FOFs quieter than the loudest by more than', unit: 'dB', range: [-60, 0], rangeText: '−60 to 0 dB; 0 keeps all FOFs', init: 0, modes: [1, 3]},
      {id: 'time', native: 'time', type: 'number', desc: 'Time of the FOF to extract', unit: 's', range: [0, d => d], rangeText: '0 to source duration; click the waveform', init: d => d / 2, modes: [2]},
      {id: 'fofcnt', native: 'fofcnt', type: 'integer', desc: 'FOFs in each group', range: [1, 16], rangeText: '1–16 (mode 2: no effect)', init: 1},
      {id: 'win', flag: '-w', type: 'switch', desc: 'Window the FOFs (cosine-smoothed edges)'}],
    markers: [{...P.marker('time', 'time'), modes: [2]}],
    modules: [{use: 'pitchTrace'},
      {use: 'sourceRegions', modes: [1, 3], file: '/exclude.txt', min: 0, zero: true, unit: () => 'samples', label: 'Excluded areas (excludefile)', title: 'Excluded areas',
        hint: 'optional; drag across the waveform to mark an area from which no FOFs are taken. CDP reads the times as sample counts; the page converts. With no areas it writes 0.'},
      {use: 'fofbankResult'}, {use: 'numberedWavs', modes: [3], label: 'FOF file'}],
    argv: ['@module:sourceRegions', '@module:pitchTrace', 'minlevel', 'time', 'fofcnt', 'win'],
    notes: [...P.NOTES.slice(0, 2),
      P.note('FOFEX', 'FOFEX finds the grains with its own grain finder (fofex.c), which differs from PSOW’s, so the page shows no FOF map.'),
      P.note('PSOW-021', 'Engine. Mode 1 means to name the fofinfo file after the output with its extension replaced by .txt, but the loop in fofex.c only matches a name that ends in a full stop, so it appends .txt: out.wav gives out.wav.txt. The page reads that name and saves the pair as …-fofbank.wav and …-fofinfo.txt.'),
      P.note('PSOW-022', 'Documentation. The usage text and the manual give mode 2 as “… pitch-brkpnt-data time” and mode 3 without the exclude file. fofex.c needs fofcnt in mode 2 (it also accepts -w) and the exclude file, or 0, in mode 3. The manual describes the exclude file under mode 1 only.'),
      P.note('PSOW-025', 'Engine. In mode 2 fofcnt has no effect: on the test voice fofcnt 1 and 4 at 0.5 s gave identical files (one FOF).')]
  });
})();
