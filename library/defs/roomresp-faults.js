// ROOMRESP engine fault layer. The cubic allocation and indexing use a signed int in CDP.
const ROOMRESP_FAULTS = {
  check(s) {
    if ((2 * s.nrefs + 1) ** 3 > 2147483647) {
      return 'ROOMRESP-003: This reflection count overflows CDP’s mirrored-room index.';
    }
    return '';
  },
  notes: [
    {id: 'ROOMRESP-001', text: 'The -r comparison mixes seconds with sample indices. It removes taps at identical sample positions but does not enforce the requested millisecond separation. The page sends -r unchanged and shows the actual file.'},
    {id: 'ROOMRESP-002', text: 'CDP rejects liveness 0. It also tests the source length coordinate in place of the width and height when checking their lower bounds. This page requires the source and listener to be inside the room.'},
    {id: 'ROOMRESP-003', text: 'The allocation and indexing count is (2 × nrefs + 1)³ in a signed integer. The page blocks overflow. It can still take substantial memory and time at high counts.'}
  ]
};
