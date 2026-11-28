const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'envel', wav: 'stereo.wav', dataPanel: true,
  list: [{name: 'rescale a drawn one-second gain envelope to a stereo source', duration: 1,
    automation: {shape: automation([[0, .25], [.4, .8], [1, 0]])}, argv: ['scaled', '/in.wav', '/shape.txt', '-f/out.wav']}]
};
