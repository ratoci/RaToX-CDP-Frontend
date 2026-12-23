// FOFEX CONSTRUCT · definition for cdp-lib
// CDP: fofex construct 1 fofbank outfile fofinf pbrk env gain f1
//      fofex construct 2-5 fofbank outfile fofinf pbrk env gain [-n]
//      fofex construct 6 fofbank outfile fofinf pbrk env gain f1 f2 minf maxf [-n]
//      fofex construct 7 fofbank outfile fofinf pbrk env gain f1 f2 f3 minf maxf minl maxl [-n]
// standalone/fofex.c (setup_fofex_application, setup_fofex_param_ranges_and_defaults): mode 1 "DDdi", modes 2–5 "DDd", 6
// "DDdiidd", 7 "DDdiiidddd"; -n in modes 2–7. pbrk −2 to nyquist (must be a breakpoint file), env 0–1, gain 0–2 (1), f1 1–1024
// (mode 1; above the number of FOFs CDP uses the last), f1–f3 0–32167 (modes 6–7), minf maxf 55–880 Hz, minl maxl 0–1.
// fofbank: a sound written by FOFEX EXTRACT mode 1 (header property “is a fofbank file” = the FOF unit length). fofinf: its
// fofinfo file, pairs “FOF number, period in samples”, numbers not falling and periods falling (get_fofbank_info).
// The output lasts until the last time of pbrk. fofex.c also accepts a mode 8 (FOF_MEASURE), not in the usage text, which
// writes the unit length and the number of FOFs as text; the page shows both from the header instead.
(function () {
  const P = window.PSOW_COMMON;
  const bank = c => { const s = c.source; if (!s) return null; const unit = P.fofUnit(s.bytes); return unit ? {unit, count: Math.floor(s.samples.length / unit) - 1} : {unit: 0, count: 0}; };
  // Checks the fofinfo text: pairs of FOF number and period, inside the loaded FOF bank.
  function checkInfo(text) {
    const v = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).join(' ').split(/\s+/).filter(Boolean).map(Number);
    if (!v.length) return 'Load the fofinfo file that FOFEX EXTRACT wrote with this fofbank.';
    if (v.some(x => !Number.isFinite(x))) return 'fofinf: numbers only.';
    if (v.length % 2) return 'fofinf: the values must come in pairs (FOF number, period).';
    for (let i = 2; i < v.length; i += 2) {
      if (Math.round(v[i]) < Math.round(v[i - 2])) return 'fofinf: the FOF numbers must not fall (pair ' + (i / 2 + 1) + ').';
      if (Math.round(v[i + 1]) >= Math.round(v[i - 1])) return 'fofinf: the periods must fall (pair ' + (i / 2 + 1) + '); CDP: “Possibly zeros in pitch data”.';
    }
    return '';
  }
  // A line under the source: what the fofbank header says.
  CDP.modules.fofbankInfo = ctx => {
    let out = null;
    const show = () => { if (!out) return; const b = bank(ctx); out.textContent = !b ? 'Load the fofbank that FOFEX EXTRACT mode 1 wrote (Open in FOFEX CONSTRUCT on that page loads both files).' : !b.unit ? 'This sound has no fofbank header.' : 'fofbank: ' + b.count + ' FOFs, each stored in ' + b.unit + ' samples.' + (ctx.mode === 1 && ctx.state.fof1 > b.count ? ' f1 is above ' + b.count + ': CDP uses FOF ' + b.count + '.' : ''); };
    return {mountSource(holder) { out = CDP.util.el('output', {id: 'fofbankInfo', class: 'subtle'}); holder.append(CDP.util.el('p', {}, out)); show(); }, update: show, render: show, sourceLoaded: show};
  };
  const fof = (id, desc, modes, range, init) => ({id, native: id.replace('fof', 'f'), type: 'integer', desc, range, rangeText: range[0] + '–' + range[1] + '; at most the number of FOFs in the fofbank', init, modes});
  CDP.process({
    key: 'fofexconstruct', ...PSOW_CMD('fofex', 'construct'), title: 'FOFEX CONSTRUCT', processId: 'cdp.fofex.construct',
    paths: P.paths('FOFEX CONSTRUCT', 'fofex construct'), manual: 'fofexconstruct', dataPanel: true, mono: true,
    timeline: {init: 2, range: [.01, 32767], label: () => 'Output duration (s): the last time of pbrk'},
    intro: 'Builds a new sound from the FOFs in a fofbank made by FOFEX EXTRACT (mode 1): one FOF, or several superimposed, is repeated at the pitch given by pbrk and shaped by env. Modes 6 and 7 cross-fade between chosen FOFs as the pitch (and, in mode 7, the level) changes. Load the fofbank as the source and its fofinfo file below.',
    modes: [{label: 'One FOF'}, {label: 'All FOFs superimposed'}, {label: 'Low FOFs superimposed'}, {label: 'Midrange FOFs superimposed'}, {label: 'High FOFs superimposed'},
      {label: 'Two FOFs, balance by pitch'}, {label: 'Three FOFs, balance by pitch and level'}],
    groups: {musical: {'Pitch and level': ['pbrk', 'env']}},
    params: [
      {id: 'pbrk', native: 'pbrk', type: 'curve', alwaysFile: true, desc: 'Output pitch', unit: 'Hz', range: [-2, 22050], rangeText: 'Hz up to nyquist; −2 (or 0) = no signal', init: 220, view: [55, 880]},
      {id: 'env', native: 'env', type: 'curve', desc: 'Output envelope', range: [0, 1], rangeText: '0–1', init: 1, view: [0, 1]},
      {id: 'gain', common: 'gain', native: 'gain', type: 'number', desc: 'Output gain', range: [0, 2], rangeText: '0–2', init: 1},
      fof('fof1', 'FOF to use (1 = lowest pitch)', [1], [1, 1024], 1),
      fof('fofa', 'First FOF (f1)', [6, 7], [1, 32167], 1),
      fof('fofb', 'Second FOF (f2)', [6, 7], [1, 32167], 2),
      fof('fofc', 'Third FOF (f3)', [7], [1, 32167], 3),
      {id: 'minf', native: 'minf', type: 'number', desc: 'Pitch at which the balance is all f1', unit: 'Hz', range: [55, 880], rangeText: '55–880 Hz', init: 55, modes: [6, 7]},
      {id: 'maxf', native: 'maxf', type: 'number', desc: 'Pitch at which the balance is all f2 (mode 7: f3)', unit: 'Hz', range: [55, 880], rangeText: '55–880 Hz', init: 880, modes: [6, 7]},
      {id: 'minl', native: 'minl', type: 'number', desc: 'Level for the low end of the level balance', range: [0, 1], rangeText: '0–1, not above maxl', init: 0, modes: [7]},
      {id: 'maxl', native: 'maxl', type: 'number', desc: 'Level for the high end of the level balance', range: [0, 1], rangeText: '0–1', init: 1, modes: [7]},
      {id: 'norm', flag: '-n', type: 'switch', desc: 'Set all FOFs to the same level first', modes: [2, 3, 4, 5, 6, 7]}],
    modules: [
      {use: 'fofbankInfo'},
      {use: 'textFile', key: 'fofinf', file: '/fofinf.txt', loadFromPanel: true, rows: 6, init: '',
        label: 'fofinfo file (fofinf), written by FOFEX EXTRACT mode 1 with the fofbank: one line per semitone step, the number of the FOF and the period in samples.',
        check: text => checkInfo(text)}],
    argv: ['@module:fofinf', 'pbrk', 'env', 'gain', 'fof1', 'fofa', 'fofb', 'fofc', 'minf', 'maxf', 'minl', 'maxl', 'norm'],
    check: (s, c) => {
      const b = bank(c); if (!b) return '';
      if (!b.unit) return 'The source is not a fofbank: load the fofbank sound that FOFEX EXTRACT mode 1 wrote (CDP: “Input file is not a FOFbank file”).';
      const used = c.mode === 6 ? [s.fofa, s.fofb] : c.mode === 7 ? [s.fofa, s.fofb, s.fofc] : [];
      if (used.some(n => n > b.count)) return 'This fofbank holds ' + b.count + ' FOFs; f1–f' + used.length + ' must not be higher (CDP: “There are only ' + b.count + ' FOFs”).';
      if (c.mode === 7 && s.minl > s.maxl) return 'minl is above maxl. CDP means to swap them, but fofex.c sets both to the lower value and the output is all NaN. Give minl ≤ maxl.';
      return '';
    },
    notes: [
      P.note('FOFEX', 'The fofbank holds a zeroed unit and then the FOFs, sorted from the lowest pitch, each padded to the unit length. The fofinfo file says which FOF to use from each semitone step up. The output pitch comes from pbrk, a breakpoint file (CDP rejects a fixed value); the output ends at its last time.'),
      P.note('PSOW-026', 'Engine. Mode 7: when minl is above maxl, fofex.c means to swap them but assigns the new minl to maxl as well, so both hold the lower value; the level range is then 0 and the output is all NaN. The page asks for minl ≤ maxl.'),
      P.note('PSOW-027', 'Engine. Modes 6 and 7 accept 0 for f1–f3 (range 0–32167), but FOF 0 is the zeroed unit at the start of the fofbank, and CDP stops with “Can’t write to output soundfile”. The page starts at 1.'),
      P.note('PSOW-028', 'Documentation. The usage text has a mode 8 that it does not mention (fofex.c FOF_MEASURE: writes the unit length and the number of FOFs as text), names maxf “maxk” in mode 7, and ends the f1 line with a stray “.n”.')]
  });
})();
