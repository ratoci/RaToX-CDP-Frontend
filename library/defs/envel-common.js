// Parameter and command conventions shared by the ENVEL family.
const ENVEL = (() => {
  const number = (id, native, desc, range, init, options = {}) =>
    ({id, native, desc, range, init, type: 'number', ...options});
  const integer = (id, native, desc, range, init, options) =>
    number(id, native, desc, range, init, {type: 'integer', ...options});
  const curve = (id, native, desc, range, init, options) =>
    number(id, native, desc, range, init, {type: 'curve', ...options});
  const choice = (id, label, choices, init = 0, options = {}) =>
    ({id, label, type: 'choice', options: choices, args: choices.map((_, i) => String(i)), init, ...options});
  const shape = (id, native, desc, options) =>
    choice(id, desc + ' (' + native + ', 0 = linear, 1 = exponential)', ['Linear', 'Exponential'], 1, options);
  const timeType = choice('times', 'Time units (-t times, 0–2)', ['Seconds', 'Interleaved samples', 'Sample frames'],
    0, {args: ['-t0', '-t1', '-t2']});
  // Converts seconds to the unit CDP reads: samples, frames or seconds.
  const timeValue = (s, id, ctx) => {
    const value = s[id];
    return value * (s.times === 1 ? ctx.rate * ctx.source.channels : s.times === 2 ? ctx.rate : 1);
  };
  const window = (upper = d => d * 1000, options = {}) =>
    number('window', 'wsize', 'Envelope window', [5, upper], 20,
      {unit: 'ms', rangeText: typeof upper === 'number' ? '5–' + upper + ' ms' : '5 ms to input duration', ...options});
  const reduce = (modes) => number('reduce', 'datareduce', 'Breakpoint reduction error', [0, 1], .0002, {flag: '-d', modes});
  const input = (name, modes, wavModes) => ({use: 'envelInput', files: [
    ...(wavModes ? [{path: '/other.wav', label: 'Load envelope-source WAV', modes: wavModes, accept: '.wav,.wave,audio/wav'}] : []),
    {path: '/in.evl', label: 'Load ' + name + ' (.evl)', modes, accept: '.evl'}
  ]});
  const output = (name, binary, textModes, report) => ({use: 'envelOutput', key: 'textResult', name, binary, textModes, report});
  const textOutput = name => ({use: 'textResult', name: name + '.txt', label: 'Breakpoints written by CDP'});
  // An envelope drawn as a lane and always sent to CDP as a breakpoint file, in dB or gain.
  const table = (id, native, decibels, options = {}) =>
    curve(id, native, decibels ? 'Envelope level' : 'Envelope gain', decibels ? [-96, 0] : [0, 1], decibels ? -6 : .7, {
      unit: decibels ? 'dB' : 'linear', group: 'Envelope', alwaysFile: true,
      initialPoints: d => [[0, decibels ? -40 : .2], [.2 * d, decibels ? -3 : .9], [d, decibels ? -36 : .3]],
      ...options
    });
  const presentTable = (ctx, id) => ctx.command().tables['/' + id + '.txt'];
  // Time of the last row of an envelope table.
  function tableDuration(ctx, id) {
    const rows = presentTable(ctx, id).split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean);
    return Number(rows.at(-1)?.split(/\s+/)[0]);
  }
  const extendedDuration = d => Math.max(.01, d);
  const sourceClock = {sourceClock: true, label: () => 'Source seconds'};
  const tableClock = {init: () => 2, label: () => 'Envelope authoring span (s)'};
  const waveOut = () => '-f/out.wav', textOut = () => '/out.txt', envOut = () => '/out.evl';
  const textPattern = '^out\\.txt$', envPattern = '^out\\.evl$';
  // Registers one ENVEL page with the shared path line and engine.
  function define(key, config) {
    const {program = 'envel', argv0 = key, title = key.toUpperCase(), ...def} = config;
    CDP.process({
      key, program, argv0, title, processId: 'cdp.' + program + '.' + key,
      paths: {cdp: 'Time domain › ENVEL › ' + title, command: program + ' ' + argv0},
      manual: key, engine: [program], dataPanel: true, output: '-f', plotsBesideTimeline: true,
      ...def
    });
  }
  return {number, integer, curve, choice, shape, timeType, timeValue, window, reduce, input, output, textOutput,
    table, tableDuration, extendedDuration, sourceClock, tableClock, waveOut, textOut, envOut, textPattern, envPattern, define};
})();
