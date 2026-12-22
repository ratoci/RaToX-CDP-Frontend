// Dark and light theme, for every page and the index. Loaded in <head>, before the stylesheet, so the page never
// shows the wrong theme first.
//
// The theme is the data-theme attribute of <html>. The colours are in cdp-lib.css (":root" = light,
// ":root[data-theme=dark]" = dark). This file only chooses the theme, adds the switch to the page header and
// remembers the choice in this browser for all pages. It touches no editor, command or audio code.
'use strict';
(() => {
  const DEFAULT = 'dark';   // the theme before the user has chosen one: 'dark' or 'light'
  const KEY = 'cdp-theme', root = document.documentElement;
  const valid = t => t === 'dark' || t === 'light';
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };   // storage can be blocked
  let button = null;
  function show(theme) {
    root.dataset.theme = theme;
    if (button) button.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
  }
  show(valid(stored()) ? stored() : DEFAULT);
  // Other open pages follow the switch.
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) show(valid(e.newValue) ? e.newValue : DEFAULT); });
  // A page restored by the Back button keeps its old state: read the choice again.
  addEventListener('pageshow', e => { if (e.persisted && valid(stored())) show(stored()); });
  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('header');
    if (!header) return;
    button = document.createElement('button');
    button.type = 'button'; button.className = 'theme-switch';
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      show(next);
      try { localStorage.setItem(KEY, next); } catch { /* the choice then lasts for this page only */ }
    });
    header.append(button); show(root.dataset.theme);
  });
})();
