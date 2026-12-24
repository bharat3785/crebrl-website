/* Splash: the mark draws itself for five seconds whenever the site is opened or refreshed.
   Moving between pages through the site's own links (or back/forward) skips it.
   Loaded in <head> so the page never shows before the splash does. */
/* Clean URLs: a legacy .html address is replaced with its extensionless form, keeping query and hash. */
(function () {
  var p = location.pathname, c = p;
  if (/\/index(\.html)?$/.test(p)) c = p.replace(/index(\.html)?$/, '');
  else if (/\.html$/.test(p)) c = p.replace(/\.html$/, '');
  if (c !== p) { location.replace(c + location.search + location.hash); }
})();
(function () {
  var d = document.documentElement, KEY = 'crebrl-nav', viaLink = false, store = true;
  /* remember, just before leaving, that the next page was reached through one of our own links */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.origin !== location.origin) return;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (err) {}
  }, true);
  /* campaign pages open straight away */
  if (d.hasAttribute('data-no-splash')) { try { sessionStorage.removeItem(KEY); } catch (err) {} return; }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    var t = Number(sessionStorage.getItem(KEY) || 0);
    sessionStorage.removeItem(KEY);
    viaLink = t > 0 && Date.now() - t < 15000;
  } catch (e) { store = false; }
  var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  if (nav && nav.type === 'back_forward') return;
  if (nav && nav.type === 'reload') viaLink = false;
  /* no storage available: show it on the home page only */
  if (!store && !/(^|\/)(index(\.html)?)?$/.test(location.pathname)) return;
  if (viaLink) return;
  d.classList.add('splash-on');
  var stop = function (e) { e.preventDefault(); e.stopImmediatePropagation(); };
  var opts = { passive: false, capture: true };
  window.addEventListener('wheel', stop, opts);
  window.addEventListener('touchmove', stop, opts);
  setTimeout(function () { d.classList.add('splash-out'); }, 5000);
  setTimeout(function () {
    d.classList.remove('splash-on', 'splash-out');
    window.removeEventListener('wheel', stop, opts);
    window.removeEventListener('touchmove', stop, opts);
    var el = document.querySelector('[data-splash]');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }, 5700);
})();
