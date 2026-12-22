(() => {
  const {$} = CDP.util;
  const number = (id, desc, range, init, unit, options = {}) => ({id, native: id, desc, type: 'number', range, init, unit, ...options});
  const choice = (id, label, options, extra = {}) => ({id, label, type: 'choice', options, init: 0, ...extra});
  const positions = [
    number('startpos', 'Start position', [0, 1], 0, 'turns', {rangeText: '0–1 turns, 0 and 1 = front'}),
    number('endpos', 'End position', [-Number.MAX_VALUE, Number.MAX_VALUE], 1, 'turns',
      {rangeText: 'any finite turns, above start = clockwise, below start = anticlockwise, equal = fixed'})
  ];
  const mono = (_s, {source}) => source && source.channels !== 1 ? 'The input sound must be mono.' : '';
  function page(key, def) {
    CDP.process({
      key, title: key.toUpperCase(), processId: 'cdp.' + key, manual: key, program: key,
      engine: [key], standaloneEngine: key, output: '', sourceCheck: mono,
      paths: {cdp: 'Time domain › M-C TOOLKIT › ' + key.toUpperCase(), command: key},
      outPattern: '^out\\.(wav|amb)$', ...def,
      modules: [...(def.modules || []), {use: 'multichannelMonitor'}]
    });
  }
  CDP.modules.abfSoundSource = () => ({
    mountSource() {
      const file = $('file');
      file.accept = '.wav,.wave,.amb,audio/wav';
      file.setAttribute('aria-label', 'Load Ambisonic WAV or AMB');
      file.parentElement.firstChild.textContent = 'Load WAV or AMB';
    }
  });
  CDP.modules.abfNativeResult = (ctx, {active}) => ({
    rendered(data) {
      if (!active(ctx.state)) { $('download').textContent = 'Download WAV'; return; }
      const name = ctx.source.name.replace(/\.[^.]+$/, '') + '-' + ctx.key + '.amb';
      ctx.showResult(data.out, {filename: name, downloadText: 'Download AMB'});
    }
  });
  const orbitNote = {id: 'MCTOOLKIT-ABF-003', text: 'externals/mctools/abfpan.cpp and abfpan2.cpp use endpos minus startpos to set the direction. Endpos 0.25 moves anticlockwise from startpos 0.5 even though endpos is positive.'};
  window.ABF_PLAIN = {page, choice, number, positions, orbitNote};
})();
