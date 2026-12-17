// TRANSIT LIST render scenarios (shared helpers: transit-common.js).
const {scenarios, speed} = require('./transit-common');
module.exports = {...scenarios([
  {name: 'mode 4, the page writes the list file from the cards', mode: 4, prep: [speed('/t1.wav', 3), speed('/t2.wav', 7)],
    argv: ['list', '4', '/list.txt', '/out.mmx', '1.5', '3', '85', '0.9'], tables: {'/list.txt': '/in.wav\n/t1.wav\n/t2.wav\n'}},
  {name: 'mode 3, focus 6', mode: 3, parameters: {focus: 6}, prep: [speed('/t1.wav', 3), speed('/t2.wav', 7)],
    argv: ['list', '3', '/list.txt', '/out.mmx', '6', '3', '85', '0.9']}
]), dataPanel: true};
