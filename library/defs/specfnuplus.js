// SPECFNU+ · the SPECFNU page with the Formant map (defs/specfnu-map.js). Same processId, controls and command as the plain
// page (specfnu-common.js); presets move between the two. All modes except 20 (SPECFNU-003). A WAV source is analysed with pvoc anal 1.
SPECFNU.define({
  key: 'specfnuplus', title: 'SPECFNU+', onlyModes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23], firstMode: 6, downloadSuffix: 'specfnu',
  sourceFile: CDP.analysisSource.wav,
  intro: 'SPECFNU with a formant map: CDP\'s own formant tracks (specfnu mode 21) and pitch over the spectrogram, edited on the map. ' +
    'The command and the render are those of the plain Specfnu page. Mode 20 (viewable pseudo-sound file) is only on the plain page (SPECFNU-003); the map shows the formant peaks instead.',
  modules: [...SPECFNU.baseModules, {use: 'formantMap'}]
});
