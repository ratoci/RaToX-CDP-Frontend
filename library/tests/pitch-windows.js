const assert = require('node:assert/strict');

const midiHz = note => 440 * 2 ** ((note - 69) / 12);

function pitchWindows(points, duration, toHz = value => value) {
  return points.map(([start, value], i) => {
    const length = (points[i + 1]?.[0] ?? duration) - start;
    return [start + length * .2, start + length * .8, toHz(value)];
  });
}

function peakNear(window, rate, hz) {
  // Allow for native period rounding and noise-band width. Measure output energy,
  // including for packets and narrow-band noise that have irregular zero crossings.
  return Math.max(...[.98, .99, 1, 1.01, 1.02].map(ratio => {
    const coefficient = 2 * Math.cos(2 * Math.PI * hz * ratio / rate);
    let previous = 0, older = 0;
    for (const sample of window) {
      const next = sample + coefficient * previous - older;
      older = previous;
      previous = next;
    }
    return previous ** 2 + older ** 2 - coefficient * previous * older;
  }));
}

function checkPitchWindows(samples, rate, windows) {
  const candidates = [...new Set(windows.flatMap(([, , pitches]) => pitches))];
  return windows.map(([from, to, pitches]) => {
    const start = Math.round(from * rate), end = Math.round(to * rate);
    assert(end <= samples.length, 'render reaches pitch window at ' + from + ' s');
    const window = samples.slice(start, end).map((v, i) => v * (.5 - .5 * Math.cos(2 * Math.PI * i / (end - start - 1))));
    const expected = Array.isArray(pitches) ? pitches : [pitches];
    const powers = candidates.map(hz => peakNear(window, rate, hz));
    const own = powers.filter((_, i) => expected.includes(candidates[i]));
    const others = powers.filter((_, i) => !expected.includes(candidates[i]));
    assert(Math.min(...own) > Math.max(0, ...others) * 1.2,
      'expected ' + expected.map(hz => hz.toFixed(2)).join(', ') + ' Hz from ' + from + ' to ' + to + ' s, measured powers ' + powers.map(value => value.toPrecision(3)).join(', '));
    return pitches;
  });
}

async function checkPagePitches(page, windows) {
  const {samples, rate} = await page.evaluate(() => {
    const {samples, rate} = CDP.page.result;
    return {samples: Array.from(samples), rate};
  });
  return checkPitchWindows(samples, rate, windows);
}

module.exports = {midiHz, pitchWindows, checkPitchWindows, checkPagePitches};
