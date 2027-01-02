/* Cookie banner, Cookie Settings and Google Analytics, on every page.
   Nothing from Google loads until the visitor accepts. The choice is kept in this browser for 180 days.
   When the notice starts to cover more tracking, raise the number in KEY: people who accepted are asked again, and an earlier rejection still counts.
   Other scripts ask window.CrebrlConsent.allowed() before pushing any event. */
(function () {
  var GTM_ID = 'GTM-WVHHJ79Q', GA_ID = 'G-49N9R8SLX9';
  var KEY = 'crebrlai:renewal:cookie-choice:v2', EARLIER = 'crebrlai:renewal:cookie-choice:v1', LIFE = 180 * 86400000;
  var doc = document, root = doc.documentElement;
  var choice = null;      /* { analytics: boolean, until: ms } or null while undecided */
  var memoryOnly = false; /* storage refused the write: the choice lasts for this page only */
  var started = false, timer = 0, sent = null;
  var banner, dialog, toggle, live, footerButton, opener = null;

  function valid(v) {
    var left = v && typeof v.until === 'number' && isFinite(v.until) ? v.until - Date.now() : 0;
    return !!v && typeof v.analytics === 'boolean' && left > 0 && left <= LIFE + 60000;
  }
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (valid(v)) return v;
      v = JSON.parse(localStorage.getItem(EARLIER));
      return valid(v) && !v.analytics ? v : null;
    } catch (e) { return null; }
  }
  function allowed() { return !!choice && valid(choice) && choice.analytics === true; }

  function gtag() { window.dataLayer.push(arguments); }
  function storageState(on) {
    return { analytics_storage: on ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  }
  function startAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    if (started) { gtag('consent', 'update', storageState(true)); return; }
    started = true;
    window.dataLayer = []; /* anything queued before permission is dropped, never sent */
    gtag('consent', 'default', storageState(true));
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = doc.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    doc.head.appendChild(s);
  }
  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    if (started) gtag('consent', 'update', storageState(false));
    var host = location.hostname.split('.');
    doc.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      var gone = name + '=; Max-Age=0; path=/';
      doc.cookie = gone;
      for (var i = 0; i < host.length - 1; i++) doc.cookie = gone + '; domain=.' + host.slice(i).join('.');
    });
  }

  /* bring the page in line with the current choice */
  function apply() {
    var on = allowed();
    clearTimeout(timer);
    /* re-check at expiry; the wait is capped because browsers overflow very long timers */
    if (choice) timer = setTimeout(refresh, Math.min(Math.max(choice.until - Date.now(), 0) + 50, 21600000));
    if (on !== sent) {
      if (on) startAnalytics(); else stopAnalytics();
      doc.dispatchEvent(new CustomEvent('crebrlai:analytics-consent', { detail: { analytics: on } }));
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'renewal_preference', renewal_analytics: on ? 'granted' : 'denied' });
      sent = on;
    }
    if (banner) { banner.hidden = !!choice; reserve(); }
  }
  function refresh() {
    if (memoryOnly) { if (!valid(choice)) choice = null; } else choice = read();
    apply();
  }
  function save(on) {
    choice = { analytics: on, until: Date.now() + LIFE };
    var stale = false;
    try { localStorage.setItem(KEY, JSON.stringify(choice)); localStorage.removeItem(EARLIER); memoryOnly = false; }
    catch (e) {
      memoryOnly = true;
      try { localStorage.removeItem(KEY); localStorage.removeItem(EARLIER); } catch (err) {}
      try { stale = !!localStorage.getItem(KEY); } catch (err) {}
    }
    var fromFooter = opener === footerButton;
    if (dialog.open) dialog.close();
    apply();
    live.textContent = (on ? 'Analytics accepted.' : 'Analytics rejected.') + (memoryOnly ? ' Preference applies to this page only.' : '') +
      (stale ? ' Your earlier choice is still stored in this browser. Clear this site’s data to remove it.' : '');
    if (!fromFooter) focusPage();
  }
  function focusPage() {
    var h = doc.querySelector('main h1, main h2') || doc.querySelector('main');
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
  function open(e) {
    opener = e && e.currentTarget || null;
    toggle.checked = allowed();
    dialog.showModal();
  }
  /* keep the banner from covering the control in use or the end of the page */
  function reserve() {
    root.style.setProperty('--cookie-space', banner.hidden ? '0px' : banner.offsetHeight + 24 + 'px');
  }

  function build() {
    banner = doc.createElement('section');
    banner.className = 'ck-banner';
    banner.hidden = true;
    banner.setAttribute('aria-labelledby', 'ck-title');
    banner.innerHTML = '<div><h2 id="ck-title">A little about cookies.</h2>' +
      '<p>We use Google Analytics to understand how visitors use our website and improve your experience. No advertising trackers. <a href="/privacy">Privacy Notice</a></p></div>' +
      '<div class="ck-choices"><button type="button" data-ck="yes">Accept Analytics</button><button type="button" data-ck="no">Reject Analytics</button>' +
      '<button type="button" data-ck="open" aria-haspopup="dialog">Cookie Settings</button></div>';
    dialog = doc.createElement('dialog');
    dialog.className = 'ck-dialog';
    dialog.setAttribute('aria-labelledby', 'ck-prefs');
    dialog.innerHTML = '<div class="ck-top"><h2 id="ck-prefs">Your cookie preferences</h2><button type="button" data-ck="close" aria-label="Close cookie settings">×</button></div>' +
      '<div class="ck-row"><b>Essential cookies</b><span>Always active</span><p>Keep our website running securely and remember your preferences.</p></div>' +
      '<div class="ck-row"><label for="ck-stats"><b>Analytics cookies</b> · Optional</label><input type="checkbox" role="switch" id="ck-stats" aria-describedby="ck-stats-text">' +
      '<p id="ck-stats-text">Help us understand website usage and improve our resources through Google Analytics.</p></div>' +
      '<button type="button" class="ck-save" data-ck="save">Save Preferences</button>';
    live = doc.createElement('p');
    live.className = 'ck-live';
    live.setAttribute('role', 'status');
    /* first in the tab order after the skip link, so keyboard users meet the choice early */
    var header = doc.querySelector('.site-header');
    doc.body.insertBefore(banner, header || doc.body.firstChild);
    doc.body.appendChild(dialog);
    doc.body.appendChild(live);
    toggle = dialog.querySelector('#ck-stats');
    var on = function (box, name, fn) { box.querySelector('[data-ck="' + name + '"]').addEventListener('click', fn); };
    on(banner, 'yes', function () { opener = null; save(true); });
    on(banner, 'no', function () { opener = null; save(false); });
    on(banner, 'open', open);
    on(dialog, 'close', function () { dialog.close(); });
    on(dialog, 'save', function () { save(toggle.checked); });
    var legal = doc.querySelector('.fx-legal');
    if (legal) {
      footerButton = doc.createElement('button');
      footerButton.type = 'button';
      footerButton.textContent = 'Cookie Settings';
      footerButton.setAttribute('aria-haspopup', 'dialog');
      footerButton.addEventListener('click', open);
      legal.appendChild(footerButton);
    }
    if (window.ResizeObserver) new ResizeObserver(reserve).observe(banner);
  }

  window.CrebrlConsent = { allowed: function () { try { return allowed(); } catch (e) { return false; } } };
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { memoryOnly = false; refresh(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) refresh(); });
  window.addEventListener('focus', refresh);
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) refresh(); });
  build();
  refresh();
})();
