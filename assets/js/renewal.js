/* Contract renewal assessment: business details, one checklist, then results from the server.
   - The details and consent are saved when someone starts; the answers when they reveal their score.
   - Checked boxes and progress live in this tab only (sessionStorage) and expire after 30 idle minutes.
   - Name, email, company, designation, consent and score are never written to browser storage or analytics.
   - The checklist opens and results appear only after /api/v1/renewal-assessments confirms the save. */
(function () {
  const main = document.querySelector('[data-assessment]');
  if (!main) return;
  const { AREAS, Q, BANDS, COPY, ART, score } = window.CrebrlRenewal;
  const API = '/api/v1/renewal-assessments', GUIDE = '/resources/contract-renewal-checklist-2027';
  const VERSIONS = {
    consent_copy_version: main.dataset.consentCopyVersion,
    notice_version: main.dataset.noticeVersion,
    assessment_version: main.dataset.assessmentVersion
  };
  const flow = document.getElementById('rn-flow'), live = document.getElementById('rn-live');
  const $ = id => document.getElementById(id);
  const say = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 50); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  /* ---------- draft: checked boxes and position, nothing personal ---------- */
  const DRAFT = 'crebrlai:renewal:2027:v10', IDLE = 1800000, STEPS = ['form', 'checklist', 'results'], EVENTS = ['form', 'start', 'save', 'result'];
  let draft, storageOk = true;
  /* tabNonce only tells the server which of several open tabs is asking. It grants nothing by itself. */
  const newDraft = () => ({ v: 10, step: 'form', revision: 0, a: Array(12).fill(false), sent: [], tabNonce: crypto.randomUUID(), until: Date.now() + IDLE });
  function persist() {
    draft.until = Date.now() + IDLE;
    try { sessionStorage.setItem(DRAFT, JSON.stringify(draft)); }
    catch { if (storageOk) { storageOk = false; storageWarning(); } }
  }
  function readDraft() {
    try {
      const d = JSON.parse(sessionStorage.getItem(DRAFT)), left = d.until - Date.now();
      if (d.v === 10 && STEPS.includes(d.step) && Number.isInteger(d.revision) && d.revision >= 0 && /^[0-9a-f-]{36}$/.test(d.tabNonce)
        && Array.isArray(d.a) && d.a.length === 12 && d.a.every(x => typeof x === 'boolean') && Array.isArray(d.sent) && left > 0 && left <= IDLE)
        return { v: 10, step: d.step, revision: d.revision, a: d.a, sent: d.sent.filter(x => EVENTS.includes(x)), tabNonce: d.tabNonce, until: d.until };
    } catch { /* missing, corrupt or blocked */ }
    return null;
  }
  function storageWarning() {
    if (storageOk || $('rn-warn') || draft.step !== 'checklist') return;
    const p = document.createElement('p');
    p.id = 'rn-warn'; p.className = 'rn-warn';
    p.textContent = 'Temporary storage is unavailable. Refreshing may clear your answers.';
    flow.querySelector('.rn-book')?.prepend(p);
  }
  function begin(d) {
    draft = d || newDraft();
    journey = null; request = null; edit = null; eligible = {}; mount++;
  }
  function expireIfIdle() {
    if (busy || Date.now() < draft.until) return false;
    try { sessionStorage.removeItem(DRAFT); } catch {}
    begin(null); persist(); render();
    return true;
  }

  /* ---------- analytics: permission checked at the moment of every push ---------- */
  const analyticsAllowed = () => { try { return window.CrebrlConsent.allowed() === true; } catch { return false; } };
  let mount = 0, eligible = {};
  document.addEventListener('crebrlai:analytics-consent', e => { if (e.detail?.analytics !== true) { eligible = {}; mount++; } });
  /* each signal once per journey, and only if permission was already there when the step began */
  function signal(name, event, granted) {
    if (draft.sent.includes(name)) return;
    draft.sent.push(name); persist();
    try { if (granted && analyticsAllowed()) window.dataLayer.push({ event }); } catch { /* never blocks the journey */ }
  }
  /* fires once the panel is really visible */
  function onPanel(name, event, el) {
    const version = ++mount, granted = analyticsAllowed();
    const check = () => {
      if (mount !== version || !el.isConnected) return;
      if (document.visibilityState !== 'visible') { document.addEventListener('visibilitychange', check, { once: true }); return; }
      if (el.getClientRects().length) signal(name, event, granted);
    };
    requestAnimationFrame(() => requestAnimationFrame(check));
  }

  /* ---------- server ---------- */
  let journey = null;  /* { revision, answers, result } as last confirmed by the server; answers and result are null until completed */
  let request = null;  /* { key, payload } the start, kept unchanged while its outcome is unknown */
  let edit = null;     /* { key, payload } same for the answers */
  let busy = false;
  async function call(method, path, body, headers) {
    const res = await fetch(API + path, {
      method, redirect: 'error', cache: 'no-store', credentials: 'same-origin',
      headers: { 'X-Renewal-Tab': draft.tabNonce, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000)
    });
    if (res.status === 429) holdUntil = Date.now() + Math.min(Math.max(Number(res.headers.get('Retry-After')) || 10, 1), 60) * 1000;
    /* Cloudflare's own request limit answers with a web page instead of JSON. The API never saw that request. */
    const body429 = e => { if (res.status === 429) return { code: 'too_many_requests' }; throw e; };
    return { status: res.status, body: await res.json().catch(body429) };
  }
  let holdUntil = 0;
  /* take over what the server says, if it is complete and the score is the one these answers must give */
  function accept(b, answers) {
    if (b.assessment_version !== VERSIONS.assessment_version || !Number.isInteger(b.revision)) throw new Error('unexpected');
    if (b.status === 'Started' && b.revision === 0) { journey = { revision: 0, answers: null, result: null }; return; }
    const got = b.answers, r = b.result;
    if (b.status !== 'Completed' || b.revision < 1 || !Array.isArray(got) || got.length !== 12 || !got.every(v => typeof v === 'boolean') || (answers && !same(got, answers))) throw new Error('unexpected');
    const want = score(got);
    if (!r || !Array.isArray(r.areas) || r.total !== want.total || r.band !== want.band || !same(r.areas, want.areas)) throw new Error('mismatch');
    journey = { revision: b.revision, answers: got.slice(), result: { areas: want.areas, total: want.total, band: want.band } };
  }
  /* Opens the session needed for a start, or finds what this tab already saved. */
  async function current() {
    const { status, body } = await call('GET', '/current');
    if (status !== 200) throw new Error('unavailable');
    if (body.status === 'none') return false;
    accept(body);
    request = null;
    return true;
  }
  /* saved work found again: use its revision, and do not count it as new in analytics */
  function adopt() {
    draft.revision = journey.revision;
    draft.sent = [...new Set([...draft.sent, 'form', 'start', ...(journey.answers ? ['save', 'result'] : [])])];
    persist();
  }
  const newKey = payload => ({ key: crypto.randomUUID(), payload });
  /* both saves return '' when confirmed, otherwise a reason */
  async function start(details) {
    if (!request) { request = newKey({ ...details, assessment_consent: true, ...VERSIONS }); eligible.start = analyticsAllowed(); }
    const sent = request;
    let r;
    try { r = await call('POST', '', sent.payload, { 'Idempotency-Key': sent.key, ...(await challenge()) }); }
    catch { return 'unknown'; }
    const { status, body: b } = r;
    if (b?.saved === true && ((status === 201 && b.replayed === false) || (status === 200 && b.replayed === true))) {
      try { accept(b); } catch { return 'unknown'; }
      request = null;
      signal('start', 'renewal_start_saved', eligible.start);
      return '';
    }
    if (b?.code === 'already_started') { try { if (await current()) return ''; } catch {} return 'unknown'; }
    /* a clear refusal means nothing was written, so the next attempt may differ */
    if (status >= 400 && status < 500) { request = null; return b?.code === 'invalid_fields' && b.business_email ? 'email_' + b.business_email : b?.code || 'rejected'; }
    return 'unknown';
  }
  async function complete() {
    if (!edit && journey.answers && journey.revision === draft.revision && same(journey.answers, draft.a)) return '';
    if (!edit) {
      edit = newKey({ revision: draft.revision, assessment_version: VERSIONS.assessment_version, answers: draft.a.slice() });
      eligible.save = analyticsAllowed();
    }
    const sent = edit;
    let r;
    try { r = await call('PATCH', '/current', sent.payload, { 'Idempotency-Key': sent.key }); } catch { return 'unknown'; }
    const { status, body: b } = r;
    if (status === 200 && b?.saved === true) {
      try { accept(b, sent.payload.answers); } catch { return 'unknown'; }
      edit = null;
      draft.revision = journey.revision; persist();
      if (b.first_completion === true) signal('save', 'renewal_save_confirmed', eligible.save); /* Tag Manager turns this into renewal_complete */
      return same(journey.answers, draft.a) ? '' : complete(); /* boxes changed while an earlier reply was missing */
    }
    if (status >= 400 && status < 500) {
      edit = null;
      if (b?.code !== 'revision_conflict') return b?.code || 'rejected';
      /* a duplicated tab or a lost reply moved the record on: find out what is saved before writing again */
      try { if (!await current()) return 'session_required'; } catch { return 'unknown'; }
      if (journey.answers && same(journey.answers, draft.a)) { adopt(); return ''; }
      return 'conflict';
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
  const FIELDS = [
    ['full_name', 'Full Name *', 'text', 'name', 'Alex Morgan', 120, 'Enter your full name.'],
    ['business_email', 'Business Email *', 'email', 'email', 'alex@company.com', 254, 'Enter a valid business email address.'],
    ['company', 'Company Name *', 'text', 'organization', 'Company name', 120, 'Enter your company name.'],
    ['designation', 'Designation', 'text', 'organization-title', 'Job title', 120, '']
  ];
  const COMPANY_EMAIL = 'Please use your company email address.';
  const formScreen = () => `<div class="forest"><div class="wrap gate"><div><p class="rn-tag">Contract renewal assessment 2027</p><h1 tabindex="-1" data-focus>Your next renewal deserves <em>a second thought.</em></h1><p class="big">12 strategic questions. Four areas of assessment. One personalized renewal score.</p><p>10–15 minutes · Instant results</p><div class="rn-sheet">${ART.sheet}</div><a class="plain" href="${GUIDE}">← Back to the guide</a></div>
    <form novalidate method="post" action="${GUIDE}/assessment"><p class="rn-warn" id="rn-notice" hidden></p><h2>A Little About You</h2><p class="quiet">Fields marked * are required.</p>
    ${FIELDS.map((f, i) => `<label for="f${i}">${f[1]}</label><input type="${f[2]}" id="f${i}" autocomplete="${f[3]}" placeholder="${f[4]}" maxlength="${f[5]}" ${f[6] ? 'required ' : ''}aria-describedby="e${i}"><span class="rn-err" id="e${i}" aria-live="polite"></span>`).join('')}
    <p class="quiet" id="rn-why">We save your details when you start, even if you don’t finish. When you reveal your score, we save your responses and results to provide recommendations and understand overall renewal readiness.</p>
    <div class="agree"><input type="checkbox" id="rn-agree" autocomplete="off" required aria-describedby="rn-why rn-agree-error"><div><label for="rn-agree">I consent to CrebrlAI storing my details, responses, and results as described in the</label> <a href="/privacy" target="_blank" rel="noopener">Privacy Notice</a>.<span class="rn-err" id="rn-agree-error" aria-live="polite"></span></div></div>
    <div class="cf-turnstile"></div>
    <button type="submit" class="btn btn-gold">Start My Assessment →</button><p class="rn-err" id="rn-save-error" role="alert"></p></form></div></div>`;

  const two = n => String(n).padStart(2, '0');
  const row = k => `<label class="rn-row" for="q${k}"><input type="checkbox" id="q${k}" data-q="${k}" autocomplete="off" ${draft.a[k] ? 'checked' : ''}><span><b>${two(k + 1)}. ${Q[k][0]}</b><span>${Q[k][1]}</span></span></label>`;
  const checklistScreen = () => `<div class="wrap rn-intro"><p class="rn-tag">Contract renewal assessment 2027</p><h1 tabindex="-1" data-focus>Who gets the final say? <span>You or Auto-Renewal?</span></h1>
    <section class="rn-how" aria-label="How to use your checklist"><ol role="list"><li>Choose <strong>one upcoming contract.</strong></li><li>Check each statement you can <strong>support with evidence.</strong></li><li>If you’re unsure, <strong>leave it unchecked.</strong></li></ol>
    <div class="rn-glance"><p>${ART.facts[0]}10–15 minutes</p><p>${ART.facts[1]}12 strategic questions</p><p>${ART.facts[2]}Instant results</p></div></section></div>
    <div class="wrap rn-stack"><nav class="rn-toc" aria-label="Your checklist"><p class="rn-tag">Your checklist</p>${AREAS.map((x, i) => `<button type="button" class="t${i}" data-jump="${i}"><span>${two(i + 1)}</span>${x[0]}</button>`).join('')}
      <p class="rn-count" aria-live="polite" data-count></p><div class="rn-dots" aria-hidden="true">${'<i></i>'.repeat(12)}</div><p>Each checked box earns one point. Unchecked statements will appear as “Needs review.”</p></nav>
    <div class="rn-jump"><select id="rn-jump" class="t0" aria-label="Jump to a checklist section">${AREAS.map((x, i) => `<option value="${i}">${two(i + 1)} · ${x[0]}</option>`).join('')}</select><span aria-live="polite" data-short></span></div>
    <div class="rn-book">${AREAS.map((x, i) => `<section class="rn-block t${i}" tabindex="-1" aria-labelledby="rn-a${i}"><div class="rn-head"><div>${ART.areas[i]}<div><p class="rn-tag">Questions ${i * 3 + 1}–${i * 3 + 3}</p><h2 id="rn-a${i}">${x[0]}</h2></div></div><p>${x[1]}</p></div>${[0, 1, 2].map(j => row(i * 3 + j)).join('')}</section>`).join('')}
      <div class="rn-finish forest"><div><b data-count></b><small>Leave anything you can’t verify unchecked.</small></div><button type="button" class="btn btn-gold" id="rn-reveal">Reveal My Renewal Score →</button></div><p class="rn-err" id="rn-edit-error" role="alert"></p></div></div>
    <dialog class="rn-dialog" id="rn-zero" aria-labelledby="rn-zero-title"><h2 id="rn-zero-title">No statements confirmed yet</h2><p>You can still see your score of 0 out of 12, or go back to check your answers.</p><div class="acts"><button type="button" class="plain" id="rn-zero-stay">Review Answers</button><button type="button" class="btn ink" id="rn-zero-go">Show My Score →</button></div></dialog>
    <dialog class="rn-dialog" id="rn-conflict" aria-labelledby="rn-conflict-title"><h2 id="rn-conflict-title">Your saved answers have changed</h2><p>Different answers were saved for this assessment, perhaps from another tab. Which ones do you want to keep?</p><div class="acts"><button type="button" class="plain" id="rn-keep-saved">Use Saved Answers</button><button type="button" class="btn ink" id="rn-keep-mine">Save These Answers</button></div></dialog>`;

  function resultScreen() {
    const r = journey.result, moves = score(journey.answers).moves;
    const c = COPY[r.total === 0 ? 'zero' : r.total === 12 ? 'perfect' : r.band], b = BANDS[r.band];
    const next = r.total === 12
      ? `<p><b>${c[2]}</b></p><div class="only"><p>Ask your approved AI assistant three questions about an upcoming renewal.</p><ol><li>What’s the latest agreement?</li><li>When do we need to act?</li><li>What happens if we do nothing?</li></ol><p>Can it answer all three and point to the contract language that proves it?</p><p><b>If it can’t, you’ve found your next improvement.</b></p></div>`
      : `<p>${c[2]}</p>` + (moves.length === 1 ? `<p class="only">${Q[moves[0]][2]}</p>` : `<ol>${moves.map(i => `<li>${Q[i][2]}</li>`).join('')}</ol>`);
    return `<div class="forest"><div class="wrap res"><div class="ring"><div><b>${r.total} / 12</b><span>${r.band}</span></div></div>
      <section><p class="rn-tag">Your renewal score</p><h1 tabindex="-1" data-focus>${b[0]}</h1><p>${c[0]}</p><p>${c[1]}</p></section></div></div>
    <section class="wrap rn-band"><div class="next"><div class="stand"><h2>Where you stand</h2>${AREAS.map((x, i) => `<p><span>${x[0]}</span><span>${r.areas[i]} / 3</span></p><div class="meter"><i></i></div>`).join('')}</div>
      <section class="rn-todo"><h2>What to Do Next</h2>${next}</section></div>
      <div class="forest rn-cta"><a class="btn btn-gold" href="/contact" target="_blank" rel="noopener">${b[1]}</a><p>${c[3]}</p></div>
      <details class="review"><summary>Review All 12 Answers</summary>${Q.map((q, i) => `<div><p><b>${two(i + 1)}. ${q[0]}</b></p><p>${q[1]}</p><p class="st ${journey.answers[i] ? 'ok' : ''}">${journey.answers[i] ? '✓ Evidence confirmed' : 'Needs review'}</p></div>`).join('')}</details>
      <button type="button" class="btn ink" id="rn-edit">Edit My Answers</button></section>`;
  }
  const waitScreen = failed => `<div class="wrap wait"><h1 tabindex="-1" data-focus>${failed ? 'We couldn’t load your assessment.' : 'Loading your assessment…'}</h1>${failed ? '<button type="button" class="btn ink" id="rn-retry">Try again</button>' : ''}</div>`;

  let cleanup = null;
  function render(focus = true, notice = '') {
    mount++;
    cleanup?.(); cleanup = null;
    const step = draft.step;
    if (step === 'form') { flow.innerHTML = formScreen(); wireForm(notice); }
    else if (!journey) { flow.innerHTML = waitScreen(false); recover(); }
    else if (step === 'checklist') { flow.innerHTML = checklistScreen(); wireChecklist(); }
    else { flow.innerHTML = resultScreen(); wireResult(); }
    if (!focus) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    flow.querySelector('[data-focus]').focus({ preventScroll: true });
  }
  function go(step, notice) { draft.step = step; persist(); render(true, notice); }
  /* the server no longer knows this tab: the details are needed again, the checked boxes are not lost */
  function restart(notice) {
    const a = draft.a;
    begin(null); draft.a = a;
    go('form', notice);
  }
  const ENDED = 'Your session has ended. Please enter your details again. Your checked statements are kept.';

  /* keep a button locked while the server has asked us to wait */
  function release(button) {
    const left = holdUntil - Date.now();
    if (left > 0) setTimeout(() => { button.disabled = false; }, left); else button.disabled = false;
  }
  const problemText = why => why === 'too_many_requests' ? 'Too many attempts. Please wait a moment and try again.' : why === 'assessment_version_changed' ? 'This assessment has been updated since you started. Please reload the page.' : '';

  function wireForm(notice) {
    const form = flow.querySelector('form'), inputs = FIELDS.map((f, i) => $('f' + i)), agree = $('rn-agree'), button = form.querySelector('[type=submit]'), problem = $('rn-save-error');
    if (notice) { $('rn-notice').textContent = notice; $('rn-notice').hidden = false; say(notice); }
    const values = () => inputs.map(el => el.value.trim().normalize('NFC'));
    const mark = (el, box, text) => { if (box.textContent !== text) box.textContent = text; if (text) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); return !text; };
    const checkField = i => {
      const v = values()[i], f = FIELDS[i];
      let text = (!v && f[6]) || (/[\u0000-\u001f\u007f-\u009f]/.test(v) ? f[6] || 'Remove special characters.' : v.length > f[5] ? `Use ${f[5]} characters or fewer.` : '');
      if (!text && i === 1) text = { invalid: f[6], personal: COMPANY_EMAIL }[window.CrebrlBusinessEmail.check(v)] || '';
      return mark(inputs[i], $('e' + i), text);
    };
    const checkAgree = () => mark(agree, $('rn-agree-error'), agree.checked ? '' : 'Please confirm your consent to continue.');
    inputs.forEach((el, i) => {
      el.addEventListener('blur', () => { if (el.value.trim() || el.hasAttribute('aria-invalid')) checkField(i); });
      el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) checkField(i); });
    });
    agree.addEventListener('change', checkAgree);
    if (main.dataset.turnstileSitekey) mountChallenge(form.querySelector('.cf-turnstile'));
    onPanel('form', 'renewal_form_view', form);
    /* open the session now, and catch a start whose reply never arrived */
    const ready = current().then(found => { if (found && !busy && form.isConnected) opened(); }).catch(() => {});

    function opened() {
      inputs.forEach(el => { el.value = ''; }); agree.checked = false;
      if (journey.answers) draft.a = journey.answers.slice();
      adopt();
      go(journey.answers ? 'results' : 'checklist');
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
      if (!journey) {
        const [full_name, business_email, company, designation] = values(), details = { full_name, business_email, company, designation: designation || null };
        why = await start(details);
        if (why === 'session_required') { try { why = await current() ? '' : await start(details); } catch { why = 'unknown'; } }
      }
      busy = false;
      if (!why) return opened();
      release(button); button.textContent = 'Start My Assessment →';
      /* while the outcome is unknown the same details are sent again, so they stay locked */
      inputs.forEach(el => { el.readOnly = !!request; });
      if (why === 'consent_version_changed') {
        agree.checked = false;
        problem.textContent = 'Our Privacy Notice has changed since you opened this page. Please reload the page, read the notice and confirm your consent again.';
      } else if (why === 'email_personal' || why === 'email_invalid') {
        mark(inputs[1], $('e1'), why === 'email_personal' ? COMPANY_EMAIL : FIELDS[1][6]); inputs[1].focus();
      } else problem.textContent = problemText(why) || 'We couldn’t save your details. Please try again.';
    });
  }

  function wireChecklist() {
    const boxes = [...flow.querySelectorAll('[data-q]')], jumps = [...flow.querySelectorAll('[data-jump]')], blocks = [...flow.querySelectorAll('.rn-block')], menu = $('rn-jump'), dots = [...flow.querySelectorAll('.rn-dots i')];
    const reveal = $('rn-reveal'), problem = $('rn-edit-error'), zero = $('rn-zero'), conflict = $('rn-conflict');
    const count = () => {
      const n = draft.a.filter(Boolean).length;
      flow.querySelectorAll('[data-count]').forEach(el => { el.textContent = `${n} statement${n === 1 ? '' : 's'} confirmed`; });
      flow.querySelector('[data-short]').textContent = `${n} confirmed`;
      dots.forEach((el, i) => el.classList.toggle('yes', draft.a[i]));
    };
    boxes.forEach((el, i) => el.addEventListener('change', () => { draft.a[i] = el.checked; persist(); count(); }));
    count();
    /* section navigation follows the scroll position, and the other way round */
    const jump = i => { blocks[i].focus({ preventScroll: true }); blocks[i].scrollIntoView({ block: 'start' }); };
    jumps.forEach((el, i) => el.addEventListener('click', () => jump(i)));
    menu.addEventListener('change', () => jump(+menu.value));
    let queued = false;
    const follow = () => {
      queued = false;
      let n = 0;
      const line = Math.max(innerHeight * .3, 190);
      blocks.forEach((el, i) => { if (el.getBoundingClientRect().top < line) n = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) n = 3;
      jumps.forEach((el, i) => { if (i === n) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
      menu.value = String(n); menu.className = 't' + n;
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(follow); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    cleanup = () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
    follow();

    async function save() {
      if (busy) return;
      busy = true; problem.textContent = '';
      /* let the click finish first: Tag Manager reads the button's label from it */
      await new Promise(done => setTimeout(done));
      reveal.disabled = true; reveal.textContent = 'Saving…'; say('Saving…');
      boxes.forEach(el => { el.disabled = true; });
      const why = await complete();
      busy = false;
      if (!why) return go('results');
      if (['session_required', 'origin_not_allowed'].includes(why)) return restart(ENDED);
      release(reveal); reveal.textContent = 'Reveal My Renewal Score →';
      boxes.forEach(el => { el.disabled = false; });
      if (why === 'conflict') return conflict.showModal();
      problem.textContent = problemText(why) || 'We couldn’t save your answers. Please try again.';
    }
    reveal.addEventListener('click', () => { if (busy) return; if (draft.a.some(Boolean)) save(); else zero.showModal(); });
    $('rn-zero-stay').addEventListener('click', () => zero.close());
    $('rn-zero-go').addEventListener('click', () => { zero.close(); save(); });
    $('rn-keep-mine').addEventListener('click', () => { conflict.close(); draft.revision = journey.revision; persist(); save(); });
    $('rn-keep-saved').addEventListener('click', () => { conflict.close(); draft.a = journey.answers.slice(); adopt(); go('results'); });
    storageWarning();
  }

  function wireResult() {
    flow.querySelector('.ring').style.setProperty('--v', journey.result.total * 30 + 'deg');
    flow.querySelectorAll('.meter i').forEach((el, i) => { el.style.width = journey.result.areas[i] / 3 * 100 + '%'; });
    $('rn-edit').addEventListener('click', () => go('checklist'));
    onPanel('result', 'renewal_result_view', flow.querySelector('.res'));
  }

  /* after a refresh the server says what was saved, before anything is shown */
  async function recover() {
    const mine = mount;
    for (const pause of [0, 1500, 4000]) {
      if (pause) await new Promise(r => setTimeout(r, pause));
      try {
        const found = await current();
        if (mine !== mount) return;
        if (!found) return restart(ENDED);
        /* an edit in progress on the saved version stays open; otherwise the saved result wins */
        const editing = draft.step === 'checklist' && (!journey.answers || draft.revision === journey.revision || !same(draft.a, journey.answers));
        const revision = draft.revision;
        adopt();
        if (editing) draft.revision = revision; else if (journey.answers) draft.a = journey.answers.slice();
        draft.step = editing || !journey.answers ? 'checklist' : 'results';
        persist();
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
  render(!!restored && restored.step !== 'form');
})();
