// REPITCH TRANSPOSEF · definition for cdp-lib
// CDP: repitch transposef 1-3 infile outfile -fN|-pN [-i] transpos [-lminf] [-hmaxf] [-x]
//      repitch transposef 4   infile transpos outfile -fN|-pN [-i] [-lminf] [-hmaxf] [-x]
// Modes (get_maxmode TRNSF = 4): ratio, octaves, semitones, binary transposition file. The transposition may vary over
// time, within 8 octaves down and up (MIN_TRANSPOS 0.00383, MAX_TRANSPOS 256, include/speccon.h). -l and -h: 5 Hz
// (PITCHZERO) to nyquist, time-varying (tklib1.c TRNSF, parstruct.c "lhx", "DD0"). The formant flags come before transpos.
(() => {
  const R = REPITCH, S = SPECTRAL;
  const oct = Math.log2(256);
  // Mode 4: the transposition file (input 2), and an optional pitch file of the same sound, for display only.
  CDP.modules.transposfInputs = ctx => {
    let trn = null, ref = null, msgT, msgR, wrap;
    const load = (accept, onBytes, msg) => {
      const input = CDP.util.el('input', {type: 'file', accept});
      input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return;
        try { onBytes(R.parsePitchData(new Uint8Array(await f.arrayBuffer())), f.name); msg.textContent = f.name; ctx.markChanged(); ctx.update(); ctx.module('pitchView')?.setResult(ctx.mode === 4 ? trn : null); }
        catch (e) { msg.textContent = e.message; } };
      return input;
    };
    return {
      mount(holder) {
        const el = CDP.util.el;
        msgT = el('span', {role: 'status', text: 'Choose a file.'}); msgR = el('span', {role: 'status', class: 'subtle', text: 'Optional, for the display.'});
        const t = load('.trn,.frq', d => { if (d.kind !== 'transpos') throw Error('This is a pitch file. Load a transposition file (mode 2 of SMOOTH, QUANTISE and the other REPITCH processes).'); trn = d; }, msgT);
        const r = load('.frq', d => { if (d.kind !== 'pitch') throw Error('Load a pitch file (.frq) of the same sound.'); ref = d; }, msgR);
        wrap = el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Load transposition file (transpos)', t), msgT);
        holder.append(wrap, el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Load pitch file of the source', r), msgR));
      },
      update() { if (wrap) wrap.hidden = ctx.mode !== 4; },
      inputFiles() {
        const inputs = ctx.source ? {[CDP.analysisSource.path(ctx.source)]: ctx.source.bytes} : {};
        if (ctx.mode === 4 && trn) inputs['/transpos.trn'] = trn.bytes;
        return inputs;
      },
      earlyProblem: () => ctx.mode === 4 && !trn ? 'Load a transposition file before rendering.' : '',
      get reference() { return ref; }
    };
  };
  const curve = (id, desc, range, init, unit, mode, extra) => S.curve(id, desc, range, init, unit, {native: 'transpos', modes: [mode], group: 'Transposition', ...extra});
  const bound = (id, desc, flag, init) => S.curve(id, desc, [5, S.nyq], init, 'Hz', {flag, rangeText: '5 Hz to nyquist', view: [5, 8000], activeWhen: s => s['use' + id], group: 'Frequency limits'});
  S.process('REPITCH', 'repitchtransposef', 'repitch', 'transposef', {
    ...S.result('Transposed analysis'),
    modes: S.modes('Transposition as a frequency ratio', 'Transposition in octaves', 'Transposition in semitones', 'Transposition from a binary file'), firstMode: 3,
    intro: 'Transpose the spectrum and keep the spectral envelope (formants) in place. Modes 1–3 take a value or a curve; mode 4 takes a transposition file written by another REPITCH process (mode 2 of SMOOTH, QUANTISE and others). Load a pitch file of the same sound to see the transposition drawn on its pitch trace.',
    params: [
      ...S.formants,
      curve('ratio', 'Transposition ratio', [.00383, 256], 1, '×', 1, {pitch: 'ratio', view: [.25, 4]}),
      curve('octaves', 'Transposition', [-oct, oct], 0, 'octaves', 2, {view: [-2, 2]}),
      curve('semitones', 'Transposition', [-12 * oct, 12 * oct], 0, 'semitones', 3, {pitch: 'st', glissando: true, rollTransitions: true, view: [-12, 12]}),
      {id: 'uselo', native: '-l', type: 'switch', desc: 'Filter out data below a frequency'},
      bound('lo', 'Lowest frequency kept', '-l', 50),
      {id: 'usehi', native: '-h', type: 'switch', desc: 'Filter out data above a frequency'},
      bound('hi', 'Highest frequency kept', '-h', S.nyq),
      S.toggle('x', '-x', 'Fuller spectrum')
    ].map(p => p.id === 'lo' ? {...p, activeWhen: s => s.uselo} : p.id === 'hi' ? {...p, activeWhen: s => s.usehi} : p),
    argv: [...S.formantArgs, 'ratio', 'octaves', 'semitones', 'lo', 'hi', 'x'],
    check: s => s.uselo && s.usehi && s.hi <= s.lo ? 'The highest frequency must be above the lowest.' : '',
    modules: [{use: 'transposfInputs'}, ...S.result('Transposed analysis').modules,
      {use: 'pitchView', input: c => c.module('transposfInputs').reference, title: 'Pitch trace of the source (optional)',
        shift: {curve: {ratio: 'ratio', oct: 'octaves', st: 'semitones'}, mode: m => ['ratio', 'oct', 'st'][m - 1]},
        help: 'Load a pitch file of the same sound (REPITCH GETPITCH) to see its trace in grey and the transposition applied to it in colour. Display only: the render uses the analysis file.'}]
  });
})();
