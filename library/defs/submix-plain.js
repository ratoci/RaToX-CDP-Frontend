(() => {
  const common = SUBMIX_COMMON;
  const rows = text => (text || '').split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean)
    .map(line => line.split(/\s+/).map(Number));
  const text = (key, label, init) => ({use: 'textFile', key, label, init, file: '/' + key + '.txt', loadFromPanel: true});
  // The input list for processes that take many sounds with the same channel count.
  const many = () => common.sources(files => {
    const bad = files.findIndex(file => file.channels !== files[0].channels);
    return bad >= 0 ? 'Sound ' + (bad + 1) + ' must have the same number of channels as sound 1.' : '';
  }, {min: 2, swap: false, more: n => 'Sound ' + n + ' (insndfile' + n + ')'});
  const count = {id: 'count', native: 'count', desc: 'Number of intermediate sounds', type: 'integer', range: [1, 999], init: 3};
  // Registers one SUBMIX page.
  function process(argv0, def) {
    const title = 'SUBMIX ' + argv0.toUpperCase(), key = 'submix' + argv0;
    CDP.process({key, title, processId: 'cdp.submix.' + argv0, manual: key, ...SUBMIX_CMD('submix', argv0),
      paths: common.paths(argv0.toUpperCase(), 'submix ' + argv0), params: [], argv: [], output: '', ...def});
  }
  window.SUBMIX_PLAIN = {process, rows, text, many, count, numbered: '^out[0-9]{3}\\.wav$'};
})();
