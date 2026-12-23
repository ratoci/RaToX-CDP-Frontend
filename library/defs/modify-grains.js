// MODIFY BRASSAGE and SAUSAGE · the grain parameters both programs share (GRS_* in the CDP8 source).
// Ranges and defaults from cdp2k/tklib1.c (BRASSAGE, SAUSAGE), argument types from cdp2k/parstruct.c: every grain
// parameter is "D" (number or breakpoint file); -r and -j are "D", -l "d", -c "i". Breakpoint times are source
// times (granula1.c reads the tables at the input position).
window.MODIFY_GRAINS = (() => {
  const ms = d => d * 1000;
  const pitchMax = (_d, rate) => 12 * Math.log2(rate / 2 / 10);   // LOG2(nyquist / MIN_LIKELY_PITCH) × 12
  const curve = (id, native, desc, range, init, extra = {}) => ({id, native, type: 'curve', desc, range, init, ...extra});
  // The sixteen grain parameters, in CDP's order. `modes`: the modes that use each one (BRASSAGE; SAUSAGE has no modes).
  function params(m = {}) {
    const all = m.all, full = m.full, six = m.six;
    const on = list => all ? undefined : list;
    return [
      curve('velocity', 'velocity', 'Speed of advance in the source', [0, 32767], 1, {rangeText: '0–32767, 1 = original speed, 0 = frozen (needs outlength)', view: [0, 4], modes: on([2, 6, 7])}),
      curve('density', 'density', 'Grain overlap', [2e-6, 16384], 2, {rangeText: '0.000002–16384, below 1 leaves gaps', view: [0, 8], modes: on([6, 7])}),
      curve('hvelocity', 'hvelocity', 'Speed of advance, high limit', [0, 32767], 1, {view: [0, 4], modes: on(full)}),
      curve('hdensity', 'hdensity', 'Grain overlap, high limit', [(_d, r) => 1 / r, 16383.5], 2, {rangeText: '1/sample rate–16383.5', view: [0, 8], modes: on(full)}),
      curve('grainsize', 'grainsize', 'Grain size', [2, ms], 50, {unit: 'ms', rangeText: '2 ms–source duration, more than bsplice + esplice', view: [0, 200], modes: on([4, 6, 7])}),
      curve('pitch', 'pitchshift', 'Pitch shift', [(d, r) => -pitchMax(d, r), pitchMax], 0, {unit: 'semitones',
        rangeText: '± 12 × log2(nyquist ÷ 10) semitones (±133.3 at 44.1 kHz)', view: [-24, 24], pitch: 'st', glissando: true, rollTransitions: true, modes: on([1, 6, 7])}),
      curve('amp', 'amp', 'Grain gain', [0, 1], 1, {modes: on([3, 6, 7])}),
      curve('space', 'space', 'Stereo position', [0, 16], .5, {rangeText: '0 = left, 1 = right (CDP accepts 0–16)', view: [0, 1], modes: on(six)}),
      curve('bsplice', 'bsplice', 'Grain start splice', [1, d => ms(d) / 2], 5, {unit: 'ms', rangeText: '1 ms–half the source duration', view: [0, 25], modes: on(six)}),
      curve('esplice', 'esplice', 'Grain end splice', [1, d => ms(d) / 2], 5, {unit: 'ms', rangeText: '1 ms–half the source duration', view: [0, 25], modes: on(six)}),
      curve('hgrainsize', 'hgrainsize', 'Grain size, high limit', [2, ms], 50, {unit: 'ms', rangeText: '2 ms–source duration', view: [0, 200], modes: on(full)}),
      curve('hpitch', 'hpitchshift', 'Pitch shift, high limit', [(d, r) => -pitchMax(d, r), pitchMax], 0, {unit: 'semitones', rangeText: '± 12 × log2(nyquist ÷ 10) semitones', view: [-24, 24], pitch: 'st', glissando: true, rollTransitions: true, modes: on(full)}),
      curve('hamp', 'hamp', 'Grain gain, high limit', [0, 1], 1, {modes: on(full)}),
      curve('hspace', 'hspace', 'Stereo position, high limit', [0, 16], .5, {rangeText: '0 = left, 1 = right (CDP accepts 0–16)', view: [0, 1], modes: on(full)}),
      curve('hbsplice', 'hbsplice', 'Grain start splice, high limit', [1, d => ms(d) / 2], 5, {unit: 'ms', rangeText: '1 ms–half the source duration', view: [0, 25], modes: on(full)}),
      curve('hesplice', 'hesplice', 'Grain end splice, high limit', [1, d => ms(d) / 2], 5, {unit: 'ms', rangeText: '1 ms–half the source duration', view: [0, 25], modes: on(full)})
    ];
  }
  // Options of BRASSAGE modes 6–7 and SAUSAGE.
  function flags(m = {}) {
    const on = list => m.all ? undefined : list;
    return [
      curve('range', 'range', 'Search range for the next grain, before the current source position', [0, d => 2 * ms(d)], 0,
        {flag: '-r', unit: 'ms', rangeText: '0 ms–twice the source duration', view: [0, 200], modes: on([4, 6, 7])}),
      curve('jitter', 'jitter', 'Random shift of grain positions', [0, 1], .5, {flag: '-j', modes: on([6, 7])}),
      {id: 'outlen', native: 'outlength', flag: '-l', type: 'number', desc: 'Maximum output length', unit: 's', range: [0, 32767],
        rangeText: '0 = off; needed when velocity reaches 0', init: 0, modes: on([6, 7])},
      {id: 'channel', native: 'channel', flag: '-c', type: 'integer', desc: 'Work on one channel of a stereo source', range: [-16, 16],
        rangeText: '0 = all, 1 or 2 = that channel; CDP accepts −16 to 16', init: 0, modes: on([6, 7])},
      {id: 'decel', flag: '-d', type: 'switch', desc: 'No-deceleration flag (-d; accepted, has no effect in CDP8)', modes: on(m.decel)},
      {id: 'expsplice', flag: '-x', type: 'switch', desc: 'Exponential splices (-x; default linear)', modes: on([6, 7])},
      {id: 'nointerp', flag: '-n', type: 'switch', desc: 'No interpolation for pitch values, quick but rough (-n)', modes: on([6, 7])}
    ];
  }
  const ORDER = ['velocity', 'density', 'hvelocity', 'hdensity', 'grainsize', 'pitch', 'amp', 'space', 'bsplice', 'esplice',
    'hgrainsize', 'hpitch', 'hamp', 'hspace', 'hbsplice', 'hesplice'];
  const PAIRS = [['velocity', 'hvelocity', 'Speed of advance'], ['density', 'hdensity', 'Grain overlap'], ['grainsize', 'hgrainsize', 'Grain size'],
    ['pitch', 'hpitch', 'Pitch shift'], ['amp', 'hamp', 'Grain gain'], ['space', 'hspace', 'Stereo position'],
    ['bsplice', 'hbsplice', 'Start splice'], ['esplice', 'hesplice', 'End splice']];
  // Grains must be longer than their two splices (CDP: "grainsize must be > 2 * splicelen"). Checked on fixed values.
  function spliceCheck(c) {
    const v = id => c.curves?.lane(id) && !c.curves.lane(id).curve ? c.curves.lane(id).value : null;
    for (const [g, b, e] of [['grainsize', 'bsplice', 'esplice'], ['hgrainsize', 'hbsplice', 'hesplice']]) {
      const [gs, bs, es] = [v(g), v(b), v(e)];
      if (gs !== null && bs !== null && es !== null && gs <= bs + es) return 'Grain size (' + g + ') must be longer than its two splices together (' + b + ' + ' + e + ').';
    }
    return '';
  }
  // With a velocity of 0 the reading does not advance, so a maximum output length is required.
  function velocityCheck(s, c) {
    const lane = c.curves?.lane('velocity');
    if (!lane) return '';
    const zero = c.curves.rows('velocity').some(n => n.v <= 0);
    return zero && !(s.outlen > 0) ? 'Velocity reaches 0: give a maximum output length (-l outlength).' : '';
  }
  return {params, flags, ORDER, PAIRS, spliceCheck, velocityCheck};
})();
