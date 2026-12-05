(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitearpeg', 'hilite', 'arpeg', {
    ...S.result('HiliteArpeg analysis'),
    intro: "Sweep a frequency band through the spectrum to select, boost or sustain partials.",
    params: [
      {id: 'wave', native: 'wave', type: 'choice', desc: 'Sweep waveform',
        rangeText: '1 downramp, 2 sine, 3 saw, 4 upramp, subject to mode',
        options: ['Downramp', 'Sine', 'Saw', 'Upramp'], optionValues: [1, 2, 3, 4], init: 2},
      S.curve('rate', 'Sweep rate', [0, (d, r, c, a) => 1 / S.hop(d, r, c, a)], 1, 'sweeps/s', {rangeText: '0 to the analysis frame rate'}),
      S.number('U', 'Start phase', [0, 1], null, '', {flag: '-p', optional: true, note: 'blank uses CDP default'}),
      S.curve('X', 'Lowest sweep frequency', [5, S.nyq], 5, 'Hz', {rangeText: '5 Hz to Nyquist', flag: '-l'}),
      S.curve('Y', 'Highest sweep frequency', [5, S.nyq], S.nyq, 'Hz', {rangeText: '5 Hz to Nyquist', flag: '-h'}),
      S.curve('Z', 'Sweep bandwidth', [S.width, S.nyq], S.width, 'Hz', {rangeText: 'one channel width to Nyquist', flag: '-b', modes: [1, 2, 3, 4, 7, 8]}),
      S.curve('A', 'Arpeggio gain', [0, 10000], 10, '', {flag: '-a'}),
      S.number('k', 'Sustain decay exponent', [.02, 50], 1, '', {flag: '-N', modes: [1, 2, 3, 4]}),
      S.curve('S', 'Sustain length', [1, S.frames], (d, r, c, a) => Math.min(3, S.frames(d, r, c, a)), 'frames', {rangeText: '1 to the frame count', flag: '-s', integer: true, modes: [1, 2, 3, 4]}),
      S.toggle('track', '-T', 'Track source frequency during sustain', {modes: [1, 2, 3, 4]}),
      S.toggle('wait', '-K', 'Wait for sustain to end before retrigger', {modes: [1, 2, 3, 4]})],
    argv: ['wave', 'rate', 'U', 'X', 'Y', 'Z', 'A', 'k', 'S', 'track', 'wait'],
    modes: S.modes('Band only', 'Boost band', 'Below then boost', 'Above then boost',
      'Below only', 'Above only', 'Below once', 'Above once'),
    check: (s, c) => {
      if ((c.mode === 3 || c.mode === 7) && s.wave === 1) return 'This mode does not accept a downramp.';
      if ((c.mode === 4 || c.mode === 8) && s.wave === 4) return 'This mode does not accept an upramp.';
      if ((c.mode === 4 || c.mode === 8) && [2, 3].includes(s.wave) && s.U !== null && s.U < .5)
        return 'A sine or saw must start at phase 0.5 or later in this mode.';
      return '';
    }
  });
})();
