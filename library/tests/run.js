// Test runner: picks what to test from the files changed against main, and runs the pages in parallel.
//
//   node library/tests/run.js            automatic: looks at the changed files and picks the tier
//   node library/tests/run.js --smoke    smoke test only: one scenario on every page
//   node library/tests/run.js --full     the full suite: every scenario on every page
//   node library/tests/run.js --pages Loop,Sorter   these pages in full, nothing else
//
// Other options:
//   --base <ref>      compare against this branch or commit (default: origin/main, else main)
//   -j <n>            number of pages tested at the same time (default: depends on the computer)
//   --save-reports    copy the reports of pages tested in full to library/tests/report-<page>.json
//   --dry-run         print the tier and the page list, run nothing
//   --files a,b       use this list in place of the changed files (with --dry-run: check which tier a change gets)
//
// Tiers (automatic mode):
//   full      a shared file changed (cdp-lib.js, cdp-lib.css, engines/core.js, legal.js, the test runners,
//             the test sounds, serve.py, index.html, package.json), or a file that no page loads.
//   pages     only files that belong to some pages changed (a page, its definition, manual, engine side module,
//             test scenarios, original editor, report): those pages run in full, every other page runs the smoke test.
//   smoke     nothing that a page loads changed (documentation only, or no changes).
// A file "belongs" to the pages that load it: the runner reads the <script>/<link> tags of every page, plus the
// test scenario files and the files they require. When more than half of the pages are affected, it runs full.
//
// How a page passes:
//   render test (tests/render/<page>.js): the test's own verdict (exit code 0, no FAIL line).
//   equivalence test (tests/scenarios/<page>.js): every scenario must give the same result as in the committed
//   report (library/tests/report-<page>.json). A scenario that was "same" and is now DIFF or ERROR fails; a
//   known DIFF must stay the same DIFF. Controls differences must stay the ones in the committed report.
//   Without a committed report, any DIFF or ERROR fails.
//
// Output: one line per page, a summary, and exit code 1 if anything failed.
// Logs and reports of the run: library/tests/out/ (not committed).
const {spawn, execFileSync} = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const ROOT = path.resolve(__dirname, '..', '..');
const LIB = path.join(ROOT, 'library');
const OUT = path.join(__dirname, 'out');
const args = process.argv.slice(2);
const flag = f => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };

// Files every page depends on. A change to any of them runs the full suite.
const GLOBAL = [
  /^library\/cdp-lib\/(cdp-lib\.(js|css)|theme\.js)$/, /^library\/cdp-lib\/engines\/core\.js$/, /^library\/cdp-lib\/legal\.js$/,
  /^library\/tests\/(equiv|render|run|pitch-windows|browser|spectral-wav)\.js$/, /^library\/tests\/wav\//,
  /^library\/index\.html$/, /^library\/tools\/serve\.py$/, /^package(-lock)?\.json$/,
];
// Files that no test reads: documentation, images, generated lint output, archives.
const IGNORED = [
  /\.md$/, /\.png$/, /\.jpe?g$/, /^docs\//, /^archive\//, /^library\/inventory\//, /^library\/single\//,
  /^\.gitignore$/, /^library\/tests\/out\//, /^library\/tools\/(build-single|extract|manual-filter)\.py$/, /^library\/tools\/doc-lint\.js$/,
];

function git(...a) { return execFileSync('git', a, {cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim(); }

// Pages, their test kind and the files each one depends on.
function pages() {
  const list = [];
  for (const f of fs.readdirSync(LIB).filter(f => f.endsWith('.html') && f !== 'index.html').sort()) {
    const name = f.slice(0, -5), key = name.toLowerCase();
    const equiv = path.join(__dirname, 'scenarios', key + '.js'), render = path.join(__dirname, 'render', key + '.js');
    const kind = fs.existsSync(equiv) ? 'equiv' : fs.existsSync(render) ? 'render' : null;
    const deps = new Set(['library/' + f, 'library/tests/report-' + key + '.json']);
    const html = fs.readFileSync(path.join(LIB, f), 'utf8');
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"#?:]+)"/g)) deps.add(path.posix.normalize('library/' + ref));
    if (kind) {
      const scen = kind === 'equiv' ? equiv : render;
      addRequires(scen, deps);
      if (kind === 'equiv') {
        deps.add('reference/originals/' + f);
        const s = fs.readFileSync(scen, 'utf8').match(/newPage:\s*'([^']+)'/);
        if (s) deps.add('library/' + s[1] + '.html');
      }
    }
    list.push({name, key, kind, deps});
  }
  return list;
}
// A scenario file and the local files it requires (one scenario file can reuse another).
function addRequires(file, deps) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  if (deps.has(rel) || !fs.existsSync(file)) return;
  deps.add(rel);
  for (const [, r] of fs.readFileSync(file, 'utf8').matchAll(/require\('(\.{1,2}\/[^']+)'\)/g)) {
    const p = path.resolve(path.dirname(file), r);
    addRequires(fs.existsSync(p) ? p : p + '.js', deps);
  }
}
function changedFiles(base) {
  const mb = git('merge-base', base, 'HEAD');
  const files = new Set([...git('diff', '--name-only', mb).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean));
  return {mergeBase: mb, files: [...files].sort()};
}

