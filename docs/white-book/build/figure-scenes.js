// The scenes of make-figures.js: page, sounds, settings, and `part`: the first and last pixel row to show.
const bank = rows => rows.map(([pitch, level]) => ({pitch, level, unit: 'gain'}));
const MIX = 'vox01.wav 0 1 1 -0.7\nmono-a.wav 0.6 1 0.5 0.2\nvox01.wav 1.5 1 0.8 0.75\nmono-b.wav 2.2 1 0.6 -0.35\nstereo.wav 3.1 2 0.4 L 0.4 R\nvox01.wav 4.3 1 1 0\n';
module.exports = {
  'page-envspeak': {page: 'EnvSpeak.html', files: [['#file', 'vox01.wav']]},
  'index': {page: 'index.html', part: [0, 1036]},
  'curves-brownian': {page: 'Brownian.html', part: [1480, 2580], files: [['#file', 'cycle-100.wav']], settings: {duration: 20, automation: {tick: {curve: true, points: [[0, .3], [8, .05], [14, .05], [20, .4]]}, plo: {curve: true, points: [[0, 48], [10, 40], [20, 55]]}, sstep: {curve: true, points: [[0, 0], [20, .8]]}}}},
  'walk-brownian': {page: 'Brownian.html', part: [380, 1258], files: [['#file', 'cycle-100.wav']], settings: {automation: {tick: {value: .1}}}},
  'roll-speed': {page: 'Speed.html', part: [584, 1290], files: [['#file', 'vox01.wav']], settings: {mode: 2, timeline: {rolls: {semit: true}}, automation: {semit: {curve: true, points: [[0, 0], [.25, 5], [.5, 3], [.8, -4], [1.05, 7]], slides: [null, null, ['linear', .12], null, null]}}}},
  'filter-userbank': {page: 'Userbank.html', part: [380, 1510], files: [['#file', 'vox01.wav']], settings: {mode: 1, preset: {filterBank: bank([[220, 1], [440, .6], [663, .8], [1100, .4], [1760, .3], [3200, .2]])}}},
  'specfnu-plus': {page: 'SpecfnuPlus.html', part: [235, 875], files: [['#file', 'vox01.wav']], settings: {mode: 6}},
  'mchanpan-spiral': {page: 'Mchanpan.html', part: [620, 1585], files: [['#file', 'mono-a.wav']], settings: {preset: {spatialTimepointEditor: '0 1 1\n1.2 7 1\n2.4 4 1\n3 2 -1\n'}}},
  'crystal': {page: 'Crystal.html', part: [572, 1665], files: [['#file', 'cycle-100.wav']]},
  'spin-plus': {page: 'SpinPlus.html?program=stereo', part: [500, 1230], files: [['#file', 'stereo.wav']], settings: {automation: {rate: {curve: true, points: [[0, .3], [2, 1.4]]}}}},
  'maquette': {page: 'SubmixMix.html', part: [120, 1132], files: [['#mqSounds', ['vox01.wav', 'mono-a.wav', 'mono-b.wav', 'stereo.wav']]],
    act: pg => pg.evaluate(t => CDP.page.module('maquette').setText(t), MIX)},
  'texture': {page: 'TextureDecorated.html', part: [522, 1436], files: [['#file', ['mono-a.wav', 'mono-b.wav']]], settings: {mode: 1, duration: 8}},
};
