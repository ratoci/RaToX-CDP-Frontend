// SUBMIX pages share the engine selection. A replacement must accept the same commands.
window.SUBMIX_KERNEL = {
  name: 'CDP8 SUBMIX (cdp-wasm 0.7.0)',
  engines: {submix: ['submix']}
};
window.SUBMIX_CMD = (program, argv0) => ({program, argv0, engine: window.SUBMIX_KERNEL.engines[program] || [program]});

window.SUBMIX_COMMON = {
  note: (id, text) => ({id, text}),
  paths: (name, command) => ({cdp: 'Time domain › SUBMIX › ' + name, command}),
  sources: (check, options = {}) => ({use: 'labelledSources',
    roles: ['First sound (sndfile1)', 'Second sound (sndfile2)'], swap: true, check, ...options}),
  // A time field; CDP's default is left out of the command.
  time: (id, flag, desc, hi, rangeText, init = 0) => ({
    id, flag, native: id, desc, type: 'number', unit: 's', range: [0, hi], rangeText, init,
    omitWhen: state => typeof init === 'number' && state[id] === init,
    value: state => CDP.util.cdpNumber(state[id])
  })
};