// Which tier and which pages to run in full.
function plan(all) {
  if (flag('--full')) return {tier: 'full', reason: '--full', full: all};
  if (flag('--smoke')) return {tier: 'smoke', reason: '--smoke', full: []};
  if (opt('--pages')) {
    const want = opt('--pages').split(',').map(s => s.trim().toLowerCase());
    const sel = all.filter(p => want.includes(p.key));
    const missing = want.filter(w => !sel.some(p => p.key === w));
    if (missing.length) throw Error('unknown page(s): ' + missing.join(', '));
    return {tier: 'pages', reason: '--pages', full: sel, noSmoke: true};
  }
  let base = opt('--base');
  if (!base) { try { git('rev-parse', '--verify', 'origin/main'); base = 'origin/main'; } catch { base = 'main'; } }
  const {files, mergeBase} = opt('--files') ? {files: opt('--files').split(','), mergeBase: '(--files)'} : changedFiles(base);
  const reasons = [], affected = new Set();
  for (const f of files) {
    if (GLOBAL.some(r => r.test(f))) { reasons.push(f + ' (shared)'); continue; }
    const users = all.filter(p => p.deps.has(f));
    if (users.length) { users.forEach(p => affected.add(p)); continue; }
    if (IGNORED.some(r => r.test(f))) continue;
    reasons.push(f + ' (not loaded by any one page)');
  }
  const head = {base, mergeBase: mergeBase.slice(0, 7), changed: files};
  if (reasons.length) return {...head, tier: 'full', reason: reasons.join(', '), full: all};
  if (affected.size > all.length / 2) return {...head, tier: 'full', reason: affected.size + ' of ' + all.length + ' pages affected', full: all};
  if (!affected.size) return {...head, tier: 'smoke', reason: files.length ? 'no file loaded by a page changed' : 'no changes against ' + base, full: []};
  return {...head, tier: 'pages', reason: 'files of ' + [...affected].map(p => p.name).join(', ') + ' changed', full: all.filter(p => affected.has(p))};
}

// Verdict of an equivalence report against the committed one.
function equivStatus(e) { return e.error ? 'ERROR' : e.argvSame && e.tablesSame && e.problemSame && e.jobSame !== false && e.renderSame !== false ? 'same' : 'DIFF'; }
function equivSignature(e) { return JSON.stringify([e.argvNew, e.newProblem, e.tablesSame ? null : e.tablesNew, e.renderSame === false ? e.render?.new : null, e.jobSame === false ? e.jobNew : null]); }
function judgeEquiv(report, baseline) {
  const problems = [];
  const old = baseline ? Object.fromEntries(baseline.scenarios.map(e => [e.name, e])) : {};
  for (const e of report.scenarios) {
    const st = equivStatus(e), b = old[e.name];
    if (st === 'same') continue;
    if (!b) problems.push(st + ' ' + e.name + (baseline ? ' (new scenario)' : ' (no committed report)'));
    else if (equivStatus(b) !== st) problems.push(st + ' ' + e.name + ' (was ' + equivStatus(b) + ')');
    else if (st === 'DIFF' && equivSignature(b) !== equivSignature(e)) problems.push('DIFF ' + e.name + ' changed from the committed DIFF');
    else if (st === 'ERROR' && b.error !== e.error) problems.push('ERROR ' + e.name + ': ' + e.error);
  }
  if (!report.smoke) for (const m of report.controls || []) {
    const real = m.diffs.filter(d => !d.intended).map(d => JSON.stringify(d));
    const known = new Set((baseline?.controls?.find(x => x.mode === m.mode)?.diffs || []).filter(d => !d.intended).map(d => JSON.stringify(d)));
    const fresh = real.filter(d => !known.has(d));
    if (fresh.length) problems.push('mode ' + m.mode + ' controls: ' + fresh.length + ' new difference(s)');
  }
  return problems;
}

