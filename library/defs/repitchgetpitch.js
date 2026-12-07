// REPITCH GETPITCH · definition for cdp-lib
// CDP: repitch getpitch 1 infile outfile pfil [-tR] [-gM] [-sS] [-nH] [-lL] [-hT] [-a] [-z]
//      repitch getpitch 2 infile outfile bfil [-tR] [-gM] [-sS] [-nH] [-lL] [-hT] [-di] [-a]
// parstruct.c PITCH: "tgsnlh" (mode 1) and "tgsnlhd" (mode 2) with "az" / "a". Ranges tklib1.c case PITCH: t 0–6 (1),
// g 0 to the number of windows (2, BLIPLEN), s 0–1000 dB (80), n 1–8 (5), l and h 10 Hz to nyquist/8 (10, nyquist/8),
// d 0.00002–12 semitones (0.25, an eighth tone). outfile is an analysis file: a tone at the detected pitch.
(() => {
  const R = REPITCH, S = SPECTRAL;
  const top = (d, rate, c, a) => (a?.rate || rate) / 2 / 8;
  // The second output: the analysis file of a tone at the detected pitch (process-specific).
  CDP.modules.getpitchTone = ctx => {
    let asset = null, save;
    return {
      mountResult(holder) { save = el('button', {text: 'Download the tone analysis file', disabled: true, onclick: () => CDP.util.download(asset.name, asset.bytes, 'application/octet-stream')}); holder.append(el('div', {class: 'controls'}, save, el('span', {class: 'subtle', text: 'outfile: an analysis file of a tone at the detected pitch (resynthesise with PVOC SYNTH).'}))); },
      rendered(data) { const o = (data.outs || []).find(x => /^out\.(ana|pvx)$/.test(x.name)); if (!o) return; asset = {bytes: o.bytes, name: ctx.source.name.replace(/\.[^.]+$/, '') + '-getpitch-tone.' + o.name.split('.').pop()}; save.disabled = false; save.textContent = 'Download ' + asset.name; }
    };
  };
  const el = CDP.util.el;
  R.process('repitchgetpitch', 'getpitch', {
    sourceFile: CDP.analysisSource, modes: [{label: 'Binary pitch file (.frq)'}, {label: 'Breakpoint text file (time, Hz)'}],
    intro: 'Find the pitch of each analysis window. Mode 1 writes a binary pitch file for the other REPITCH processes; mode 2 writes a text file of time and frequency pairs. Make the analysis file from a sound with PVOC ANAL mode 1.',
    params: [
      S.number('t', 'Tuning range within which harmonics count as in tune', [0, 6], 1, 'semitones', {flag: '-t', native: 'R'}),
      S.integer('g', 'Adjacent pitched windows needed to register a pitch', [0, S.frames], 2, 'windows', {flag: '-g', native: 'M'}),
      S.number('s', 'Signal to noise ratio: quieter windows count as noise', [0, 1000], 80, 'dB', {flag: '-s', native: 'S'}),
      S.integer('n', 'How many of the 8 loudest peaks must be harmonics', [1, 8], 5, '', {flag: '-n', native: 'H'}),
      S.number('l', 'Lowest acceptable pitch', [10, top], 10, 'Hz', {flag: '-l', native: 'L', rangeText: '10 Hz to nyquist ÷ 8'}),
      S.number('h', 'Highest acceptable pitch', [10, top], top, 'Hz', {flag: '-h', native: 'T', rangeText: '10 Hz to nyquist ÷ 8'}),
      S.number('d', 'Pitch error accepted in data reduction', [.00002, 12], .25, 'semitones', {flag: '-d', native: 'i', modes: [2], note: 'default an eighth tone'}),
      S.toggle('a', '-a', 'Alternative pitch-finding algorithm (avoid with fewer than 2 harmonics)'),
      S.toggle('z', '-z', 'Keep unpitched windows as −1 (default: interpolate between pitched windows)', {modes: [1]})
    ],
    argv: ['@out', '@module:textResult', 't', 'g', 's', 'n', 'l', 'h', 'd', 'a', 'z'],
    outputPath: () => '/out.ana', outPattern: '^out\\.(ana|frq|txt)$',
    transformCommand: (cmd, ctx) => ctx.source?.ext === 'pvx' ? {...cmd, argv: cmd.argv.map(a => a === '/out.ana' ? '/out.pvx' : a)} : cmd,
    check: s => s.h <= s.l ? 'The highest pitch must be above the lowest (CDP: “Impossible pitch range”).' : '',
    modules: [{use: 'pitchView', input: () => null, noInput: true, title: 'Pitch trace found by CDP',
        help: 'The pitch trace CDP writes (mode 1). Bottom strip: orange = no pitch (−1), dark = no sound (−2).'},
      {use: 'pitchResult', key: 'textResult', name: () => 'pitch', textModes: [2], textLabel: 'Breakpoint file written by CDP (time, Hz)',
        argument: c => c.mode === 1 ? '/out.frq' : '/out.txt'},
      {use: 'getpitchTone'}],
    notes: [{id: 'BLUR-002', text: 'The tone analysis file keeps the container of the input: .pvx in, .pvx out.'}]
  });
})();
