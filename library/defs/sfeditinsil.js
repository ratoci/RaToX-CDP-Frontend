// SFEDIT INSIL · definition for cdp-lib
// CDP: sfedit insil mode infile outfile time duration [-wsplice] [-o] [-s]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count; time and duration 0 to the source length in the mode's unit
// (cdp2k/tklib1.c, EDIT_INSERTSIL); splice 0–5000 ms, default 15.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditinsil', ...SFEDIT_CMD('sfedit', 'insil'), title: 'SFEDIT INSIL', processId: 'cdp.sfedit.insil',
    paths: S.paths('INSIL', 'sfedit insil'), manual: 'sfeditinsil', output: '-f', dataPanel: true,
    intro: 'Inserts silence at a time in the source: either pushing the rest of the sound later, or (-o) replacing the sound for the length of the silence.',
    modes: S.UNIT_MODES,
    params: [...S.time('time', 'time', 'Time at which the silence starts', .5), ...S.time('dur', 'duration', 'Length of the silence', .3, {rangeText: '0 to source duration'}), S.splice(),
      {id: 'over', flag: '-o', type: 'switch', desc: 'Overwrite the sound with the silence (-o; default: push it apart)'},
      {id: 'keep', flag: '-s', type: 'switch', desc: 'Keep silence written past the end of the sound (-s)'}],
    markers: [S.marker('time', 'Silence')],
    argv: m => [S.tid('time', m), S.tid('dur', m), 'splice', 'over', 'keep'],
    check: (s, c) => S.secondsOf(s, c, 'dur') > 0 ? '' : 'The duration must be above 0.'
  });
})();
