// FILTER ITERATED · definition for cdp-lib
// CDP: filter iterated mode infile outfile datafile Q gain delay dur [-sprescale] [-rrand] [-ppshift] [-aashift] [-d] [-i] [-e] [-n]
// mode 1: pitches in Hz · mode 2: pitches as MIDI values. datafile: one "pitch level" pair per line (Filter-bank table).
// Ranges from the CDP8 source (tklib1.c, fltpcon.c, ap_filter.c, filters1.c) and checked with cdp-wasm 0.7.0.
// Engine-fault layer: defs/iterated-faults.js (ITERATED-001 buffer size, ITERATED-002 zero delay).
CDP.process({
  key: 'iterated', program: 'filter', argv0: 'iterated', title: 'ITERATED', processId: 'cdp.filter.iterated',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › ITERATED', soundshaper: 'not yet verified', command: 'filter iterated'},
  manual: 'iterated', engine: ['filter'], output: '-f',
  intro: 'Repeats the source at a regular delay until the output reaches the set duration. Each repeat is passed through the filter bank once more than the one before, so later repeats keep less than the bands. Delay, pitch and level of each repeat can be randomised.',
  modes: [{label: 'Pitches in Hz'}, {label: 'Pitches as MIDI values'}],
  params: [
    {id: 'q', native: 'Q', type: 'number', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'fixed value only (ITERATED-003)', init: 20},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'acts only with -n (ITERATED-004)', init: 1, common: 'gain'},
    {id: 'delay', native: 'delay', type: 'number', desc: 'Average delay between repeats', unit: 's', range: [.000002, 32767], rangeText: 'half a sample to 32767 s', init: .3},
    {id: 'dur', native: 'dur', type: 'number', desc: 'Output duration', unit: 's', range: [(d) => d, 32767], rangeText: 'source duration to 32767 s', init: 4},
    {id: 'prescale', native: 'prescale', flag: '-s', type: 'number', desc: 'Input level before filtering', range: [-1, 1], rangeText: '−1 to 1', note: '0 = 1 ÷ largest number of overlapping repeats (ITERATED-005)', init: 0, omitWhen: s => s.prescale === 0},
    {id: 'rand', native: 'rand', flag: '-r', type: 'number', desc: 'Delay randomisation', range: [0, 1], rangeText: '0–1', note: 'different on every render (ITERATED-006)', init: 0, omitWhen: s => s.rand === 0},
    {id: 'pshift', native: 'pshift', flag: '-p', type: 'number', desc: 'Largest random pitch shift of a repeat', unit: 'semitones', range: [0, 48], rangeText: '0–48 semitones', note: 'up or down; different on every render', init: 0, omitWhen: s => s.pshift === 0},
    {id: 'ashift', native: 'ashift', flag: '-a', type: 'number', desc: 'Largest random level reduction of a repeat', range: [0, 1], rangeText: '0–1', note: 'different on every render', init: 0, omitWhen: s => s.ashift === 0},
    {id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'},
    {id: 'nointerp', flag: '-i', type: 'switch', desc: 'No interpolation in the pitch shift (faster, rougher; acts only with -p)'},
    {id: 'expdecay', flag: '-e', type: 'switch', desc: 'Exponential decay: each repeat fades before the next enters'},
    {id: 'nonorm', flag: '-n', type: 'switch', desc: 'No normalisation (gain acts; overload is not reported)'}
  ],
  modules: [{use: 'filterBank', file: '/bank.txt', midiModes: [2], q: 'q', gain: 'gain', double: 'double',
    label: 'Filter bands (datafile: pitch 0.1 Hz to nyquist or −76.23 to 127 MIDI; level 0.001–10000 or −60 to +80 dB)'}],
  argv: ['@module:filterBank', 'q', 'gain', 'delay', 'dur', 'prescale', 'rand', 'pshift', 'ashift', 'double', 'nointerp', 'expdecay', 'nonorm'],
  check: (s, c) => window.ITERATED_FAULTS ? window.ITERATED_FAULTS.check(s, c) : '',
  transformCommand: (cmd, ctx) => window.ITERATED_FAULTS ? window.ITERATED_FAULTS.transform(cmd, ctx) : cmd,
  notes: [
    {id: 'ITERATED-001', text: 'Long sources. CDP sizes its buffer from the environment variable CDP_MEMORY_BBSIZE (kilobytes; default 1024, at most 20480) and subtracts two copies of the source and an overflow buffer from it in an unsigned number (create_fltiter_buffer, ap_filter.c). Above about 87,000 samples (2 s mono at 44.1 kHz; less with -p) the value wraps and CDP stops with “Failed to read all of source file”. MODIFIED EDITOR, solved the CDP way: when the default is too small, the page runs CDP with CDP_MEMORY_BBSIZE=20480, as the CDP documentation advises; the command line shows it. Where the default works, the output is identical with or without it. Above about 5.2 million floats (about 39.6 s mono at 44.1 kHz; less with -p or stereo) even the largest buffer fails and the page blocks the render.'},
    {id: 'ITERATED-002', text: 'Delay. The engine accepts delays from 0.000002 s, but CDP rounds the delay to whole samples; a delay under half a sample becomes 0 samples and CDP never finishes. The page blocks such delays. Delays of a few samples work but are slow: each repeat filters the whole source again (a 1-sample delay over 1 s took over 20 s).'},
    {id: 'ITERATED-003', text: 'Q is a fixed value. The manual says Q may vary over time; the engine rejects a breakpoint file (“brkpnt_files not permitted”).'},
    {id: 'ITERATED-004', text: 'Gain. Without -n CDP normalises the output and the gain has no effect (gains 1 and 2 write identical samples). With -n the gain acts and overload is not reported.'},
    {id: 'ITERATED-005', text: 'Manual errors. The manual gives prescale 0 to 1, default 1; the engine accepts −1 to 1 and its default is 0, which means 1 ÷ the largest number of overlapping repeats (one more with -r). A negative prescale inverts the polarity. The manual says -i turns off interpolation during filtering; in the source it turns off interpolation in the pitch shift, so it has no effect without -p. -t is not accepted. Flags must follow the order of the usage line.'},
    {id: 'ITERATED-006', text: 'Randomness. -r, -p and -a draw new random values on every render: CDP seeds its generator from the clock and has no seed option. Without them the output is the same on every render.'},
    {id: 'ITERATED-007', text: 'Stereo output. With a stereo source CDP writes an odd number of samples, so the file ends with half a frame. The page leaves out that incomplete frame when it shows and plays the result; the downloaded file is as CDP wrote it.'}
  ],
  readout: (s, c) => {
    if (!c.source) return '';
    const n = Math.max(1, Math.floor((s.dur - c.source.d) / s.delay) + 1), env = window.ITERATED_FAULTS?.env(c.source, s.pshift);
    return 'About ' + n + ' repeat' + (n === 1 ? '' : 's') + ' · Q ' + CDP.util.fmt(s.q, 5) + (env ? ' · runs with CDP_MEMORY_BBSIZE=' + env.CDP_MEMORY_BBSIZE + ' (ITERATED-001)' : '');
  }
});
