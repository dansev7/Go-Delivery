/* Runs in the <head> of every website, before anything is painted, so no page ever shows in the wrong theme.
   Put there at build time by scripts/theme-first.mjs. Plain old JavaScript on purpose: it must work everywhere and never throw. */
/* global localStorage, window, document */
(function () {
  var mode;
  try { mode = localStorage.getItem('theme'); } catch { mode = null; } // storage is off: follow the device
  var dark = mode === 'dark' || (mode !== 'light' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  var metas = document.querySelectorAll('meta[name=theme-color]');
  for (var i = 0; i < metas.length; i += 1) metas[i].setAttribute('content', dark ? '#101714' : '#f6f7f4');
})();
