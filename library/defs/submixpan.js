// MIX_PAN: tklib1.c MAX_PANNING = 256; mixshuf0.c panmix reads the curve at the entry time.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE;
  CDP.process(R.page('PAN', {
    intro: 'Sets each sound’s pan position from a fixed value or the pan curve at its entry time. The amber line in the maquette shows the requested pan; CDP’s result is drawn separately.',
    dataPanel: 'editor', timeline: {init: 4, range: [.01, 32767], label: () => 'Pan curve authoring span (s)', sectionTitle: 'Pan positions'},
    modules: R.modules({panCurve: 'pan'}, [{use: 'panLane', lane: 'pan'}]),
    params: [{id: 'pan', native: 'PAN', type: 'curve', desc: 'Pan position', range: [-256, 256],
      rangeText: '−256 to 256; −1 = left, 1 = right, beyond speakers = quieter', init: 0, view: [-1.5, 1.5]}],
    argv: ['@module:maquette', '@out', 'pan'],
    notes: [
      S.note('Entry-time pan', 'CDP reads the value at each sound’s absolute entry time, holding its position for the entire sound. It does not pan continuously within the sound. Positions outside the Maquette display’s ±1.5 range remain editable in the Pan lane. Stereo channels are placed at the same position, with their levels averaged and halved.'),
      S.note('SUBMIX-021', 'Engine fault (mixshuf0.c panmix). CDP treats every four-word line as stereo, even when it names a mono sound. It writes seven words with channel count 1, an invalid standard mixfile. Give mono lines an explicit pan word before rendering to avoid this fault. The original output text is available for inspection.'),
      S.note('SUBMIX-022', 'Engine fault (mixshuf0.c panmix). For stereo lines, CDP reads levels with atof instead of the dB-aware level reader. Negative dB levels become negative linear gains, which SUBMIX MIX refuses. Convert stereo levels to linear gains before PAN to avoid this fault.'),
      S.note('Text output', 'Comments and muted lines are discarded. The output is the native mixfile, not a rendered sound.')
    ]
  }));
})();