function runOne(p, mode) {
  return new Promise(resolve => {
    const t0 = Date.now(), report = path.join(OUT, 'report-' + p.key + (mode === 'smoke' ? '.smoke' : '') + '.json');
    const logFile = path.join(OUT, p.key + (mode === 'smoke' ? '.smoke' : '') + '.log');
    try { fs.unlinkSync(report); } catch {}
    const a = p.kind === 'equiv' ? ['equiv.js', p.name, '--render', '--out', report] : ['render.js', p.name, '--out', report];
    if (mode === 'smoke') a.push('--smoke');
    const child = spawn(process.execPath, a.map((x, i) => i === 0 ? path.join(__dirname, x) : x), {cwd: ROOT});
    let log = '';
    child.stdout.on('data', d => log += d); child.stderr.on('data', d => log += d);
    child.on('close', code => {
      fs.writeFileSync(logFile, log);
      const seconds = (Date.now() - t0) / 1000;
      let problems = [], count = 0;
      if (!fs.existsSync(report)) problems.push('no report written (exit code ' + code + '), see ' + path.relative(ROOT, logFile));
      else {
        const r = JSON.parse(fs.readFileSync(report, 'utf8'));
        count = r.scenarios.length;
        if (p.kind === 'render') { if (code !== 0 || r.failures) problems = r.scenarios.filter(s => s.fail).map(s => 'FAIL ' + s.name + ' · ' + s.fail); if (code !== 0 && !problems.length) problems.push('exit code ' + code); }
        else {
          const basePath = path.join(__dirname, 'report-' + p.key + '.json');
          problems = judgeEquiv(r, fs.existsSync(basePath) ? JSON.parse(fs.readFileSync(basePath, 'utf8')) : null);
          if (code !== 0) problems.push('exit code ' + code);
        }
      }
      resolve({page: p, mode, seconds, count, problems, report});
    });
  });
}

(async () => {
  const all = pages().filter(p => p.kind);
  const pl = plan(all);
  const fullSet = new Set(pl.full);
  const jobs = [...pl.full.map(p => ({p, mode: 'full'})), ...(pl.noSmoke ? [] : all.filter(p => !fullSet.has(p)).map(p => ({p, mode: 'smoke'})))];
  const cpus = os.cpus().length;
  const J = Math.max(1, Number(opt('-j', 0)) || Math.min(8, cpus * 2));
  console.log('Tier: ' + pl.tier + ' · ' + pl.reason);
  if (pl.changed) console.log('Compared with ' + pl.base + ' (' + pl.mergeBase + '), ' + pl.changed.length + ' changed file(s)');
  console.log('Full: ' + (pl.full.length === all.length ? 'all ' + all.length + ' pages' : pl.full.map(p => p.name).join(', ') || 'none') +
    ' · smoke: ' + jobs.filter(j => j.mode === 'smoke').length + ' pages · ' + J + ' at a time');
  if (flag('--dry-run')) { if (pl.changed) for (const f of pl.changed) console.log('  ' + f); return; }
  fs.mkdirSync(OUT, {recursive: true});
  // Longest jobs first, from the times of earlier runs (scenario count when there is none).
  const timesPath = path.join(OUT, 'times.json');
  let times = {}; try { times = JSON.parse(fs.readFileSync(timesPath, 'utf8')); } catch {}
  const estimate = j => times[j.p.key + ':' + j.mode] ?? (j.mode === 'smoke' ? 10 : 60);
  jobs.sort((a, b) => estimate(b) - estimate(a));
  const t0 = Date.now(), results = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const j = jobs[next++], r = await runOne(j.p, j.mode);
      results.push(r); times[j.p.key + ':' + j.mode] = Math.round(r.seconds);
      console.log((r.problems.length ? 'FAIL ' : 'ok   ') + (j.mode === 'full' ? 'full  ' : 'smoke ') + j.p.name + ' · ' + r.count + ' scenario(s) · ' + r.seconds.toFixed(0) + ' s' +
        r.problems.map(x => '\n       ' + x).join(''));
    }
  }
  await Promise.all(Array.from({length: Math.min(J, jobs.length)}, worker));
  fs.writeFileSync(timesPath, JSON.stringify(times, null, 1));
  const failed = results.filter(r => r.problems.length), wall = (Date.now() - t0) / 1000;
  const scen = results.reduce((n, r) => n + r.count, 0);
  if (flag('--save-reports')) for (const r of results) if (r.mode === 'full' && fs.existsSync(r.report)) fs.copyFileSync(r.report, path.join(__dirname, 'report-' + r.page.key + '.json'));
  console.log('\n' + pl.tier + ' run: ' + results.length + ' pages, ' + scen + ' scenarios, ' + Math.floor(wall / 60) + ' min ' + Math.round(wall % 60) + ' s');
  console.log(failed.length ? failed.length + ' page(s) failed: ' + failed.map(r => r.page.name + (r.mode === 'smoke' ? ' (smoke)' : '')).join(', ') + '\nLogs: library/tests/out/' : 'All passed.');
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(2); });
