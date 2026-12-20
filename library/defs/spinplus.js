// SPIN+ · one page for SPIN STEREO and SPIN QUAD (?program=stereo|quad, default stereo), each with the plain page's
// controls, command and render (spin-common.js) plus the Turntable view (spin-turntable.js).
// The program menu in the header reloads the page with the chosen program; presets stay per program (same processId as the plain page).
(() => {
  const asked = new URLSearchParams(location.search).get('program');
  SPIN_PAGE(asked === 'quad', true);
  document.addEventListener('change', e => {
    if (e.target.id !== 'spinProgram') return;
    const url = new URL(location.href); url.searchParams.set('program', e.target.value); location.href = url.href;
  });
})();
