// Plain MULTICHANNEL controls: each state key names a native parameter.
(() => {
  const field = (type, id, desc, range, init, opts = {}) => ({id, native: id, desc, type, range, init, ...opts});
  const number = (...args) => field('number', ...args);
  const integer = (...args) => field('integer', ...args);
  const curve = (...args) => field('curve', ...args);
  const toggle = (id, flag, desc, opts = {}) => ({id, flag, desc, type: 'switch', ...opts});
  const modes = (...labels) => labels.map(label => ({label}));
  const text = (key, label, init, modes) => ({use: 'textFile', key, file: '/' + key + '.txt', label, init, modes, loadFromPanel: true});
  // Reads rows of numbers from text. Reading of a row stops at the first word that is not a number, as in CDP.
  const rows = text => text.split(/\r?\n/).map(row => row.trim()).filter(row => row && !row.startsWith(';')).map(row => {
    const values = [];
    for (const token of row.split(/\s+/)) {
      if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) break;
      values.push(Number(token));
    }
    return values;
  });
  const checkMono = (_s, ctx) => ctx.source.channels === 1 ? '' : 'CDP: “Input must be mono.”';
  const sourceSlots = (count, channels) => ({use: 'labelledSources', roles: Array.from({length: count}, (_, i) =>
    'Sound ' + (i + 1) + ' (infile' + (i + 1) + ', ' + (channels === 1 ? 'mono' : 'stereo') + ')'),
    check: sources => sources.some(s => s.channels !== channels) ? 'CDP: “Input sounds must be ' + (channels === 1 ? 'mono' : 'stereo') + '.”' : ''});
  // Registers one MULTICHANNEL page and groups its automated lanes.
  function define(key, program, argv0, title, def) {
    const groups = {};
    for (const p of def.params.filter(p => p.type === 'curve')) (groups[p.group || 'Other parameters'] ??= []).push(p.id);
    CDP.process({key, title, program, argv0, engine: [program], manual: key, dataPanel: true,
      paths: {cdp: 'Time domain › MULTICHANNEL › ' + title, command: program + ' ' + argv0},
      timeline: {sourceClock: true}, groups: {musical: groups}, refreshInitials: true,
      modules: [{use: 'multichannelMonitor'}], ...def,
      intro: def.intro + (def.introSuffix ?? ' Plain faithful page. A dedicated interface for this process is planned.')});   // introSuffix: the + pages' own note
  }
  window.MCHAN_OWN = {number, integer, curve, toggle, modes, text, rows, checkMono, sourceSlots, define};
})();
