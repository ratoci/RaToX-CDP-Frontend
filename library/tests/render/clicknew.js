const assert = require('node:assert/strict');
function clickSignal(data, onsets, rate) {
  let end = 0, first;
  for (const time of onsets) {
    const start = Math.round(time * rate) * 2, pulse = data.subarray(start, start + 42);
    if (data.subarray(end, start).some(v => v !== 0) || pulse.length !== 42 || !pulse.some(v => v !== 0)) return false;
    if (first && !pulse.equals(first)) return false;
    first = pulse;
    end = start + 42;
  }
  return data.length === end;
}

module.exports = {
  program: 'clicknew', generator: true,
  compareAudio(a, b, scenario) {
    // CLICKNEW generates one random click from the clock and reuses it at every onset.
    const times = scenario.preset?.clickOnsets ?? [0, .25, .5, .75], rate = scenario.parameters?.sr ?? 44100;
    return clickSignal(a, times, rate) && clickSignal(b, times, rate);
  },
  afterRender: async (page, scenario) => {
    const last = (scenario.preset?.clickOnsets ?? [0, .25, .5, .75]).at(-1);
    const frames = await page.evaluate(() => CDP.page.result.samples.length);
    assert.equal(frames, Math.round(last * (scenario.parameters?.sr ?? 44100)) + 21);
  },
  list: [
    {name: 'four onsets at 44.1 kHz', argv: ['clicks', '/out.wav', '/click-times.txt', '44100'],
      tables: {'/click-times.txt': '0\n0.25\n0.5\n0.75\n'}},
    {name: 'delayed single onset at 48 kHz', parameters: {sr: 48000}, preset: {clickOnsets: [.1]},
      argv: ['clicks', '/out.wav', '/click-times.txt', '48000'], tables: {'/click-times.txt': '0.1\n'}},
    {name: 'no onsets', preset: {clickOnsets: []}, problem: 'Enter at least one click onset.'},
    {name: 'descending onsets rejected before the native parser', preset: {clickOnsets: [.2, .1]},
      problem: 'Click onsets must be strictly increasing and between 0 and 32767 seconds (upper limit excluded).'},
    {name: 'overlapping clicks blocked', preset: {clickOnsets: [0, .0001]},
      problem: 'CDP fault CLICKNEW-002: consecutive clicks need at least 21 frames between them at the selected sample rate.'},
    {name: 'invalid float output blocked', parameters: {float: true},
      problem: 'CDP fault CLICKNEW-001: float output contains invalid samples. Choose 16-bit PCM.'}
  ]
};
