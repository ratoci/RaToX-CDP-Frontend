// PACKET · definition for cdp-lib
// CDP: packet packet 1 infile outfile times mindur narrowing centring [-n|-f] [-s]
//      packet packet 2 infile outfile times dur    narrowing centring [-n|-f] [-s]
// times: one time or a text file of times. Ranges (new/packet.c): (min)dur 2 ms–half the source duration (50);
// narrowing 0–1000 (1); centring −1 to 1 (0). CDP writes <outfile>0, <outfile>1 … (one per time).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'packet', ...SFEDIT_CMD('packet', 'packet'), title: 'PACKET', processId: 'cdp.packet.packet',
    paths: S.paths('PACKET', 'packet packet'), manual: 'packet', dataPanel: true,
    outputPath: () => '/out.wav', outPattern: '^out\\d+\\.wav$',
    intro: 'Cuts a short wave packet at each given time and gives it a smooth envelope. Mode 1 looks for signal minima around the time to find the packet edges; mode 2 cuts a packet of the given length.',
    modes: [{label: 'Found packet (mindur)'}, {label: 'Forced packet (dur)'}],
    params: [{id: 'dur', native: 'mindur / dur', type: 'number', desc: 'Packet length (mode 1: shortest)', unit: 'ms', range: [2, d => d / 2 * 1000], rangeText: '2 ms to half the source duration', init: 50},
      {id: 'narrowing', native: 'narrowing', type: 'number', desc: 'Narrowing of the envelope', range: [0, 1000], rangeText: '0–1000; below 1 broadens; near 0 clicks', init: 1},
      {id: 'centring', native: 'centring', type: 'number', desc: 'Position of the envelope peak', range: [-1, 1], rangeText: '−1 start, 0 centre, 1 end', init: 0},
      {id: 'norm', flag: '-n', type: 'switch', desc: 'Normalise the packet (-n)'},
      {id: 'force', flag: '-f', type: 'switch', desc: 'Force the wave peaks to the envelope (-f; -n is then ignored)'},
      {id: 'shave', flag: '-s', type: 'switch', desc: 'Shave off leading and trailing silence (-s)'}],
    modules: [{use: 'sourceCuts', file: '/times.txt', label: 'Packet times (times)', min: 1, gap: .001, init: '0.5'},
      {use: 'numberedWavs', label: 'Packet'}],
    argv: ['@module:sourceCuts', 'dur', 'narrowing', 'centring', 'norm', 'force', 'shave'],
    check: s => s.norm && s.force ? 'Choose -n or -f, not both.' : '',
    notes: [S.note('PACKET-001', 'CDP adds a number to the output name, one file per time, from 0 (out0.wav, out1.wav …). The page always writes the times as a text file; CDP also accepts a single number.')]
  });
})();
