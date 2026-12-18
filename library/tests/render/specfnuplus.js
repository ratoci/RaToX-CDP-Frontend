// SPECFNU+ (Formant map page): the pilot modes render the same command as the plain page; afterRender checks the map.
const waitTracks = pg => pg.waitForFunction(() => /windows/.test(document.getElementById('formantStatus').textContent), null, {timeout: 60000});
// Pixel position of formant k (0–3) at the cursor, read from the map's own readout.
async function formantPoint(pg, k) {
  return pg.evaluate(k => {
    const plot = document.getElementById('formantMap');
    plot.scrollIntoView({block: 'center'});
    const r = plot.getBoundingClientRect();
    const hz = Number(document.getElementById('formantReadout').textContent.match(new RegExp('F' + (k + 1) + ' ([\\d.]+)'))[1]);
    const nyq = Number(plot.dataset.nyquist), left = 51, top = 10, bottom = 25;
    const pos = Math.log1p(hz / 20) / Math.log1p(nyq / 20);
    return {x: r.left + left + 2, y: r.top + top + (1 - pos) * (r.height - top - bottom)};
  }, k);
}

module.exports = {
  program: 'specfnu', wav: 'vox01.wav', analysisSource: {flags: ['-c1024']}, binaryModes: [6, 9, 12, 17],
  async afterRender(pg, sc) {
    await waitTracks(pg);
    if (sc.check === 'suppress') {
      const before = await pg.evaluate(() => CDP.page.state.formantlist);
      const p = await formantPoint(pg, 2);
      await pg.mouse.click(p.x, p.y);
      const after = await pg.evaluate(() => CDP.page.state.formantlist);
      if (after === before) throw Error('click on F3 did not change formantlist (' + before + ')');
    }
    if (sc.check === 'copy') {
      await pg.click('#formantCopy');
      const n = await pg.evaluate(() => CDP.page.preset().automation.parameters.frq1.points.length);
      if (n < 5) throw Error('copied track has ' + n + ' points');
    }
    if (sc.check === 'result') {
      await pg.waitForFunction(() => /on the result/.test(document.getElementById('formantStatus').textContent), null, {timeout: 60000});
      if (await pg.$eval('#formantView', s => s.value) !== 'both') throw Error('view did not switch to Both');
    }
    if (sc.check === 'wav') {
      await pg.setInputFiles('#file', require('path').join(__dirname, '..', 'wav', 'vox01.wav'));
      await pg.waitForFunction(() => /\.ana$/.test(document.getElementById('filename').textContent), null, {timeout: 60000});
      await waitTracks(pg);
    }
  },
  list: [
    {name: 'mode 6 suppress, click F3 on the map', mode: 6, check: 'suppress'},
    {name: 'mode 9 move formants to, copy measured F1 track', mode: 9, check: 'copy'},
    {name: 'mode 12 transpose, result analysed on the map', mode: 12, automation: {transpos: {value: 4}}, check: 'result'},
    {name: 'mode 17 quantise to a pitch field', mode: 17, preset: {pitchfield: '#HF\n60 64 67\n'}},
    {name: 'WAV source analysed with pvoc anal 1', mode: 6, check: 'wav'}
  ]
};
