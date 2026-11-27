// FILTER BANK and BANKFRQS · the band frequencies CDP computes from mode, lofrq, hifrq and param.
// A port of setup_internal_fltbankn_params() and count_filters() (fltpcon.c) and calc_frqs() (fltprepro.c), checked
// against BANKFRQS in cdp-wasm 0.7.0 to six decimals. Scatter (-s) is not applied: CDP draws it at random (BANK-004).
window.BANK_FRQS = function (mode, lof, hif, param) {
  if (lof > hif) [lof, hif] = [hif, lof];                      // CDP swaps an inverted range
  const off = mode === 4 ? param : 0, step = mode === 6 ? Math.pow(1.05946309436, param) : 0;
  let cnt = mode === 5 ? Math.round(param) : 0, f;
  switch (mode) {
    case 1: case 4: f = lof; while (f + off < hif) { cnt++; f = lof * (cnt + 1); } break;
    case 2: f = lof; while (f < hif) { cnt++; f = lof * (cnt * 2 + 1); } break;
    case 3: f = hif; while (f > lof) { cnt++; f = hif / (cnt + 1); } break;
    case 6: f = lof; while (f < hif) { cnt++; f *= step; } break;
  }
  if (cnt > 2000) return {hz: [], problem: 'CDP would stop: “Too many filters [' + cnt + ']: max 2000”. Narrow the frequency range' + (mode === 6 ? ' or widen the interval.' : '.')};
  if (cnt < 1) return {hz: [], problem: 'CDP would stop: “Too few filters in range specified.” ' + (mode === 4 ? 'lofrq + offset must lie below hifrq.' : 'Widen the frequency range.')};
  const hz = [];
  for (let n = 0; n < cnt; n++) {
    switch (mode) {
      case 5: hz.push(lof * Math.pow(hif / lof, n * (1 / cnt))); break;
      case 6: hz.push(n ? hz[n - 1] * step : lof); break;
      case 1: case 4: hz.push(n ? lof * (n + 1) + off : lof); break;   // the first band has no offset (BANK-002)
      case 2: hz.push(n ? lof * (n * 2 + 1) : lof); break;
      case 3: hz.push(n ? hif / (n + 1) : hif); break;
    }
  }
  return {hz, problem: ''};
};
window.BANK_PARAM = (s, mode) => mode === 4 ? s.offset : mode === 5 ? s.count : mode === 6 ? s.interval : 0;
