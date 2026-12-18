module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true, dataPanel: true,
  list: [
    {name: 'Region in seconds', mode: 1},
    {name: 'Region in sample frames', mode: 2, paste: {path: '/regions.txt', text: '1000 3000\n'}},
    {name: 'Reject an empty file', mode: 1, paste: {path: '/regions.txt', text: '; empty\n'}, problem: /No data in textdata file/},
    {name: 'Reject unpaired boundaries', mode: 1, paste: {path: '/regions.txt', text: '0.5\n'}, problem: /not paired correctly/},
    {name: 'Reject out-of-range boundaries', mode: 1, paste: {path: '/regions.txt', text: '0 900\n'}, problem: /Time in datafile out of range/},
    {name: 'Reject identical boundaries', mode: 1, paste: {path: '/regions.txt', text: '0.1 0.1\n'}, problem: /Times in datafile equivalent/},
    {name: 'Reject reversed boundaries', mode: 1, paste: {path: '/regions.txt', text: '0.2 0.1\n'}, problem: /Times in datafile reversed/}
  ]
};
