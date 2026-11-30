// NEWDELAY · definition for cdp-lib
// CDP: newdelay newdelay infile outfile midipitch mix feedback
// CDP8 dev/new/newdelay.c: "Ddd"; midipitch from MIDI of 0.1 Hz (−76.4) to MIDI of the nyquist, default 30;
// mix 0.001–1 (0.5); feedback −1 to 1 (0.7). The delay time is one period of the given pitch.
(function () {
  const D = window.MODIFY_COMMON;
  const midi = hz => 69 + 12 * Math.log2(hz / 440);
  CDP.process({
    key: 'newdelay', ...MODIFY_CMD('newdelay', 'newdelay'), title: 'NEWDELAY', processId: 'cdp.newdelay.newdelay',
    paths: D.paths('NEWDELAY', 'newdelay newdelay'), manual: 'newdelay', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'A delay line whose delay time is set as a pitch: the delay is one period of that pitch, so with feedback the sound resonates at it. The pitch may change over time.',
    params: [
      {id: 'pitch', native: 'midipitch', type: 'curve', desc: 'Pitch of the delay', unit: 'MIDI', range: [midi(.1), (_d, r) => midi(r / 2)],
        rangeText: 'MIDI −76.4 (0.1 Hz) to the MIDI pitch of the nyquist', init: 30, view: [0, 108], pitch: 'midi', glissando: true, rollTransitions: true},
      {id: 'mix', native: 'mix', type: 'number', desc: 'Delayed signal in the mix', range: [.001, 1], rangeText: '0.001–1', init: .5},
      {id: 'feedback', native: 'feedback', type: 'number', desc: 'Feedback, gives the resonance', range: [-1, 1], rangeText: '−1 to 1', init: .7}
    ],
    argv: ['pitch', 'mix', 'feedback'],
    notes: [D.note('NEWDELAY-001', 'The delay time is one period of the given pitch (1 ÷ frequency): MIDI 30 (46.2 Hz) is 21.6 ms, MIDI 69 is 2.27 ms; the lowest pitch, MIDI −76.4, is a 10 s delay.')],
    readout: (s, c) => { const p = c.curves?.atCursor('pitch'); return Number.isFinite(p) ? 'Delay at the cursor: ' + (1000 / (440 * 2 ** ((p - 69) / 12))).toPrecision(5) + ' ms' : ''; }
  });
})();
