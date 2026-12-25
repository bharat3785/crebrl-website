/* Contract renewal assessment: four areas, one short form, results from the server.
   - Answers and progress live in this tab only (sessionStorage) and expire after 30 idle minutes.
   - Name, company, designation, consent and score are never written to browser storage or analytics.
   - Results appear only after /api/v1/renewal-assessments confirms the save. */
(function () {
  const main = document.querySelector('[data-assessment]');
  if (!main) return;
  const { AREAS, Q, BANDS, COPY, LOCK, score } = window.CrebrlRenewal;
  const API = '/api/v1/renewal-assessments', GUIDE = '/resources/contract-renewal-checklist-2027';
  const VERSIONS = {
    consent_copy_version: main.dataset.consentCopyVersion,
    notice_version: main.dataset.noticeVersion,
    assessment_version: main.dataset.assessmentVersion
  };
  const SAVE_FAILED = 'We couldn’t save your details. Please try again.';
  const intro = document.getElementById('rn-intro'), flow = document.getElementById('rn-flow'), live = document.getElementById('rn-live');
  const $ = id => document.getElementById(id);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 50); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  /* ---------- draft: answers and position, nothing personal ---------- */
  const DRAFT = 'crebrlai:renewal:2027:v2', TAB = 'crebrlai:renewal:2027:tab', IDLE = 1800000;
  let draft, tab, storageOk = true;
  const newDraft = () => ({ v: 2, a: Array(12).fill(false), step: 0, seen: [false, false], until: Date.now() + IDLE });
  function persist() {
    draft.until = Date.now() + IDLE;
    try { sessionStorage.setItem(DRAFT, JSON.stringify(draft)); sessionStorage.setItem(TAB, tab); }
    catch { if (storageOk) { storageOk = false; storageWarning(); } }
  }
  function readDraft() {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT)), left = d.until - Date.now();
      const bools = (x, n) => Array.isArray(x) && x.length === n && x.every(b => typeof b === 'boolean');
      if (d.v === 2 && bools(d.a, 12) && bools(d.seen, 2) && Number.isInteger(d.step) && d.step >= 0 && d.step <= 5 && left > 0 && left <= IDLE)
        return { v: 2, a: d.a, step: d.step, seen: d.seen, until: d.until };
    } catch { /* missing, corrupt or blocked */ }
    return null;
  }
  function storageWarning() {
    if (storageOk || $('rn-warn') || draft.step > 3) return;
    const p = document.createElement('p');
    p.id = 'rn-warn'; p.className = 'rn-warn';
    p.textContent = 'Temporary storage is unavailable. Refreshing may clear your answers.';
    flow.querySelector('section')?.prepend(p);
  }
  /* The tab marker only tells the server which of several open tabs is asking. It grants nothing by itself. */
  function begin(d) {
    let t = null;
    if (d) { try { t = sessionStorage.getItem(TAB); } catch {} }
    draft = d || newDraft();
    tab = /^[0-9a-f-]{36}$/.test(t || '') ? t : crypto.randomUUID();
    saved = null; request = null; edit = null; eligible = false; mount++;
  }
  function expireIfIdle() {
    if (busy || Date.now() < draft.until) return false;
    try { sessionStorage.removeItem(DRAFT); sessionStorage.removeItem(TAB); } catch {}
    begin(null); persist(); render();
    return true;
  }

  /* ---------- analytics: permission checked at the moment of every push ---------- */
  const analyticsAllowed = () => { try { return window.CrebrlConsent.allowed() === true; } catch { return false; } };
  const push = event => { try { if (analyticsAllowed()) window.dataLayer.push({ event }); } catch { /* never blocks the journey */ } };
  let mount = 0, eligible = false;
  document.addEventListener('crebrlai:analytics-consent', e => { if (e.detail?.analytics !== true) { eligible = false; mount++; } });
  /* one event per screen per journey, once the panel is really visible */
  function onPanel(i, el) {
    const version = ++mount, granted = analyticsAllowed();
    if (draft.seen[i]) return;
    const check = () => {
      if (mount !== version || !el.isConnected || draft.seen[i]) return;
      if (document.visibilityState !== 'visible') { document.addEventListener('visibilitychange', check, { once: true }); return; }
      if (!el.getClientRects().length) return;
      draft.seen[i] = true; persist();
      if (granted) push(i ? 'renewal_result_view' : 'renewal_form_view');
    };
    requestAnimationFrame(() => requestAnimationFrame(check));
  }

  /* ---------- server ---------- */
  let saved = null;    /* { id, revision, answers, result } once the server has confirmed a record */
  let request = null;  /* { key, payload } first save, kept unchanged while its outcome is unknown */
  let edit = null;     /* { key, payload } same for an edit */
  let busy = false;
  async function call(method, path, body, headers) {
    const res = await fetch(API + path, {
      method, redirect: 'error', cache: 'no-store', credentials: 'same-origin',
      headers: { 'X-Renewal-Tab': tab, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000)
    });
    /* Cloudflare's own request limit answers with a web page instead of JSON. The API never saw that request. */
    const body429 = e => { if (res.status === 429) return { code: 'too_many_requests' }; throw e; };
    return { status: res.status, body: await res.json().catch(body429) };
  }
  /* accept a record only if its score is the one these answers must give */
  function accept(b, answers) {
    const want = score(answers), r = b.result;
    if (typeof b.submission_id !== 'string' || !Number.isInteger(b.revision) || !r || r.total !== want.total || r.band !== want.band || !same(r.areas, want.areas)) throw new Error('mismatch');
    saved = { id: b.submission_id, revision: b.revision, answers: answers.slice(), result: { areas: r.areas, total: r.total, band: r.band } };
  }
  /* Opens the session needed for a first save, or finds the record this tab already saved. */
  async function current() {
    const { status, body } = await call('GET', '/current');
    if (status !== 200) throw new Error('unavailable');
    if (body.status === 'none') return false;
    if (body.status !== 'saved' || !Array.isArray(body.answers) || body.answers.length !== 12) throw new Error('unexpected');
    accept(body, body.answers.map(v => v === true));
    request = null;
    return true;
  }
  /* returns '' when saved, otherwise a reason */
  async function create(payload) {
    if (!request) { request = { key: crypto.randomUUID(), payload }; eligible = analyticsAllowed(); }
    const sent = request;
    let r;
    try { r = await call('POST', '', sent.payload, { 'Idempotency-Key': sent.key, ...(await challenge()) }); }
    catch { return 'unknown'; }
    const { status, body: b } = r;
    if ((status === 201 && b?.saved === true && b.replayed === false) || (status === 200 && b?.saved === true && b.replayed === true)) {
      try { accept(b, sent.payload.answers); } catch { return 'unknown'; }
      request = null;
      if (eligible) push('renewal_save_confirmed'); /* Tag Manager turns this into renewal_complete */
      eligible = false;
      return '';
    }
    if (b?.code === 'already_saved') { try { if (await current()) return ''; } catch {} return 'unknown'; }
    /* a clear refusal means nothing was written, so the next attempt may differ */
    if (status >= 400 && status < 500) { request = null; return b?.code || 'rejected'; }
    return 'unknown';
  }
  async function update(retried) {
    if (same(saved.answers, draft.a) && !edit) return '';
    if (!edit) edit = { key: crypto.randomUUID(), payload: { revision: saved.revision, assessment_version: VERSIONS.assessment_version, answers: draft.a.slice() } };
    const sent = edit;
    let r;
    try { r = await call('PATCH', '/current', sent.payload, { 'Idempotency-Key': sent.key }); } catch { return 'unknown'; }
    if (r.status === 200 && r.body?.saved === true) {
      try { accept(r.body, sent.payload.answers); } catch { return 'unknown'; }
      edit = null;
      return same(saved.answers, draft.a) ? '' : update(retried);
    }
    if (r.status >= 400 && r.status < 500) {
      edit = null;
      /* another tab or a lost reply moved the record on: pick up its revision, keep these answers */
      if (r.body?.code === 'revision_conflict' && !retried) { try { if (await current()) return update(true); } catch {} }
      return r.body?.code || 'rejected';
    }
    return 'unknown';
  }

  /* ---------- Cloudflare Turnstile, loaded only when the form is on screen ---------- */
  let widget = null, token = '', waiting = [], blocked = false;
  const settle = () => waiting.splice(0).forEach(f => f());
  function mountChallenge(box) {
    token = ''; widget = null;
    const draw = () => {
      if (!box.isConnected || !window.turnstile) return;
      widget = window.turnstile.render(box, {
        sitekey: main.dataset.turnstileSitekey, action: 'renewal-assessment', appearance: 'interaction-only', theme: 'light',
        callback: t => { token = t; settle(); },
        'expired-callback': () => { token = ''; }, 'error-callback': () => { token = ''; settle(); }
      });
    };
    if (window.turnstile) return draw();
    let s = $('rn-turnstile');
    if (!s) {
      s = document.createElement('script');
      s.id = 'rn-turnstile'; s.async = true;
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.addEventListener('error', () => { blocked = true; settle(); });
      document.head.appendChild(s);
    }
    s.addEventListener('load', draw, { once: true });
  }
  /* each token works once; without one the server decides */
  async function challenge() {
    if (!token && !blocked && main.dataset.turnstileSitekey)
      await new Promise(ok => { waiting.push(ok); setTimeout(ok, 10000); });
    const t = token;
    token = '';
    if (widget !== null) setTimeout(() => { try { window.turnstile.reset(widget); } catch {} }, 0);
    return t ? { 'X-Turnstile-Token': t } : {};
  }

  /* ---------- screens ---------- */
  const question = k => `<div class="q"><p class="rn-num">${String(k + 1).padStart(2, '0')} / 12</p><h3 id="h${k}">${Q[k][0]}</h3>
    <label for="q${k}"><input type="checkbox" id="q${k}" data-q="${k}" autocomplete="off" aria-describedby="h${k}" ${draft.a[k] ? 'checked' : ''}><span>${Q[k][1]}</span></label>
    <details><summary>What good looks like</summary><p>${Q[k][2]}</p></details></div>`;
  const areaScreen = n => `<div class="forest strip"><p class="wrap rn-tag">Area ${n + 1} of 4 / Questions ${n * 3 + 1}–${n * 3 + 3}</p></div>
    <div class="wrap work"><aside class="steps" aria-label="Progress"><ol>${AREAS.map((x, i) => `<li class="${i === n ? 'on' : i < n ? 'done' : ''}" ${i === n ? 'aria-current="step"' : ''}>${x[0]}</li>`).join('')}</ol><p>Each checked box earns one point. Leave a statement unchecked if you’re unsure.</p></aside>
    <section><h2 tabindex="-1" data-focus>${AREAS[n][0]}</h2><p class="big">${AREAS[n][1]}</p>${[0, 1, 2].map(i => question(n * 3 + i)).join('')}
    <p class="quiet">Unchecked items will appear as “Needs review.”</p><p class="rn-err" id="rn-edit-error" role="alert"></p>
    <div class="nav2">${n ? '<button type="button" class="plain" id="rn-back">← Back</button>' : `<a class="plain" href="${GUIDE}">← Back to checklist</a>`}<button type="button" class="btn ${n === 3 ? 'btn-gold' : 'ink'}" id="rn-next">${AREAS[n][2]}</button></div></section></div>
    <dialog class="rn-dialog" id="rn-leave" aria-labelledby="rn-leave-title"><h2 id="rn-leave-title">Leave these three for review?</h2><div class="acts"><button type="button" class="btn ink" id="rn-leave-go">Continue</button><button type="button" class="plain" id="rn-leave-stay">Go Back</button></div></dialog>`;
  const FIELDS = [
    ['full_name', 'Full Name', 'name', 'Enter your full name', 120],
    ['company', 'Company', 'organization', 'Enter your company name', 160],
    ['designation', 'Designation', 'organization-title', 'Enter your job title', 120]
  ];
  const formScreen = () => `<div class="forest"><div class="wrap gate"><div><p class="rn-tag">Contract renewal assessment 2027</p>${LOCK}<h1 tabindex="-1" data-focus>Your score is ready. <em>Are you?</em></h1><p class="big">Just three details before the big reveal.</p></div>
    <form novalidate method="post" action="${GUIDE}/assessment"><p class="rn-tag">One last step</p>
    ${FIELDS.map((f, i) => `<label for="f${i}">${f[1]} *<input type="text" id="f${i}" autocomplete="${f[2]}" placeholder="${f[3]}" required aria-describedby="e${i}"><span class="rn-err" id="e${i}"></span></label>`).join('')}
    <p id="rn-why">We use your information to provide your results and understand overall renewal readiness.</p>
    <div class="agree"><input type="checkbox" id="rn-agree" autocomplete="off" required aria-describedby="rn-why rn-agree-error"><div><label for="rn-agree">I consent to CrebrlAI storing my details and assessment results as described in the</label> <a href="/privacy" target="_blank" rel="noopener">Privacy Notice</a>.<span class="rn-err" id="rn-agree-error"></span></div></div>
    <div class="cf-turnstile"></div>
    <button type="submit" class="btn btn-gold">Show Me My Score →</button><small>All fields are required. No email needed.</small><p class="rn-err" id="rn-save-error" role="alert"></p>
    <button type="button" class="plain" id="rn-answers">← Back to my answers</button></form></div></div>`;
  function resultScreen() {
    const r = saved.result, moves = score(saved.answers).moves;
    const c = COPY[r.total === 0 ? 'zero' : r.total === 12 ? 'perfect' : r.band], b = BANDS[r.band];
    const next = r.total === 12
      ? `<p><b>${c[2]}</b></p><div class="only"><p>Ask your approved AI assistant three questions about an upcoming renewal.</p><ul><li>What’s the latest agreement?</li><li>When do we need to act?</li><li>What happens if we do nothing?</li></ul><p>Can it answer all three and point to the contract language that proves it?</p><p><b>If it can’t, you’ve found your next improvement.</b></p></div>`
      : `<p>${c[2]}</p>` + (moves.length === 1 ? `<p class="only">${Q[moves[0]][3]}</p>` : `<ol>${moves.map(i => `<li>${Q[i][3]}</li>`).join('')}</ol>`);
    return `<div class="forest"><div class="wrap res"><div class="ring"><div><b>${r.total} / 12</b><span>${r.band}</span></div></div>
      <section><p class="rn-tag">Your renewal score</p><h1 tabindex="-1" data-focus>${b[0]}</h1><p>${c[0]}</p><p>${c[1]}</p></section></div></div>
    <section class="wrap rn-band"><div class="next"><div class="stand"><h2>Where you stand</h2>${AREAS.map((x, i) => `<p><span>${x[0]}</span><span>${r.areas[i]} / 3</span></p><div class="meter"><i></i></div>`).join('')}</div>
      <section class="rn-todo"><h2>What to Do Next</h2>${next}</section></div>
      <div class="forest rn-cta"><a class="btn btn-gold" href="/contact">${b[1]}</a><p>${c[3]}</p></div>
      <details class="review"><summary>Review All 12 Answers</summary>${Q.map((q, i) => `<div><p><b>${i + 1}. ${q[0]}</b></p><p>${q[1]}</p><p class="st ${saved.answers[i] ? 'ok' : ''}">${saved.answers[i] ? '✓ Evidence confirmed' : 'Needs review'}</p></div>`).join('')}</details>
      <button type="button" class="btn ink" id="rn-edit">Edit My Answers</button></section>`;
  }
  const waitScreen = failed => `<div class="wrap wait"><h1 tabindex="-1" data-focus>${failed ? 'We couldn’t load your results.' : 'Loading your results…'}</h1>${failed ? '<button type="button" class="btn ink" id="rn-retry">Try again</button>' : ''}</div>`;

  function render(focus = true) {
    mount++;
    const n = draft.step;
    intro.hidden = n !== 0;
    flow.innerHTML = n < 4 ? areaScreen(n) : n === 4 ? formScreen() : saved ? resultScreen() : waitScreen(false);
    if (n < 4) wireArea(n); else if (n === 4) wireForm(); else if (saved) wireResult(); else recover();
    if (!focus) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    flow.querySelector('[data-focus]').focus({ preventScroll: true });
    if (n < 4) say(`Area ${n + 1} of 4. ${AREAS[n][0]}`);
  }
  function go(step, focus) { draft.step = step; persist(); render(focus); }

  function wireArea(n) {
    flow.querySelectorAll('[data-q]').forEach(el => el.addEventListener('change', () => { draft.a[+el.dataset.q] = el.checked; persist(); }));
    $('rn-back')?.addEventListener('click', () => { if (!busy) go(n - 1); });
    const leave = $('rn-leave');
    $('rn-leave-stay').addEventListener('click', () => leave.close());
    $('rn-leave-go').addEventListener('click', () => { leave.close(); onward(n); });
    $('rn-next').addEventListener('click', () => {
      if (busy) return;
      if (draft.a.slice(n * 3, n * 3 + 3).some(Boolean)) onward(n); else leave.showModal();
    });
    storageWarning();
  }
  async function onward(n) {
    if (n < 3) return go(n + 1);
    /* results already seen in this tab: there is a saved record to update, so the form is not needed again */
    if (!saved && !draft.seen[1]) return go(4);
    const b = $('rn-next'), label = b.textContent;
    busy = true; b.disabled = true; b.textContent = 'Saving…'; $('rn-edit-error').textContent = ''; say('Saving…');
    flow.querySelectorAll('[data-q]').forEach(el => { el.disabled = true; });
    let why = '';
    if (!saved) { try { if (!await current()) why = 'none'; } catch { why = 'unknown'; } }
    if (!why) why = await update();
    busy = false;
    if (!why) return go(5);
    if (why === 'none' || why === 'session_required' || why === 'not_found') { saved = null; draft.seen[1] = false; return go(4); }
    b.disabled = false; b.textContent = label;
    flow.querySelectorAll('[data-q]').forEach(el => { el.disabled = false; });
    $('rn-edit-error').textContent = 'We couldn’t save your changes. Please try again.';
  }

  function wireForm() {
    const form = flow.querySelector('form'), inputs = FIELDS.map((f, i) => $('f' + i)), agree = $('rn-agree'), button = form.querySelector('[type=submit]'), problem = $('rn-save-error');
    const values = () => inputs.map(el => el.value.trim().normalize('NFC'));
    const mark = (el, box, text) => { box.textContent = text; if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); return !text; };
    const checkField = i => {
      const v = values()[i], f = FIELDS[i];
      return mark(inputs[i], $('e' + i), !v || /[\u0000-\u001f\u007f-\u009f]/.test(v) ? f[3] + '.' : v.length > f[4] ? `Use ${f[4]} characters or fewer.` : '');
    };
    const checkAgree = () => mark(agree, $('rn-agree-error'), agree.checked ? '' : ' Please check the consent box to see your score.');
    inputs.forEach((el, i) => el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) checkField(i); }));
    agree.addEventListener('change', checkAgree);
    $('rn-answers').addEventListener('click', () => { if (!busy) go(3); });
    if (main.dataset.turnstileSitekey) mountChallenge(form.querySelector('.cf-turnstile'));
    onPanel(0, form);
    /* open the session now, and catch a save whose reply never arrived */
    const ready = current().then(async found => { if (found && !busy && form.isConnected) await finish(); }).catch(() => {});

    async function finish() {
      if (!same(saved.answers, draft.a)) await update(); /* answers changed while the first reply was missing */
      inputs.forEach(el => { el.value = ''; }); agree.checked = false;
      go(5);
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;
      const okFields = inputs.map((_, i) => checkField(i)), okAgree = checkAgree();
      const first = okFields.indexOf(false);
      if (first > -1) return inputs[first].focus();
      if (!okAgree) return agree.focus();
      busy = true; button.disabled = true; button.textContent = 'Saving…'; problem.textContent = ''; say('Saving…');
      inputs.forEach(el => { el.readOnly = true; });
      await ready;
      let why = '';
      if (!saved) {
        const [full_name, company, designation] = values();
        why = await create({ full_name, company, designation, assessment_consent: true, ...VERSIONS, answers: draft.a.slice() });
        if (why === 'session_required') { try { why = await current() ? '' : await create({ full_name, company, designation, assessment_consent: true, ...VERSIONS, answers: draft.a.slice() }); } catch { why = 'unknown'; } }
      }
      if (!why) { await finish(); busy = false; return; }
      busy = false; button.disabled = false; button.textContent = 'Show Me My Score →';
      /* while the outcome is unknown the same details are sent again, so they stay locked */
      inputs.forEach(el => { el.readOnly = !!request; });
      if (why === 'consent_version_changed') {
        agree.checked = false;
        problem.textContent = 'Our Privacy Notice has changed since you opened this page. Please reload the page and check the box again. Your answers are kept.';
      } else problem.textContent = SAVE_FAILED;
    });
  }

  function wireResult() {
    flow.querySelector('.ring').style.setProperty('--v', saved.result.total * 30 + 'deg');
    flow.querySelectorAll('.meter i').forEach((el, i) => { el.style.width = saved.result.areas[i] / 3 * 100 + '%'; });
    $('rn-edit').addEventListener('click', () => go(0));
    onPanel(1, flow.querySelector('.res'));
  }
  /* a refresh on the results: the server says what was saved */
  async function recover() {
    const mine = mount;
    for (const pause of [0, 1500, 4000]) {
      if (pause) await new Promise(r => setTimeout(r, pause));
      try {
        const found = await current();
        if (mine !== mount) return;
        if (!found) { draft.seen[1] = false; return go(4); }
        draft.a = saved.answers.slice(); persist();
        return render();
      } catch { if (mine !== mount) return; }
    }
    flow.innerHTML = waitScreen(true);
    $('rn-retry').addEventListener('click', () => render());
  }

  /* ---------- start ---------- */
  let touched = 0;
  const touch = () => { if (!expireIfIdle() && Date.now() - touched > 15000) { touched = Date.now(); persist(); } };
  ['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, touch, { capture: true, passive: true }));
  window.addEventListener('focus', expireIfIdle);
  window.addEventListener('pageshow', e => { if (e.persisted) expireIfIdle(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) expireIfIdle(); });
  const restored = readDraft();
  begin(restored);
  persist();
  render(!!restored && restored.step > 0);
})();
