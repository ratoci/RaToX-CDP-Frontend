// SPECFNU+ · the SPECFNU page with the Formant map (defs/specfnu-map.js). Same processId, controls and command as the plain
// page (specfnu-common.js); presets move between the two. Pilot: modes 6, 9, 12, 17. A WAV source is analysed with pvoc anal 1.
SPECFNU.define({
  key: 'specfnuplus', title: 'SPECFNU+', onlyModes: [6, 9, 12, 17], firstMode: 6, downloadSuffix: 'specfnu',
  sourceFile: CDP.analysisSource.wav,
  intro: 'SPECFNU with a formant map: CDP\'s own formant tracks (specfnu mode 21) and pitch over the spectrogram, edited on the map. ' +
    'The command and the render are those of the plain Specfnu page. Pilot modes: 6 suppress, 9 move formants to, 12 transpose under formants, 17 quantise pitch.',
  modules: [...SPECFNU.baseModules, {use: 'formantMap'}]
});
