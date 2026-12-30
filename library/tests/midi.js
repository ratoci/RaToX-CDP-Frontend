// MIDI import test: the file reader, the reduction to one line, and the import in the pages that use it.
//
//   node library/tests/midi.js                 all checks (about 40 seconds)
//   node library/tests/midi.js --shots <dir>   also save screenshots of the dialog and of the imported roll
//
// The MIDI files are written here byte by byte, so every expected value is known. The page checks load a file
// through the "Import MIDI" button, read the preset back, and on one generator page render the line and measure
// its pitches. Exit code 1 if a check fails.
const fs = require('fs'), path = require('path');
const {launch} = require('./browser.js');
const ROOT = path.resolve(__dirname, '..', '..'), LIB = path.join(ROOT, 'library');
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
let failed = 0, passed = 0;
function same(name, got, want) {
  const close = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-5 :
    Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((v, i) => close(v, b[i])) : a === b;
  if (close(got, want)) passed++; else { failed++; console.log('FAIL ' + name + '\n  got  ' + JSON.stringify(got) + '\n  want ' + JSON.stringify(want)); }
}

// ------------------------------------------------------------ a small MIDI file writer
const vlq = n => { const out = [n & 127]; while (n >>= 7) out.unshift(n & 127 | 128); return out; };
const u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], u16 = n => [n >> 8, n & 255], text = s => [...Buffer.from(s)];
// events: [tick, bytes]; note events of one tick are written ends first.
function chunk(events) {
  let last = 0; const body = [];
  for (const [t, bytes] of [...events].sort((a, b) => a[0] - b[0])) { body.push(...vlq(t - last), ...bytes); last = t; }
  body.push(0, 0xff, 0x2f, 0); return [...text('MTrk'), ...u32(body.length), ...body];
}
const name = s => [0, [0xff, 3, text(s).length, ...text(s)]], tempo = (tick, bpm) => { const us = Math.round(60e6 / bpm); return [tick, [0xff, 0x51, 3, us >> 16, us >> 8 & 255, us & 255]]; };
// notes: [start, length, pitch, velocity] in ticks
const notes = (list, ch = 1) => [...list.map(([t, d, p]) => [t + d, [0x80 | ch - 1, p, 0]]), ...list.map(([t, , p, v = 100]) => [t, [0x90 | ch - 1, p, v]])];
const file = (tracks, format = 1, division = 480) => Buffer.from([...text('MThd'), ...u32(6), ...u16(format), ...u16(tracks.length), ...u16(division), ...tracks.flatMap(chunk)]);

// Four notes at 120 BPM (one beat = 0.5 s) after one beat of rest: C4, E4, G4 (half as long, then a rest) and C5.
const MELODY = [[480, 480, 60], [960, 480, 64], [1440, 240, 67, 64], [1920, 960, 72]];
const melody = file([[tempo(0, 120), name('Conductor')], [name('Melody'), ...notes(MELODY)], [name('Chords'), ...notes([[480, 960, 48], [480, 960, 55], [480, 1920, 52]], 2)], [name('Drums'), ...notes([[0, 100, 36], [480, 100, 38]], 10)]]);

