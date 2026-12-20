// TANGENT+ · one page for the four TANGENT programs (?program=onefile|twofiles|list|sequence, default onefile), each with
// the plain page's controls, command and render (tangent-common.js) plus the Fly-by view (tangent-flyby.js).
// The program menu in the header reloads the page with the chosen program; presets stay per program (same processId as the plain page).
(() => {
  const programs = ['onefile', 'twofiles', 'list', 'sequence'];
  const asked = new URLSearchParams(location.search).get('program');
  TANGENT_PAGE(programs.includes(asked) ? asked : 'onefile', true);
  document.addEventListener('change', e => {
    if (e.target.id !== 'tanProgram') return;
    const url = new URL(location.href); url.searchParams.set('program', e.target.value); location.href = url.href;
  });
})();
