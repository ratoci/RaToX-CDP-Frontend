// REPITCH COMBINE and COMBINEB · shared page builder (design: archive/working-papers/design-notes/repitch-remaining-design.md, section 2C).
// CDP: repitch combine  1 pitchfile    pitchfile2    outtransposfile
//      repitch combine  2 pitchfile    transposfile  outpitchfile
//      repitch combine  3 transposfile transposfile2 outtransposfile
//      repitch combineb 1-3 (same inputs) outbrkfile [-dI]
// Modes (get_maxmode REPITCH = 3, REPITCHB = 3). Each input is a binary file or a time/value breakpoint file (time Hz for
// pitch, time ratio for transposition); CDP cannot write binary output from breakpoint inputs only (usage text). On this
// page input 1 is always a binary file (the page source), so that case cannot arise. Input 2 is a file, or drawn: a pitch
// line in MIDI (mode 1) or a transposition line in semitones (modes 2–3), converted to Hz or ratio before the render.
// COMBINEB -d: acceptable pitch error in the data reduction, in semitones, 0.00002–12, default an eighth-tone, 0.25
// (tklib1.c REPITCHB, PW_MIN_DRED–PW_MAX_DRED; the usage text says "Range > 1.0", REPITCH-011).
(() => {
  const R = REPITCH, {el, fmt} = CDP.util;
  const needs = mode => mode === 1 ? ['pitch', 'pitch'] : mode === 2 ? ['pitch', 'transpos'] : ['transpos', 'transpos'];
  const kindName = k => k === 'pitch' ? 'pitch file' : 'transposition file';
  const source = CDP.wavInput({
    label: 'Load input 1', prompt: 'Load input 1: a binary pitch file (.frq) or transposition file (.trn) from REPITCH', accept: '.frq,.trn',
    parse: bytes => R.parsePitchData(bytes), summary: R.summary, path: () => '/in.frq'
  }, 'pitch', 'Load WAV or input 1');

  // ---- MODULE: Second input (COMBINE, COMBINEB). A binary pitch or transposition file, or the drawn line (state.draw2).
  CDP.modules.combineInput2 = ctx => {
    let file = null, msg, wrap;
    const slot = CDP.wavAnalysis.slot(ctx, {kind: 'pitch', parse: R.parsePitchData, use: data => { file = data; }, say: text => { msg.textContent = text; }});
    return {
      mount(holder) {
        const input = el('input', {type: 'file', id: 'combineInput2', accept: '.wav,.wave,.frq,.trn'});
        input.onchange = () => { const f = input.files[0]; input.value = ''; if (f) slot.load(f); };
        msg = el('span', {role: 'status', text: 'Choose a file, or switch on “Draw input 2”.'});
        wrap = el('div', {class: 'controls'}, el('label', {class: 'button'}, 'Load WAV or input 2', input), msg);
        holder.append(wrap);
      },
      sourceLoaded: slot.sourceLoaded,
      update() { if (wrap) wrap.hidden = !!ctx.state.draw2; },
      inputFiles() {
        if (!ctx.source) return {};
        const second = !ctx.state.draw2 && file, [a, b] = CDP.wavAnalysis.sameType([ctx.source, ...(second ? [file] : [])]);
        const inputs = {'/in.frq': a};
        if (second) inputs['/in2.frq'] = b;
        return inputs;
      },
      earlyProblem() {
        const [k1, k2] = needs(ctx.mode);
        if (ctx.source && ctx.source.kind !== k1) return 'Mode ' + ctx.mode + ' needs a ' + kindName(k1) + ' as input 1.';
        if (ctx.state.draw2) return '';
        if (slot.pending) return slot.pending;
        if (!file) return 'Load input 2, or switch on “Draw input 2”.';
        return file.kind !== k2 ? 'Mode ' + ctx.mode + ' needs a ' + kindName(k2) + ' as input 2.' : '';
      },
      get data() { return ctx.state.draw2 ? null : file; }
    };
  };

  // The drawn line is written by the curve module after the output; move it to input 2 and convert MIDI → Hz or
  // semitones → ratio (CDP reads Hz and ratios in breakpoint inputs).
  function placeDrawn(cmd, ctx) {
    if (!ctx.state.draw2) return cmd;
    const argv = [...cmd.argv], at = argv.findIndex(a => /^\/out\./.test(a)), token = argv[at + 1], tables = {...cmd.tables};
    const conv = ctx.mode === 1 ? m => R.hzOf(m) : st => 2 ** (st / 12);
    let rows;
    if (tables[token] !== undefined) { rows = tables[token].trim().split(/\r?\n/).map(l => l.trim().split(/\s+/).map(Number)); delete tables[token]; }
    else rows = [[0, Number(token)], [Math.max(ctx.source?.d || 1, .01), Number(token)]];
    tables['/in2.brk'] = rows.map(([t, v]) => fmt(t, 6) + ' ' + fmt(conv(v), 6)).join('\n') + '\n';
    argv.splice(at + 1, 1); argv.splice(at, 0, '/in2.brk');
    return {...cmd, argv, tables};
  }

  const modes = [{label: 'Pitch + pitch → transposition'}, {label: 'Pitch + transposition → pitch'}, {label: 'Transposition + transposition → transposition'}];
  // One definition for the COMBINE processes. Input 2 is a file or a drawn line.
  REPITCH.combine = (key, argv0, def) => R.process(key, argv0, {
    sourceFile: source, modes, timeline: {sourceClock: true, sectionTitle: 'Pitch-file timeline'}, dataPanel: true,
    params: [
      {id: 'draw2', type: 'switch', desc: 'Draw input 2 (written as a breakpoint file)', init: false},
      {id: 'pitch2', native: 'pitchfile2', type: 'curve', desc: 'Input 2: pitch line', unit: 'MIDI', range: R.midiRange, rangeText: 'MIDI 0–127, written as Hz',
        init: 60, view: [36, 84], pitch: 'midi', glissando: true, rollTransitions: true, modes: [1], activeWhen: s => s.draw2},
      {id: 'trans2', native: 'transposfile', type: 'curve', desc: 'Input 2: transposition', unit: 'semitones', range: [-96, 96], rangeText: '−96 to 96 semitones, written as ratios',
        init: 0, view: [-12, 12], pitch: 'st', glissando: true, rollTransitions: true, modes: [2, 3], activeWhen: s => s.draw2},
      ...(def.params || [])
    ],
    argv: ['pitch2', 'trans2', ...(def.argv || [])],
    transformCommand: placeDrawn,
    ...def.result,
    modules: [{use: 'combineInput2'},
      {use: 'pitchView', input: c => c.source?.kind === 'pitch' ? c.source : null, mean: 'pitch2', meanOn: c => c.state.draw2 && c.mode === 1,
        help: 'Grey: input 1 (pitch files only). Blue: the drawn input 2 (mode 1). Colour: the result; a transposition result is drawn applied to input 1, so in mode 1 it should follow input 2. Mode 3 has no pitch line to draw. Bottom strip: orange = no pitch (−1), dark = no sound (−2).'},
      ...def.result.modules],
    intro: def.intro, notes: def.notes
  });
})();
