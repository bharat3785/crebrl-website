/* CrebrlAI — crebrl.ai. No third-party scripts except Google Analytics; no advertising trackers. */
(function () {
  'use strict';

  /* Form backend: a Google Apps Script web app in CrebrlAI's own Workspace (see form-backend/README.md).
     It verifies the Turnstile token, stores each submission in a Google Sheet and emails the founders. */
  var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbw_aF66P1cIibh0eqzIyFnmhjyAymmwPfHDfSb30ibL6wTDcVDWm8a22KjJ8g_6o4nTSQ/exec';
  var NOTICE_VERSION = '2027-01-02';

  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobile menu */
  var menuBtn = document.querySelector('.menu-btn');
  var links = document.getElementById('nav-links');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* Resources menu: opens on click, closes on Escape, an outside click or when focus moves on */
  document.querySelectorAll('.nav-group').forEach(function (group) {
    var more = group.querySelector('.nav-more');
    var show = function (on) { more.setAttribute('aria-expanded', on ? 'true' : 'false'); };
    more.addEventListener('click', function () { show(more.getAttribute('aria-expanded') !== 'true'); });
    group.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || more.getAttribute('aria-expanded') !== 'true') return;
      show(false); more.focus();
    });
    group.addEventListener('focusout', function (e) { if (e.relatedTarget && !group.contains(e.relatedTarget)) show(false); });
    document.addEventListener('click', function (e) { if (!group.contains(e.target)) show(false); });
  });

  /* FAQ answers: each question button shows or hides its own answer */
  document.querySelectorAll('.qa button[aria-controls]').forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') !== 'true';
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.getElementById(q.getAttribute('aria-controls')).hidden = !open;
    });
  });

  /* Footer year */
  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  /* Hero role card */
  var roleCard = document.querySelector('[data-roles]');
  if (roleCard) {
    var roles = [
      { t: 'Implementation lead', o: 'Owns the plan, the workshops and the go-live. Keeps business, IT and the platform team pointed the same way.', a: 'Lead / architect', b: 'From kickoff to hypercare' },
      { t: 'Functional architect', o: 'Turns how you actually contract into templates, clause libraries, workflows and approvals that people will use.', a: 'Senior', b: 'Design & build phases' },
      { t: 'Legacy migration lead', o: 'Moves years of contracts out of shared drives and old systems, with the metadata cleaned, mapped and checked.', a: 'Specialist', b: 'Migration waves' },
      { t: 'Integration analyst', o: 'Maps how contract data flows to and from ERP, CRM and procurement, and writes the specs your developers build from.', a: 'Senior', b: 'Design & testing' },
      { t: 'Remediation lead', o: 'Steps into a live programme that is slipping, finds what is really wrong, and gets it back on a plan people believe.', a: 'Lead', b: 'Rescue, 6–12 weeks' }
    ];
    var i = 0;
    var t = roleCard.querySelector('.title'), o = roleCard.querySelector('.owns');
    var a = roleCard.querySelector('[data-a]'), b = roleCard.querySelector('[data-b]');
    var dots = roleCard.querySelectorAll('.dots span');
    var show = function (n) {
      t.classList.add('fade'); o.classList.add('fade');
      setTimeout(function () {
        t.textContent = roles[n].t; o.textContent = roles[n].o; a.textContent = roles[n].a; b.textContent = roles[n].b;
        t.classList.remove('fade'); o.classList.remove('fade');
        dots.forEach(function (d, k) { d.classList.toggle('on', k === n); });
      }, reduced ? 0 : 320);
    };
    if (!reduced) setInterval(function () { i = (i + 1) % roles.length; show(i); }, 4200);
  }


  /* Landing hook: headline words arrive one by one, and a contract reads itself */
  document.querySelectorAll('[data-words]').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    words.forEach(function (w, k) {
      var s = document.createElement('span');
      s.className = 'w'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      s.style.animationDelay = (0.1 + k * 0.12) + 's';
      h.appendChild(s); h.appendChild(document.createTextNode(' '));
    });
  });
  var sheetEl = document.querySelector('[data-sheet]'), tpl = document.getElementById('contract');
  if (sheetEl && tpl) {
    var inner = sheetEl.querySelector('.inner');
    inner.appendChild(tpl.content.cloneNode(true));
    var clauses = inner.querySelectorAll('.cl');
    /* Each clause gets two beats: what the AI found, then what a consultant advised */
    var beats = [
      ['Two documents, both in charge.', 'Set one order of precedence, then apply it to every template.'],
      ['A price rise never applied.', 'Tie the notice date to billing, so the increase happens every year.'],
      ['A promise nobody owns.', 'Give every obligation an owner before the next audit asks.'],
      ['A credit never claimed.', 'Claim last year’s credits first. They can fund the programme.'],
      ['A risk nobody recorded.', 'Decide who may accept this risk, and at what price.'],
      ['A renewal nobody reviewed.', 'Renegotiate before the notice date, not after it.']
    ];
    var chip = document.querySelector('.read-chip');
    var chipK = document.querySelector('[data-chip-k]'), chipT = document.querySelector('[data-chip-t]');
    var si = 0, ci = 0, sheetOn = true;
    var read = function () {
      ci = Math.floor(si / 2);
      var human = si % 2 === 1;
      clauses.forEach(function (c, k) { c.classList.toggle('act', k === ci); });
      var c = clauses[ci];
      var y = c.offsetTop - (sheetEl.clientHeight - c.offsetHeight) / 2;
      var max = Math.max(0, inner.scrollHeight - sheetEl.clientHeight);
      inner.style.transform = 'translateY(' + -Math.max(0, Math.min(max, y)) + 'px)';
      var n = ci;
      chip.classList.add('swap');
      setTimeout(function () {
        chip.classList.toggle('human', human);
        chipK.textContent = human ? 'Consultant advised' : 'AI found';
        chipT.textContent = beats[n][human ? 1 : 0];
        chip.classList.remove('swap');
      }, reduced ? 0 : 260);
    };
    read();
    if (!reduced) {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sheetOn = es[0].isIntersecting; }).observe(sheetEl);
      setInterval(function () { if (sheetOn && !document.hidden) { si = (si + 1) % (clauses.length * 2); read(); } }, 3000);
    }
  }


  /* Sections announce themselves once */
  if ('IntersectionObserver' in window) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); secIO.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -25% 0px' });
    document.querySelectorAll('main > section').forEach(function (sec) { secIO.observe(sec); });
  } else {
    document.querySelectorAll('main > section').forEach(function (sec) { sec.classList.add('seen'); });
  }

  /* Why teams call us: choose a point, see it drawn. Plays on its own until someone chooses. */
  document.querySelectorAll('[data-why]').forEach(function (why) {
    var wTabs = Array.prototype.slice.call(why.querySelectorAll('[role="tab"]'));
    var wAuto = !reduced, wOn = false, wTimer = null, wi = 0;
    var wPick = function (k) {
      wi = k;
      why.setAttribute('data-on', String(k));
      wTabs.forEach(function (t, n) {
        var on = n === k;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    };
    var wStop = function () { wAuto = false; why.classList.remove('auto'); clearInterval(wTimer); };
    wTabs.forEach(function (t, k) {
      t.addEventListener('click', function () { wStop(); wPick(k); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        var n = (k + d + wTabs.length) % wTabs.length;
        wStop(); wPick(n); wTabs[n].focus(); e.preventDefault();
      });
    });
    /* A link such as /services#rescue opens that choice; data-manual turns off auto-play */
    var openHash = function () {
      var h = location.hash.slice(1);
      wTabs.forEach(function (t, k) { if (h && t.id === h) { wStop(); wPick(k); } });
    };
    openHash();
    window.addEventListener('hashchange', openHash);
    if (why.hasAttribute('data-manual')) wAuto = false;
    if (wAuto && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        wOn = es[0].isIntersecting;
        if (!wAuto) return;
        why.classList.toggle('auto', wOn);
        clearInterval(wTimer);
        if (wOn) wTimer = setInterval(function () { if (!document.hidden) wPick((wi + 1) % wTabs.length); }, 5000);
      }, { threshold: 0.4 }).observe(why);
    }
  });

  /* Hero background: a forest in four depths. It shifts with the pointer, and the trees near the
     pointer catch the light — seeing the forest, not just the tree in front of you. */
  var heroEl = document.querySelector('[data-hero]');
  var cv = heroEl && heroEl.querySelector('.hero-bg');
  if (cv && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, layers = [], tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
    var frame = heroEl.querySelector('.frame');
    var mx = 0.7, my = 0.6, tmx = 0.7, tmy = 0.6, inside = false, heroSeen = true;
    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var DEPTH = [
      { base: 0.52, h: [0.16, 0.26], gap: 26, fill: '#1B3620', move: 6, lit: 0 },
      { base: 0.66, h: [0.22, 0.36], gap: 40, fill: '#152B18', move: 14, lit: 0.55 },
      { base: 0.82, h: [0.30, 0.48], gap: 62, fill: '#0F2011', move: 26, lit: 0.9 },
      { base: 1.03, h: [0.34, 0.56], gap: 64, fill: '#091509', move: 44, lit: 0 }
    ];
    var tree = function (c, x, baseY, h, fill) { /* a conifer: stacked, slightly uneven tiers */
      var tiers = 6 + Math.floor(rnd() * 4), w = h * (0.2 + rnd() * 0.07);
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x, baseY - h);
      for (var t = 1; t <= tiers; t++) {
        var y = baseY - h + (h * 0.94) * (t / tiers), half = w * (t / tiers) * (0.82 + rnd() * 0.36);
        c.lineTo(x + half, y); c.lineTo(x + half * 0.42, y - h * 0.018);
      }
      for (var u = tiers; u >= 1; u--) {
        var y2 = baseY - h + (h * 0.94) * (u / tiers), half2 = w * (u / tiers) * (0.82 + rnd() * 0.36);
        c.lineTo(x - half2 * 0.42, y2 - h * 0.018); c.lineTo(x - half2, y2);
      }
      c.closePath(); c.fill();
      c.fillRect(x - Math.max(1, h * 0.012), baseY - h * 0.08, Math.max(2, h * 0.024), h * 0.1);
    };
    var build = function () {
      var r = heroEl.getBoundingClientRect();
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = tmp.width = Math.round(W * dpr); cv.height = tmp.height = Math.round(H * dpr);
      seed = 7;
      layers = DEPTH.map(function (d) {
        var make = function (fill) {
          var c = document.createElement('canvas'); c.width = Math.round((W + 120) * dpr); c.height = cv.height;
          var k = c.getContext('2d'); k.setTransform(dpr, 0, 0, dpr, 0, 0);
          return { c: c, k: k, fill: fill };
        };
        var dark = make(d.fill), gold = d.lit ? make('#C9A04A') : null;
        var s0 = seed;
        [dark, gold].forEach(function (L) {
          if (!L) return;
          seed = s0;
          for (var x = -40; x < W + 160; x += d.gap * (0.55 + rnd() * 0.9)) {
            var h = H * (d.h[0] + rnd() * (d.h[1] - d.h[0]));
            tree(L.k, x, H * d.base + rnd() * 14, h, L.fill);
          }
        });
        return { d: d, dark: dark.c, gold: gold && gold.c };
      });
    };
    var draw = function (now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      var g = ctx.createLinearGradient(0, 0, 0, cv.height);
      g.addColorStop(0, '#0C1A0C'); g.addColorStop(0.5, '#122714'); g.addColorStop(0.72, '#24452A'); g.addColorStop(1, '#0C1A0C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      var px = mx * cv.width, py = my * cv.height, R = 300 * dpr;
      layers.forEach(function (L, i) {
        var off = (-60 + (0.5 - mx) * L.d.move) * dpr, offY = (0.5 - my) * L.d.move * 0.25 * dpr;
        ctx.drawImage(L.dark, off, offY);
        if (L.gold) { /* light the trees around the pointer */
          tctx.setTransform(1, 0, 0, 1, 0, 0);
          tctx.globalCompositeOperation = 'source-over';
          tctx.clearRect(0, 0, tmp.width, tmp.height);
          tctx.drawImage(L.gold, off, offY);
          tctx.globalCompositeOperation = 'destination-in';
          var rg = tctx.createRadialGradient(px, py, 0, px, py, R);
          rg.addColorStop(0, 'rgba(0,0,0,' + L.d.lit * 0.5 + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          tctx.fillStyle = rg; tctx.fillRect(0, 0, tmp.width, tmp.height);
          ctx.drawImage(tmp, 0, 0);
        }
        if (i < 3) { /* mist between the depths */
          var drift = Math.sin(now / 6000 + i) * 0.03;
          var m = ctx.createLinearGradient(0, cv.height * (L.d.base - 0.2 + drift), 0, cv.height * (L.d.base + 0.06));
          m.addColorStop(0, 'rgba(166,191,142,0)'); m.addColorStop(1, 'rgba(166,191,142,' + (i === 2 ? 0.05 : 0.12) + ')');
          ctx.fillStyle = m; ctx.fillRect(0, 0, cv.width, cv.height);
        }
      });
    };
    build();
    var rz = null;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { build(); draw(performance.now()); }, 150); });
    if (reduced) { draw(0); }
    else {
      heroEl.addEventListener('pointermove', function (e) {
        var r = heroEl.getBoundingClientRect();
        inside = true; tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height;
        if (frame) {
          frame.style.setProperty('--ry', (tmx - 0.5) * 8 + 'deg');
          frame.style.setProperty('--rx', (0.5 - tmy) * 6 + 'deg');
        }
      });
      heroEl.addEventListener('pointerleave', function () {
        inside = false;
        if (frame) { frame.style.setProperty('--ry', '0deg'); frame.style.setProperty('--rx', '0deg'); }
      });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { heroSeen = es[0].isIntersecting; }).observe(heroEl);
      var loop = function (now) {
        if (heroSeen && !document.hidden) {
          if (!inside) { tmx = 0.55 + 0.3 * Math.cos(now / 7000); tmy = 0.62 + 0.12 * Math.sin(now / 5200); }
          mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
          draw(now);
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }


  /* Logo belt: shows a supplied logo file in place of a name, then repeats the set so it loops without a seam */
  document.querySelectorAll('[data-belt]').forEach(function (belt) {
    var track = belt.querySelector('.logo-track');
    Array.prototype.forEach.call(track.querySelectorAll('li[data-src]'), function (li) {
      var name = li.textContent.trim(), img = new Image();
      img.alt = name;
      img.onload = function () { li.textContent = ''; li.appendChild(img); };
      img.src = li.getAttribute('data-src');
    });
    if (reduced) return;
    var set = Array.prototype.slice.call(track.children);
    var fill = function () {
      var one = track.scrollWidth + 56;
      var times = Math.max(1, Math.ceil(belt.clientWidth / one));
      for (var r = 0; r < times * 2 - 1; r++) {
        set.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      }
      track.style.paddingRight = '56px';
      belt.style.setProperty('--belt', Math.round(one * times / 55) + 's');
      belt.classList.add('run');
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fill); else fill();
  });


  /* TRUST row: one value open at a time; steps through on its own until someone chooses */
  document.querySelectorAll('[data-trust-row]').forEach(function (row) {
    var tv = Array.prototype.slice.call(row.querySelectorAll('.tv')), ti = 0, tAuto = !reduced, tOn = false, tTimer = null;
    var open = function (k) {
      ti = k;
      tv.forEach(function (b, n) { b.classList.toggle('on', n === k); b.setAttribute('aria-pressed', n === k ? 'true' : 'false'); });
    };
    var stop = function () { tAuto = false; clearInterval(tTimer); };
    tv.forEach(function (b, k) {
      b.addEventListener('pointerenter', function () { stop(); open(k); });
      b.addEventListener('focus', function () { stop(); open(k); });
      b.addEventListener('click', function () { stop(); open(k); });
    });
    if (tAuto && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        tOn = es[0].isIntersecting;
        clearInterval(tTimer);
        if (tAuto && tOn) tTimer = setInterval(function () { if (!document.hidden) open((ti + 1) % tv.length); }, 3200);
      }, { threshold: 0.5 }).observe(row);
    }
  });


  /* Footer wordmark: the light follows the pointer */
  var word = document.querySelector('[data-word]');
  if (word && !reduced) {
    var foot = word.closest('footer');
    foot.addEventListener('pointermove', function (e) {
      var r = word.getBoundingClientRect();
      word.style.setProperty('--fx', (e.clientX - r.left) + 'px');
      word.style.setProperty('--fy', (e.clientY - r.top) + 'px');
    });
  }


  /* Embedded frames stay hidden until loaded, so there is no flash of an empty page */
  document.querySelectorAll('iframe[data-fade]').forEach(function (f) {
    var show = function () { f.classList.add('ready'); };
    f.addEventListener('load', show);
    setTimeout(show, 2500); /* never leave it hidden if the load event was missed */
  });


  /* Section snapping (mouse, trackpad, Page keys): one gesture moves one stop and holds there.
     Stops are the top of every section and the footer; a section taller than the window gets
     extra stops so nothing is skipped. Very long text (the legal pages) scrolls freely.
     Touch screens use gentle CSS snapping instead.
     A page with data-free-scroll on <html> has neither and scrolls normally. */
  var snapHead = document.querySelector('.site-header');
  var snapEls = Array.prototype.slice.call(document.querySelectorAll('main > section, .site-footer'));
  if (!reduced && !document.documentElement.hasAttribute('data-free-scroll') && snapEls.length > 1 && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var snapAt = -1e9, lastWheel = 0, lastAbs = 0, gliding = false;
    var plan = function () {
      var y = window.scrollY, vh = window.innerHeight, hh = snapHead ? snapHead.offsetHeight : 0, V = vh - hh;
      var max = Math.max(0, document.documentElement.scrollHeight - vh), stops = [0], free = [];
      var clamp = function (v) { return Math.max(0, Math.min(max, Math.round(v))); };
      snapEls.forEach(function (el) {
        var r = el.getBoundingClientRect(), top = clamp(r.top + y - hh), end = Math.max(top, clamp(r.bottom + y - vh));
        stops.push(top);
        if (r.height <= V + 48 || end === top) return;
        if (r.height > V * 4) { free.push([top, end]); stops.push(end); return; }
        var n = Math.ceil((end - top) / (V * 0.85));
        for (var k = 1; k <= n; k++) stops.push(Math.round(top + (end - top) * k / n));
      });
      stops.push(max);
      stops.sort(function (p, q) { return p - q; });
      return { y: y, stops: stops, free: free };
    };
    var glide = function (to) {
      var from = window.scrollY, t0 = performance.now(), dur = Math.max(450, Math.min(800, Math.abs(to - from) * 0.9));
      gliding = true; snapAt = performance.now();
      var step = function (now) {
        var t = Math.min(1, (now - t0) / dur), k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo({ top: from + (to - from) * k, behavior: 'instant' });
        if (t < 1) requestAnimationFrame(step); else gliding = false;
      };
      requestAnimationFrame(step);
    };
    var move = function (dir) { /* returns false when the page should scroll by itself */
      var p = plan(), y = p.y, to = null, k;
      for (k = 0; k < p.free.length; k++) {
        if (dir > 0 && y >= p.free[k][0] - 2 && y < p.free[k][1] - 30) return false;
        if (dir < 0 && y > p.free[k][0] + 30 && y <= p.free[k][1] + 2) return false;
      }
      if (dir > 0) { for (k = 0; k < p.stops.length; k++) if (p.stops[k] > y + 8) { to = p.stops[k]; break; } }
      else { for (k = p.stops.length - 1; k >= 0; k--) if (p.stops[k] < y - 8) { to = p.stops[k]; break; } }
      if (to === null) return true;
      glide(to);
      return true;
    };
    var onWheel = function (e) {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      /* time the gesture by when each event was made, not when it was handled, so a busy page cannot split one gesture in two */
      var now = (e.view === window && e.timeStamp) ? e.timeStamp : performance.now();
      var gap = now - lastWheel, abs = Math.abs(e.deltaY), since = now - snapAt, was = lastAbs;
      lastWheel = now; lastAbs = abs;
      /* hold: while gliding, and while the same gesture (or its trackpad momentum) is still arriving */
      if (gliding || since < 700) { e.preventDefault(); return; }
      if (gap < 130 && (since < 1800 ? abs <= was * 1.4 + 6 : false)) { e.preventDefault(); return; }
      if (abs < 4) { e.preventDefault(); return; }
      if (move(e.deltaY > 0 ? 1 : -1)) { snapAt = now; e.preventDefault(); }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || (t && t.isContentEditable)) return;
      var dir = e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'PageUp' || (e.key === ' ' && e.shiftKey) ? -1 : 0;
      if (!dir) return;
      if (gliding) { e.preventDefault(); return; }
      if (move(dir)) e.preventDefault();
    });
    /* the Rithm teaser sits in a same-origin frame: let the wheel over it move the page too */
    Array.prototype.forEach.call(document.querySelectorAll('iframe[data-fade]'), function (f) {
      var hook = function () { try { f.contentWindow.addEventListener('wheel', onWheel, { passive: false }); } catch (err) {} };
      f.addEventListener('load', hook); hook();
    });
  }

  /* Menu links always open a page at its top: never restore an old scroll position,
     and a link to the page you are already on scrolls back up instead of reloading. */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash || location.hash === '#top') {
    /* hold the page at the top while it settles (late frames, fonts, a host that restores an old
       scroll position), and let go the moment the visitor scrolls, taps or types */
    var pinUntil = performance.now() + 1600, pinned = true;
    var toTop = function () { if (window.scrollY !== 0) window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); };
    var unpin = function () { pinned = false; };
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, unpin, { passive: true, capture: true, once: true }); });
    var pin = function () { if (!pinned) return; toTop(); if (performance.now() < pinUntil) requestAnimationFrame(pin); };
    toTop(); requestAnimationFrame(pin);
    window.addEventListener('load', function () { if (pinned) toTop(); });
    window.addEventListener('pageshow', function () { if (pinned) toTop(); });
  }
  /* leaving for another page: go to the top first, so a host that carries the scroll position
     across pages carries zero */
  /* '/services', '/services.html' and '/index.html' all name the same pages as the clean URLs do */
  var cleanPath = function (p) { return p.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, ''); };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.origin !== location.origin || a.hash || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (cleanPath(a.pathname) === cleanPath(location.pathname)) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  });
  var here = cleanPath(location.pathname);
  document.querySelectorAll('.site-header a[href], .site-footer a[href]').forEach(function (a) {
    var h = a.getAttribute('href');
    if (a.hasAttribute('data-home') || h.indexOf('#') > -1 || a.origin !== location.origin || cleanPath(a.pathname) !== here) return;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* The logo always leads to the top of the home page. Already there: scroll up instead of reloading. */
  var onHome = cleanPath(location.pathname) === '/';
  document.querySelectorAll('a[data-home]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!onHome) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', location.pathname);
    });
  });

  /* TRUST tabs */
  var tabs = document.querySelectorAll('[role="tab"][data-trust]');
  if (tabs.length) {
    var select = function (btn) {
      tabs.forEach(function (x) {
        var on = x === btn;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach(function (btn, k) {
      btn.addEventListener('click', function () { select(btn); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = (k + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          tabs[n].focus(); select(tabs[n]); e.preventDefault();
        }
      });
    });
  }

  /* Reveal on scroll */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -60px 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  /* Preselect topic from ?topic= */
  var params = new URLSearchParams(location.search);
  var topic = params.get('topic');
  var topicSel = document.getElementById('f-topic');
  if (topic && topicSel) {
    if (topicSel.options) Array.prototype.forEach.call(topicSel.options, function (op) { if (op.value === topic) topicSel.value = topic; });
    else if (/^[a-z0-9-]{1,40}$/.test(topic)) topicSel.value = topic; /* hidden field on the simplified form */
  }

  /* Forms: in-house Apps Script backend, consent-first, minimal data.
     Spam defences, all silent so bots learn nothing: a honeypot field, a floor of three seconds
     between page load and submit, proof of a key press or pointer movement, and, where a form
     carries a Cloudflare Turnstile widget, its token (verified server-side by the script with our secret key). */
  var interacted = false;
  ['keydown', 'pointerdown', 'pointermove', 'touchstart'].forEach(function (evt) {
    window.addEventListener(evt, function () { interacted = true; }, { once: true, passive: true });
  });
  var MIN_FILL_MS = 3000;
  document.querySelectorAll('form[data-crebrl-form]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    var btn = form.querySelector('button[type="submit"]');
    var started = Date.now();
    var turnstileEl = form.querySelector('.cf-turnstile');
    var turnstileToken = function () {
      var el = form.querySelector('[name="cf-turnstile-response"]');
      return el && el.value ? el.value : '';
    };
    /* Turnstile issues its token a moment after the page loads; if someone submits before that, wait for it briefly. */
    var whenVerified = function (cb) {
      if (!turnstileEl || turnstileToken()) return cb(true);
      status.textContent = 'Checking that you’re not a robot…';
      var waited = 0, t = setInterval(function () {
        waited += 250;
        if (turnstileToken()) { clearInterval(t); cb(true); }
        else if (waited >= 10000) { clearInterval(t); cb(false); }
      }, 250);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form-status';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      data.kind = form.getAttribute('data-crebrl-form');
      data.consent = form.querySelector('[name="consent"]').checked;
      data.noticeVersion = NOTICE_VERSION;
      data.page = location.pathname;
      data.elapsedMs = Date.now() - started;
      /* honeypot filled, submitted faster than a person could type, or no human input at all: drop it quietly */
      if (data.website || data.elapsedMs < MIN_FILL_MS || !interacted) { form.reset(); return; }
      delete data.website;
      if (!FORM_ENDPOINT) {
        status.textContent = 'The form is not connected yet. Please email hello@crebrl.ai in the meantime.';
        status.classList.add('err');
        return;
      }
      btn.disabled = true; btn.textContent = 'Sending…';
      whenVerified(function (ok) {
        if (!ok) {
          status.textContent = 'The security check didn’t load. Please reload the page and try again, or email hello@crebrl.ai.';
          status.classList.add('err');
          btn.disabled = false; btn.textContent = btn.getAttribute('data-label');
          return;
        }
        if (turnstileEl) { data['cf-turnstile-response'] = turnstileToken(); data.turnstileToken = data['cf-turnstile-response']; }
        data.timeTaken = data.elapsedMs; data.honeypot = '';
        /* text/plain keeps this a "simple" request: Apps Script cannot answer the preflight that application/json would trigger */
        fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
          .then(function (r) { return r.text().then(function (t) { return { ok: r.ok, text: t }; }); })
          .then(function (r) {
            var res = null;
            try { res = JSON.parse(r.text); } catch (err) {}
            if (!r.ok || (res && res.ok === false)) throw new Error(res && res.error || 'failed');
            form.reset();
            if (window.turnstile && turnstileEl) { try { window.turnstile.reset(turnstileEl); } catch (err) {} }
            status.textContent = form.getAttribute('data-ok') || 'Thank you. Our experts will reply within one working day.';
            status.classList.add('ok');
            /* Lets Google Analytics count the enquiry as a lead (Tag Manager trigger: custom event "generate_lead") */
            if (window.CrebrlConsent && window.CrebrlConsent.allowed()) window.dataLayer.push({ event: 'generate_lead', form_kind: data.kind });
          })
          .catch(function () {
            status.textContent = 'That didn’t go through. Please try again, or email hello@crebrl.ai.';
            status.classList.add('err');
          })
          .then(function () { btn.disabled = false; btn.textContent = btn.getAttribute('data-label'); });
      });
    });
  });
})();
