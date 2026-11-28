const {envelope, shape, db, automation} = require('./envel-fixtures.cjs');
module.exports = key => {
  const binaryIn = key.startsWith('envto'), binaryOut = key.endsWith('toenv');
  const out = binaryOut ? '/out.evl' : '/out.txt';
  return {
    program: 'envel', generator: true, dataPanel: true, binaryResult: binaryOut,
    ...(binaryIn ? {assets: [envelope]} : {}),
    list: [binaryIn
      ? {name: 'read CDP-generated binary envelope', parameters: {reduce: .005}, argv: [key, '/in.evl', out, '-d0.005']}
      : {name: 'convert a drawn breakpoint envelope', automation: {shape: automation(key.startsWith('db') ? db : shape)},
        argv: [key, '/shape.txt', out, ...(binaryOut ? ['20'] : [])]}]
  };
};
