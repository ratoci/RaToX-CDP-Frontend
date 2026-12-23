(function () {
  const {number, integer, curve, pitch, duration, option, toggle, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  const changing = {modes: [3]}, fractal = {modes: [4]}, duffing = {modes: [5]};
  const spatial = ['Random', 'Alternate left/right', 'Alternate front/back', 'Rotate', 'Permute singles',
    'Include pairs', 'Include triangles', 'Include square and diamond', 'Left/right blocks', 'Front/back blocks',
    'Square/diamond blocks', 'Clockwise triangle (2 apart)', 'Clockwise triangle (3 apart)',
    'Anticlockwise triangle (2 apart)', 'Anticlockwise triangle (3 apart)'];
  const packets = [
    curve('narrowing', 'Packet narrowing', [0, 1000], 1, '', option('-n', {modes: [2], group: 'Packet'})),
    curve('centring', 'Peak position', [-1, 1], 0, '', option('-c', {modes: [2], group: 'Packet'})),
    toggle('hold', '-f', 'Hold partial levels within each packet', {modes: [2]})
  ];
  const partials = [
    integer('chans', 'Output channels', [1, 16], 2, '', {...changing, common: 'channels'}),
    integer('maxrange', 'Transposition range', [1, 8], 2, 'octaves', changing),
    curve('rate', 'Mean change interval', [.004, 100], .15, 's', changing),
    number('rise', 'Rise', [0, 100], 0, 's', option('-u', changing)),
    number('fall', 'Fall', [0, 100], 0, 's', option('-d', changing)),
    number('steady', 'Steady ending', [0, 3600], 0, 's', option('-f', changing)),
    number('splice', 'Splice length', [2, 50], 5, 'ms', option('-s', {...changing, common: 'splice'})),
    integer('partials', 'Partials per event', [0, 1000], 0, '', option('-n', {...changing, native: 'N', note: '0 = variable'})),
    integer('efrom', 'Emergence channel', [0, 16], 0, '', option('-e', {...changing, note: '0 = off'})),
    number('etime', 'Emergence duration', [0, 32767], 0, 's', option('-E', {...changing, native: 'time'})),
    integer('cto', 'Convergence channel', [0, 16], 0, '', option('-c', {...changing, note: '0 = off'})),
    number('ctime', 'Convergence duration', [0, 32767], 0, 's', option('-C', {...changing, native: 'time'})),
    {id: 'pattern', native: 'spacetype', flag: '-t', type: 'choice', desc: 'Speaker pattern', options: spatial,
      rangeText: '0 to 14, see choices', init: 0, ...changing},
    number('rotation', 'Rotation speed', [-20, 20], 0, 'turns/s', option('-r', {...changing, native: 'rotspeed'})),
    toggle('first', '-a', 'Start with fundamental', changing),
    toggle('last', '-z', 'End with fundamental', changing),
    toggle('spread', '-m', 'Distribute partials in space', changing),
    toggle('all', '-x', 'Change all possible partials', changing),
    toggle('together', '-j', 'Move partials together', changing)
  ];
  const spikes = [
    integer('atk', 'Spike attack', [0, 16], 4, 'samples', fractal),
    number('ea', 'Attack exponent', [.25, 4], 1, '', fractal),
    integer('dec', 'Spike decay', [0, 64], 20, 'samples', fractal),
    number('ed', 'Decay exponent', [.25, 4], 1, '', fractal),
    curve('atoh', 'Spike group on/off ratio', [.1, 1], .5, 'ratio', {...fractal, group: 'Spike spacing'}),
    curve('gtow', 'Group to wave ratio', [.1, 1], .5, 'ratio', {...fractal, group: 'Spike spacing'}),
    curve('rnd', 'Spike randomisation', [0, 1], 0, '', option('-r', fractal)),
    integer('flv', 'Fractal level', [0, 256], 0, '', option('-f', fractal)),
    toggle('even', '-e', 'Even spike placement', fractal)
  ];
  const chaos = [
    pitch('forcing', 'Forcing frequency', [.1, 200], 80, 'Hz', {native: 'frq', ...duffing}),
    curve('damping', 'Damping', [.15, 2], .5, '', duffing),
    number('k', 'Linear coefficient', [-10, 10], 1, '', duffing),
    number('b', 'Cubic coefficient', [20, 50], 30, '', duffing)
  ];
  process('Newsynth', 'newsynth', 'synthesis', {
    intro: 'Generate additive spectra, wave packets, changing partials, fractal spikes, or a Duffing oscillator.',
    modes: ['Additive spectrum', 'Wave packets', 'Changing partials', 'Fractal spikes', 'Duffing oscillator'].map(label => ({label})),
    timeline: duration(), params: [
      SYNTH_SETTINGS.rateField('srate'),
      pitch('frq', 'Fundamental frequency', [.001, 10000], 220, 'Hz', {modes: [1, 2, 3, 4]}),
      ...packets, ...partials, ...spikes, ...chaos
    ],
    // Spectrum editor: multislider per timepoint, timepoint strip and heat map, kept in sync with the datafile text.
    modules: [{...text('spectrum', 'spectrum', 'Partial envelopes', 'time from 0 s, increasing partials ≥ 1 and signed relative levels, equal pair count per line',
      '0 1 1 2 .5 3 .25 4 .125\n', {modes: [1, 2, 3]}), use: 'spectrum', title: 'Spectrum (partial levels at timepoints)',
      // CDP mode 1 (tone generation) needs partial 1 first on every line; frq is read at each timepoint's time for the Nyquist check.
      firstPartial: ctx => ctx.mode === 1 ? 1 : null, rate: ctx => ctx.state.sr,
      fundamental: (ctx, t) => ctx.curves?.valueAt('frq', t),
      help: 'CDP scales all levels so that the loudest is 1.'}],
    dataPanel: true,
    argv: [tableArg('spectrum'), 'sr', '@duration', 'frq', ...[...packets, ...partials, ...spikes, ...chaos].map(p => p.id)],
    rollLookupRate: ({state}) => state.sr,
    check(state, ctx) {
      if (!(ctx.duration > 0)) return 'Enter a positive output duration.';
      if (ctx.mode < 4 && !rowsIn(ctx, 'spectrum').length) return 'Enter at least one spectrum row.';
      if (ctx.mode === 4 && state.even && ctx.curves.highest('rnd') > 0) return 'Choose even spike placement or spike randomisation.';
      if (ctx.mode < 4 && ctx.module('spectrum').text().split(/\r?\n/).some(line => line.length > 7998)) return 'CDP fault: a spectrum line is longer than 7998 characters, which CDP would split. Use fewer partials or shorter numbers.';
      if (Math.round(ctx.duration * state.sr) * (ctx.mode === 3 ? state.chans : 1) > 0x7fffffff) return 'CDP fault: the output exceeds the native sample count.';
      return '';
    },
    // Mode 3 needs a duration of more than twice the change interval.
    curveCheck({highest, ctx, duration}) {
      if (ctx.mode === 3 && highest('rate') * 2 >= duration) return 'Mean change interval must be shorter than half the duration.';
      return '';
    },
    convertLegacy(p, saved) { if (typeof saved.fields?.spectrum?.value === 'string') p.spectrum = saved.fields.spectrum.value; return p; },
    notes: [{id: 'NEWSYNTH-001', text: 'Total output samples use a signed integer. The editor checks the duration, rate and channel count together.'},
      {id: 'NEWSYNTH-002', text: 'CDP reads each line of the spectrum datafile into an 8000-byte buffer (fgets in handle_the_special_data, dev/science/synthesis.c). A longer line is split and read as two lines. The editor blocks lines longer than 7998 characters.'}]
  });
})();
