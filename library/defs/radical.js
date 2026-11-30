// MODIFY RADICAL · definition for cdp-lib
// CDP: modify radical 1 infile outfile                                  (REVERSE)
//      modify radical 2 infile outfile repeats chunklen [-sscatter] [-n] (SHRED)
//      modify radical 3 infile outfile dur [-ldown] [-hup] [-sstart] [-eend] [-f]   (SCRUB: own page, Scrub.html)
//      modify radical 4 infile outfile bit_resolution srate_division     (LOSE RESOLUTION)
//      modify radical 5 infile outfile modulating-frq                    (RING MODULATE)
//      modify radical 6 infile1 infile2 outfile                          (CROSS MODULATE)
//      modify radical 7 infile outfile bit_resolution                    (QUANTISE)
// Argument types: cdp2k/parstruct.c (shred "id" with -s "d"; lobit "ii"; quantise "i"; ring modulation "D").
// Ranges and defaults: cdp2k/tklib1.c (repeats 1–10000, chunklen 768/sample rate to duration/2 − 0.000002, default
// max(duration/8, 768/sample rate); scatter 0–8 (1); bit resolution 1–16 (16); sample-rate division 1–256 (1);
// ring modulation 0.1 Hz–nyquist, default 60 (MIDDLE_C_MIDI, used as Hz)).
(function () {
  const D = window.MODIFY_COMMON, {el, fmt} = CDP.util;
  // Mode 3 has its own editor (Scrub.html, with turn boundaries on the waveform): this page links to it.
  CDP.modules.scrubLink = function (ctx) {
    let box;
    return {mount(holder) {
      box = el('p', {class: 'process-intro', html: 'Mode 3 (SCRUB BACK &amp; FORTH) has its own editor, with the turn boundaries on the waveform: <a href="Scrub.html">open SCRUB (Scrub.html)</a>.'});
      holder.append(box);
    }, update() { if (box) box.hidden = ctx.mode !== 3; }, earlyProblem: () => ctx.mode === 3 ? 'Mode 3 is edited on its own page: open SCRUB (Scrub.html).' : '',
      noSourceProblem: () => ''};
  };
  CDP.process({
    key: 'radical', ...MODIFY_CMD('modify', 'radical'), title: 'RADICAL', processId: 'cdp.modify.radical',
    paths: D.paths('RADICAL', 'modify radical'), manual: 'radical', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Seven unrelated transformations: reverse, shred (cut into chunks and reorder them), scrub, lower the sample rate or bit resolution, ring modulate with a sine tone, multiply two sounds (cross modulation), and quantise to a bit resolution.',
    modes: [{label: 'Reverse (REVERSE)'}, {label: 'Shred (SHRED)'}, {label: 'Scrub back and forth (SCRUB, own page)'}, {label: 'Lower resolution (LOSE RESOLUTION)'},
      {label: 'Ring modulate (RING MODULATE)'}, {label: 'Multiply two sounds (CROSS MODULATE)'}, {label: 'Quantise (QUANTISE)'}],
    params: [
      {id: 'repeats', native: 'repeats', type: 'integer', desc: 'Number of shreddings', range: [1, 10000], init: 1, modes: [2]},
      {id: 'chunklen', native: 'chunklen', type: 'number', desc: 'Average chunk length', unit: 's', range: [(_d, r) => 768 / r, d => d / 2 - D.FLTERR],
        rangeText: '768 samples to half the source duration', init: (d, r) => Math.max(d / 8, 768 / r), modes: [2]},
      {id: 'scatter', native: 'scatter', flag: '-s', type: 'number', desc: 'Randomisation of the cuts', range: [0, 8], rangeText: '0–8 and at most duration ÷ chunklen; 0 = reorder without shredding', init: 1, modes: [2]},
      {id: 'smooth', flag: '-n', type: 'switch', desc: 'Slightly smoother output (-n)', modes: [2]},
      {id: 'bits', native: 'bit_resolution', type: 'integer', desc: 'Bit resolution', unit: 'bits', range: [1, 16], init: 16, modes: [4, 7]},
      {id: 'srdiv', native: 'srate_division', type: 'integer', desc: 'Divide the sample rate by', range: [1, 256], rangeText: '1–256 (any whole number, RADICAL-004)', init: 1, modes: [4]},
      {id: 'ringfrq', native: 'modulating-frq', type: 'curve', desc: 'Modulating frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz–nyquist', init: 60, view: [0, 1000], pitch: 'hz', snapInit: 0, glissando: true, rollTransitions: true, modes: [5]}
    ],
    modules: [{use: 'scrubLink'},
      {use: 'labelledSources', modes: [6], roles: ['First sound (infile1)', 'Second sound (infile2)'], swap: true, title: 'Sounds to multiply'}],
    argv: ['repeats', 'chunklen', 'scatter', 'smooth', 'bits', 'srdiv', 'ringfrq'],
    check(s, c) {
      if (c.mode === 2 && c.source && s.scatter > c.source.d / s.chunklen) return 'Scatter (-s) cannot be greater than the source duration ÷ chunklen (' + fmt(c.source.d / s.chunklen, 4) + ').';
      return '';
    },
    readout(s, c) {
      if (c.mode !== 4) return '';
      return 'Each group of ' + s.srdiv + ' samples is averaged and held: effective sample rate ' + fmt(c.rate / s.srdiv, 1) + ' Hz.';
    },
    notes: [
      D.note('RADICAL-001', 'Documentation. The manual says LOSE RESOLUTION works only on mono files; CDP8 also accepts stereo files.'),
      D.note('RADICAL-002', 'The ring modulation default of 60 Hz is CDP’s MIDDLE_C_MIDI constant (60) used as a frequency.'),
      D.note('RADICAL-004', 'Documentation. The usage text and the manual say the sample-rate division is rounded to a power of 2. CDP8 uses the whole number as given (lobit_pconsistency() and do_lowbit() in modify/radical.c average each group of that many samples).'),
      D.note('RADICAL-003', 'Shred: when the source is longer than CDP’s sound buffer, each buffer is shredded on its own. chunklen × scatter must fit in that buffer.')
    ]
  });
})();
