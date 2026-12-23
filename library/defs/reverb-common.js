// Common field and file definitions for REVERB and ROOMVERB, which share the early-reflection file format.
const REVERB_FIELDS = (() => {
  const number = (id, desc, range, init, extra = {}) => ({id, native: id, type: 'number', desc, range, init, ...extra});
  const switchField = (id, flag, desc, init = false) => ({id, flag, type: 'switch', desc, init});
  const early = {use: 'textFile', key: 'early', flag: '-e', file: '/early.txt',
    label: 'Early reflections (-e, one time in seconds and amplitude above 0 to 1 per line)',
    init: '; Time (s) and amplitude\n0.015 1\n0.035 0.5\n0.050 0.25\n', activeWhen: s => s.customEarly, loadFromPanel: true};
  const fields = [
    {id: 'channels', native: 'channels', flag: '-c', type: 'integer', desc: 'Output channels', range: [1, 16], init: 2, common: 'channels'},
    switchField('customEarly', '-e', 'Use an early reflections file'),
    switchField('float', '-f', 'Floating-point output', true),
    number('lowcut', 'Input low cut', [0, Infinity], 0, {flag: '-L', unit: 'Hz', rangeText: '0 = off, otherwise positive Hz', omitWhen: s => !s.lowcut}),
    number('highcut', 'Input high cut', [0, Infinity], 0, {flag: '-H', unit: 'Hz', rangeText: '0 = off, otherwise positive Hz', omitWhen: s => !s.highcut}),
    number('trtime', 'Tail', [0, Infinity], 1, {unit: 's', rangeText: '0 s or more', common: 'duration'})
  ];
  const mix = number('mix', 'Dry proportion', [0, 1], .4, {rangeText: '0 to below 1'});
  const lpfreq = (factor, label) => number('lpfreq', 'Reverb input low-pass cutoff', [0, (_d, rate) => rate * factor],
    0, {unit: 'Hz', rangeText: '0 = off, up to ' + label + ' of Nyquist'});
  // Puts the flags before the file names, where these programs expect them.
  function command(cmd) {
    const [input, output, ...args] = cmd.argv;
    const flags = args.filter(arg => arg.startsWith('-'));
    return {...cmd, argv: [...flags, input, output, ...args.filter(arg => !arg.startsWith('-'))]};
  }
  function check(s, ctx) {
    if (s.lowcut && s.highcut && s.lowcut >= s.highcut) return 'Input high cut (-H) must be above input low cut (-L).';
    const text = ctx.command().tables['/early.txt'];
    if (text !== undefined) {
      const rows = text.split(/\r?\n/).filter(line => line && !line.startsWith(';'));
      if (!rows.length) return 'The early reflections file needs at least one reflection.';
    }
    return '';
  }
  const sourceCheck = (_s, ctx) => ctx.source.channels > 2 ? 'CDP requires a mono or stereo source.' : '';
  return {number, switchField, early, fields, mix, lpfreq, command, check, sourceCheck};
})();
