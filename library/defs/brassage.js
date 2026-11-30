// MODIFY BRASSAGE · definition for cdp-lib
// CDP: modify brassage 1 infile outfile pitchshift
//      modify brassage 2 infile outfile velocity
//      modify brassage 3 infile outfile density pitch amp [-rrange]
//      modify brassage 4 infile outfile grainsize [-rrange]
//      modify brassage 5 infile outfile density [-d]
//      modify brassage 6 infile outfile velocity density grainsize pitchshift amp space bsplice esplice
//                       [-rrange] [-jjitter] [-loutlength] [-cchannel] [-d] [-x] [-n]
//      modify brassage 7 infile outfile velocity density hvelocity hdensity grainsize pitchshift amp space bsplice esplice
//                       hgrainsize hpitchshift hamp hspace hbsplice hesplice [-rrange] [-jjitter] [-loutlength] [-cchannel] [-d] [-x] [-n]
// Shared grain parameters: defs/modify-grains.js. Mode-specific ranges (REVERB, GRANULATE) are separate fields here.
(function () {
  const D = window.MODIFY_COMMON, G = window.MODIFY_GRAINS;
  const base = G.params({full: [7], six: [6, 7]});
  const flags = G.flags({decel: [5, 6, 7]});
  CDP.process({
    key: 'brassage', ...MODIFY_CMD('modify', 'brassage'), title: 'BRASSAGE', processId: 'cdp.modify.brassage',
    paths: D.paths('BRASSAGE', 'modify brassage'), manual: 'brassage', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Cuts the source into short grains and reassembles them. The modes give one control each (pitch, speed, density, grain size) or, in modes 6 and 7, every grain parameter; mode 7 gives each a low and a high limit, and each grain takes a random value between them.',
    modes: [{label: 'Pitch shift (PITCHSHIFT)'}, {label: 'Time stretch (TIMESTRETCH)'}, {label: 'Reverb (REVERB)'}, {label: 'Scramble (SCRAMBLE)'},
      {label: 'Granulate (GRANULATE)'}, {label: 'Brassage (BRASSAGE)'}, {label: 'All parameters with ranges (FULL MONTY)'}],
    params: [
      ...base,
      // Mode 3 (REVERB): density 2–16384 (default 8), pitch ±0.33 semitones, search range 0–50 ms.
      {id: 'density3', native: 'density', type: 'curve', desc: 'Grain overlap', range: [2, 16384], rangeText: '2–16384', init: 8, view: [0, 32], modes: [3]},
      {id: 'pitch3', native: 'pitch', type: 'curve', desc: 'Pitch spread', unit: 'semitones', range: [-.33, .33], rangeText: '−0.33 to 0.33 semitones', init: 0, pitch: 'st', snapInit: 0, glissando: true, rollTransitions: true, modes: [3]},
      {id: 'range3', native: 'range', flag: '-r', type: 'curve', desc: 'Search range for the next grain', unit: 'ms', range: [0, 50], rangeText: '0–50 ms', init: 0, modes: [3]},
      // Mode 5 (GRANULATE): density FLTERR–2 (default 2).
      {id: 'density5', native: 'density', type: 'curve', desc: 'Grain overlap', range: [2e-6, 2], rangeText: '0.000002–2, below 1 leaves gaps', init: 2, modes: [5]},
      ...flags
    ],
    modules: [{use: 'grainRanges', modes: [7], pairs: G.PAIRS}],
    argv: m => ({
      1: ['pitch'], 2: ['velocity'], 3: ['density3', 'pitch3', 'amp', 'range3'], 4: ['grainsize', 'range'], 5: ['density5', 'decel'],
      6: ['velocity', 'density', 'grainsize', 'pitch', 'amp', 'space', 'bsplice', 'esplice', 'range', 'jitter', 'outlen', 'channel', 'decel', 'expsplice', 'nointerp'],
      7: [...G.ORDER, 'range', 'jitter', 'outlen', 'channel', 'decel', 'expsplice', 'nointerp']
    })[m],
    check(s, c) {
      if (c.mode >= 6) return G.spliceCheck(c) || G.velocityCheck(s, c) || (c.source && c.source.channels === 1 && s.channel > 0 ? 'A mono source has no channel to extract: set channel (-c) to 0.' : '');
      if (c.mode === 2) return G.velocityCheck({outlen: 0}, c) ? 'Velocity reaches 0: in mode 2 there is no output length, so velocity must stay above 0.' : '';
      return '';
    },
    notes: [
      D.note('BRASSAGE-001', 'Engine. The channel option (-c) accepts −16 to 16, and the manual describes negative values as multichannel output. This build has no multichannel BRASSAGE: a negative value still gives stereo output.'),
      D.note('BRASSAGE-002', 'Engine. The -d flag is read but has no effect in CDP8 (GRS_NO_DECCEL is never used). The page offers it because CDP accepts it.'),
      D.note('BRASSAGE-003', 'Engine. The lower grain size limit for modes 1, 2 and 4 is meant to be 10 ms, but a missing break in the source lets every mode accept 2 ms.'),
      D.note('BRASSAGE-004', 'Output channels: modes 1, 2, 4 and 5 keep the channel count of the source; modes 3, 6 and 7 write stereo (a stereo source is mixed to mono before the grains are placed).')
    ]
  });
})();
