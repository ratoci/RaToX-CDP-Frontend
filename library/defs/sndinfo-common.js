// SNDINFO pages · which engine runs each program of the SNDINFO chapter, and settings the SNDINFO pages share.
// Every SNDINFO page takes its program, argv0 and engine from SNDINFO_CMD, so a corrected kernel can replace CDP's in
// this one place (as defs/sfedit-common.js does for SFEDIT). A replacement must accept the same command lines.
window.SNDINFO_KERNEL = {
  name: 'CDP8 SNDINFO chapter programs (cdp-wasm 0.7.0)',
  engines: {sndinfo: ['sndinfo'], onset: ['onset'], peakfind: ['peakfind'], search: ['search']}
};
window.SNDINFO_CMD = (program, argv0) => ({program, argv0, engine: window.SNDINFO_KERNEL.engines[program] || [program]});

window.SNDINFO_COMMON = (() => {
  const note = (id, text) => ({id, text});
  const paths = (name, command) => ({cdp: 'Time domain › SNDINFO › ' + name, soundshaper: 'not yet verified', command});
  // Most SNDINFO programs write no file: CDP prints the result, and the page keeps the printed text (printedResult).
  // summary(text) gives the line under Render.
  const printed = (name, summary) => [{use: 'printedResult', name},
    {use: 'textResult', label: 'Text printed by CDP', name, summary: summary ? text => { const s = summary(text); return s ? 'Rendered · ' + s : 'Rendered'; } : undefined}];
  const grab = (re, text) => { const m = re.exec(text); return m ? m[1] : ''; };
  const stereo = (_s, c) => c.source && c.source.channels !== 2 ? 'This process works only on stereo files.' : '';
  const multi = (_s, c) => c.source && c.source.channels < 2 ? 'This process works only on files with two or more channels.' : '';
  const timeMarker = (id, label) => ({id, label, get: s => s[id], set: (s, t, c) => { s[id] = Math.round(Math.max(0, Math.min(t, c.source.d)) * 1e4) / 1e4; }, scale: (s, k) => { s[id] *= k; }});
  const list = (title, min = 1) => ({use: 'labelledSources', roles: min > 1 ? ['Sound 1 (infile)', 'Sound 2 (infile2)'] : ['Sound 1 (infile)'],
    more: n => 'Sound ' + n + ' (infile' + n + ')', min, title});
  return {note, paths, printed, grab, stereo, multi, timeMarker, list};
})();