(async () => {
  // ------------------------------------------------------------ reader and line, run in Node from the library file
  const code = fs.readFileSync(path.join(LIB, 'cdp-lib', 'cdp-lib.js'), 'utf8');
  const {readMidi, midiLine} = new Function(code.slice(code.indexOf('function readMidi('), code.indexOf('// The import dialog. opts')) + 'return {readMidi, midiLine};')();
  const read = b => readMidi(new Uint8Array(b)), list = t => t.notes.map(n => [n.t, n.p, n.vel, n.dur]);
  let r = read(melody);
  same('tracks', r.map(t => t.name), ['Melody', 'Chords', 'Drums']); same('channels', r.map(t => t.channel), [1, 2, 10]); same('tempo', r.bpm, 120);
  same('notes', list(r[0]), [[.5, 60, 100, .5], [1, 64, 100, .5], [1.5, 67, 64, .25], [2, 72, 100, 1]]);
  r = read(file([[name('Song'), ...notes([[0, 480, 60]], 1), ...notes([[0, 480, 40]], 2)]], 0));
  same('format 0 is split by channel', r.map(t => [t.name, t.notes[0].p]), [['Song · channel 1', 60], ['Song · channel 2', 40]]);
  r = read(file([[tempo(0, 60), tempo(480, 120), ...notes([[0, 480, 60], [480, 480, 62], [960, 480, 64]])]]));
  same('tempo change', list(r[0]).map(n => n[0]), [0, 1, 1.5]); same('no single tempo', r.bpm, null);
  r = read(file([[[0, [0x90, 60, 90]], [480, [60, 0]], [480, [62, 90]], [960, [62, 0]]]]));   // running status, note-on with velocity 0
  same('running status', list(r[0]), [[0, 60, 90, .5], [.5, 62, 90, .5]]);
  // A system exclusive message (3 data bytes) before the tempo and the notes must be skipped exactly.
  r = read(file([[[0, [0xf0, 3, 1, 2, 0xf7]], tempo(0, 60), ...notes([[480, 480, 60]])]]));
  same('system exclusive', [r.bpm, list(r[0])], [60, [[1, 60, 100, 1]]]);
  same('SMPTE time (25 frames, 40 ticks)', list(read(file([notes([[500, 250, 60]])], 1, 0xe728))[0]), [[.5, 60, 100, .25]]);
  let error = ''; try { read(Buffer.from('RIFF0000WAVEfmt ')); } catch (e) { error = e.message; } same('not a MIDI file', error, 'not a MIDI file');
  try { read(melody.subarray(0, 60)); passed++; } catch (e) { failed++; console.log('FAIL truncated file: ' + e.message); }
  const line = (rows, pick) => midiLine(rows.map(([t, dur, p]) => ({t, dur, p})), pick).map(n => [n.t, n.p]);
  const poly = [[0, 2, 48], [0, 1, 60], [.5, .25, 72], [3, 1, 50]];
  same('highest', line(poly, 'high'), [[0, 60], [.5, 72], [.75, 60], [1, 48], [3, 50]]);
  same('lowest', line(poly, 'low'), [[0, 48], [2, 48], [3, 50]].filter((_, i) => i !== 1));
  same('most recent', line(poly, 'last'), [[0, 60], [.5, 72], [.75, 60], [1, 48], [3, 50]]);
  same('repeated note keeps its onset', line([[0, .4, 60], [.5, .4, 60]]), [[0, 60], [.5, 60]]);
  same('legato overlap and spread chord', line([[0, .52, 67], [.5, .5, 60], [1, .5, 48], [1.01, .5, 52]]), [[0, 67], [.5, 60], [1, 52]]);

  // ------------------------------------------------------------ pages
  const browser = await launch();
  const open = async page => {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 1000}, deviceScaleFactor: shots ? 2 : 1});
    await ctx.route('http://localhost:8765/**', route => {
      const f = path.join(LIB, new URL(route.request().url()).pathname.slice(1));
      if (!fs.existsSync(f)) return route.fulfill({status: 404, body: ''});
      return route.fulfill({body: fs.readFileSync(f), contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : 'text/javascript'});
    });
    const pg = await ctx.newPage(); pg.on('pageerror', e => { failed++; console.log('FAIL ' + page + ' script error: ' + e.message); });
    await pg.goto('http://localhost:8765/' + page + '.html'); await pg.waitForFunction(() => window.CDP?.page); return pg;
  };
  const wav = f => path.join(__dirname, 'wav', f), mid = (buffer, n = 'test.mid') => ({name: n, mimeType: 'audio/midi', buffer});
  const lane = (pg, id) => pg.evaluate(id => { const a = CDP.page.preset().automation; return {duration: a.duration, bpm: a.bpm, roll: a.pitchRoll, points: a.parameters[id].points, axis: a.parameters[id].axis}; }, id);
  const shot = async (pg, n, at) => { if (shots && at) await pg.evaluate(id => document.getElementById(id).closest('.graph').scrollIntoView(), at); if (shots) await pg.screenshot({path: path.join(shots, n + '.png')}); };

  await Promise.all([
    // An interval lane on a page whose timeline is the source: the duration never changes.
    (async () => {
      const pg = await open('Speed'); await pg.setInputFiles('#file', wav('mono-a.wav')); await pg.waitForFunction(() => !document.getElementById('render').disabled);
      await pg.selectOption('#mode', '2'); same('Speed: button hidden outside the roll', await pg.isVisible('#semitmidiButton'), false);
      await pg.selectOption('#semitmode', 'roll'); same('Speed: button shown in the roll', await pg.isVisible('#semitmidiButton'), true);
      const d = (await lane(pg, 'semit')).duration;
      await pg.setInputFiles('#semitmidi', mid(melody)); await pg.waitForSelector('#midiDialog[open]');
      same('Speed: times offered', await pg.$$eval('#midiTiming option', o => o.map(x => x.value)), ['keep', 'scale']);
      same('Speed: tracks', await pg.$$eval('#midiTrack option', o => o.map(x => x.textContent)), ['Melody · 4 notes', 'Chords · 3 notes', 'Drums (channel 10, percussion) · 2 notes', 'All tracks except percussion · 7 notes']);
      await pg.fill('#midiPitch', '62'); await pg.selectOption('#midiTiming', 'scale'); await shot(pg, 'speed-dialog'); await pg.click('#midiGo');
      let l = await lane(pg, 'semit');
      same('Speed: fitted notes', l.points, [[0, -2], [d * .2, 2], [d * .4, 5], [d * .6, 10]]); same('Speed: duration kept', l.duration, d);
      await pg.setInputFiles('#semitmidi', mid(melody)); await pg.waitForSelector('#midiDialog[open]'); await pg.click('#midiGo');
      l = await lane(pg, 'semit'); same('Speed: notes after the end are cut', l.points, [[0, 0], [.5, 4], [1, 7], [1.5, 12]].filter(n => n[0] < d));
      await pg.click('#render'); await pg.waitForFunction(() => /^Rendered|failed/.test(document.getElementById('status').textContent), null, {timeout: 60000});
      same('Speed: renders', /^Rendered/.test(await pg.textContent('#status')), true); await shot(pg, 'speed-roll', 'semit');
      await pg.setInputFiles('#semitmidi', mid(Buffer.from('not midi at all'), 'x.mid')); await pg.waitForFunction(() => /MIDI import/.test(document.getElementById('presetmsg').textContent));
      same('Speed: wrong file', await pg.textContent('#presetmsg'), 'MIDI import: not a MIDI file.');
    })(),
    // A generator page: the duration follows the file, and the rendered sound has the written pitches.
    (async () => {
      const pg = await open('Wave'), id = await pg.evaluate(() => [...document.querySelectorAll('[id$="midiButton"]')][0].id.replace('midiButton', ''));
      await pg.selectOption('#' + id + 'mode', 'roll'); await pg.setInputFiles('#' + id + 'midi', mid(melody)); await pg.waitForSelector('#midiDialog[open]');
      await pg.fill('#midiPitch', '12'); await pg.click('#midiGo');
      const l = await lane(pg, id), hz = m => 440 * 2 ** ((m - 69) / 12);
      same('Wave: length and tempo of the file', [l.duration, l.bpm], [2.5, 120]); same('Wave: notes', l.points, [[0, hz(72)], [.5, hz(76)], [1, hz(79)], [1.5, hz(84)]]);
      await pg.waitForFunction(() => !document.getElementById('render').disabled); await pg.click('#render');
      await pg.waitForFunction(() => /^Rendered|failed/.test(document.getElementById('status').textContent), null, {timeout: 60000});
      // Upward zero crossings between two points well inside each note give its frequency.
      const got = await pg.evaluate(spans => { const r = CDP.page.result, x = r.samples; return spans.map(([a, b]) => {
        const z = []; for (let i = Math.round(a * r.rate); i < b * r.rate; i++) if (x[i - 1] < 0 && x[i] >= 0) z.push(i - x[i] / (x[i] - x[i - 1]));
        return (z.length - 1) * r.rate / (z.at(-1) - z[0]); }); }, [[.1, .4], [.6, .9], [1.1, 1.4], [1.6, 2.3]]);
      const cents = got.map((f, i) => 1200 * Math.log2(f / hz([72, 76, 79, 84][i]))); console.log('Wave: rendered pitches differ from the file by ' + cents.map(c => c.toFixed(3)).join(', ') + ' cents');
      same('Wave: rendered pitches', cents.every(c => Math.abs(c) < 1), true); await shot(pg, 'wave-roll', id);
    })(),
    // SEQUENCE: chords stay chords; a second import can be added.
    (async () => {
      const pg = await open('Sequence'); await pg.setInputFiles('#file', wav('mono-a.wav')); await pg.waitForTimeout(500);
      await pg.setInputFiles('#loadMidi', mid(melody)); await pg.waitForSelector('#midiDialog[open]'); await pg.selectOption('#midiTrack', '1'); await pg.click('#midiGo');
      const events = () => pg.evaluate(() => CDP.page.preset().events.map(e => [e.timeSeconds, e.semitones, e.gain]));
      const g = Number((100 / 127).toFixed(9));
      same('Sequence: chord', await events(), [[0, -12, g], [0, -8, g], [0, -5, g]]);
      await pg.setInputFiles('#loadMidi', mid(melody)); await pg.waitForSelector('#midiDialog[open]'); await pg.selectOption('#midi-existing', 'add'); await pg.uncheck('#midi-velocity'); await pg.click('#midiGo');
      same('Sequence: melody added', (await events()).filter(e => e[2] === 1), [[0, 0, 1], [.5, 4, 1], [1, 7, 1], [1.5, 12, 1]]);
      await pg.click('#render'); await pg.waitForFunction(() => /^Rendered|failed/.test(document.getElementById('status').textContent), null, {timeout: 60000});
      same('Sequence: renders', /^Rendered/.test(await pg.textContent('#status')), true); await shot(pg, 'sequence');
    })(),
    // SEQUENCE2: the chosen source, target MIDI pitch and note length.
    (async () => {
      const pg = await open('Sequence2'); await pg.setInputFiles('#loadMidi', mid(melody)); await pg.waitForFunction(() => /MIDI import/.test(document.getElementById('feedback').textContent));
      await pg.setInputFiles('#file', [wav('mono-a.wav'), wav('mono-b.wav')]); await pg.waitForFunction(() => document.querySelectorAll('#palette button').length === 2);
      await pg.click('#palette button:nth-child(2)'); await pg.setInputFiles('#loadMidi', mid(melody)); await pg.waitForSelector('#midiDialog[open]'); await pg.click('#midiGo');
      const p = await pg.evaluate(() => { const p = CDP.page.preset(); return p.parameters.events.map(e => [e.sourceId === p.sources[1].id ? 2 : 1, e.timeSeconds, e.midiPitch, e.durationSeconds]); });
      same('Sequence2: events', p, [[2, 0, 60, .5], [2, .5, 64, .5], [2, 1, 67, .25], [2, 1.5, 72, 1]].map((e, i) => p[i]?.[3] === null ? [...e.slice(0, 3), null] : e));
      same('Sequence2: a short note limits the sound', p[2][3], .25);
      await pg.click('#render'); await pg.waitForFunction(() => /^Rendered|failed/.test(document.getElementById('status').textContent), null, {timeout: 60000});
      same('Sequence2: renders', /^Rendered/.test(await pg.textContent('#status')), true);
    })(),
    // The Texture editor uses the same reader.
    (async () => {
      const pg = await open('TextureDecorated'); await pg.setInputFiles('#txmidi', mid(melody)); await pg.waitForFunction(() => document.querySelectorAll('#txmidiTrack option').length === 3); passed++;
    })(),
  ]);
  await browser.close();
  console.log(failed ? failed + ' failed, ' + passed + ' passed.' : 'All passed (' + passed + ' checks).'); process.exit(failed ? 1 : 0);
})();
