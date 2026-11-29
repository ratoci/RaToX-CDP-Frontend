const envelope = {path: '/in.evl', selector: '#envel-in-evl'};
const envelopeWav = {path: '/other.wav', selector: '#envel-other-wav', wav: 'stereo.wav'};
const shape = [[0, .15], [.2, .85], [.6, .24], [1.2, .93], [1.6, .4], [2, .2]];
const db = [[0, -35], [.4, -2], [1.2, -18], [2, -48]];
const automation = points => ({curve: true, points});
const dataPanel = true;
module.exports = {envelope, envelopeWav, shape, db, automation, dataPanel};
