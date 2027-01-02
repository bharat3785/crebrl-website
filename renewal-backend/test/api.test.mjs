/* node --test renewal-backend/test/   (Node 22 or later, nothing to install) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import source, { scoreAnswers } from '../worker/src/index.js';
import { fakeGoogle } from './fake-google.mjs';

/* WORKER=/path/to/pasted-file.js runs the same tests on a built file */
const worker = process.env.WORKER ? (await import(process.env.WORKER)).default : source;

const root = new URL('../../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8');
const page = vm.createContext({});
vm.runInContext(text('assets/js/renewal-content.js'), page);
const { score, Q } = page.CrebrlRenewal;

/* the versions on the page; a pasted file must use its own and ignore old ones left in the settings */
const onPage = n => text('resources/contract-renewal-checklist-2027/assessment.html').match(new RegExp(`data-${n}="([^"]+)"`))[1];
const NOTICE = onPage('notice-version'), COPY = onPage('consent-copy-version'), VERSION = onPage('assessment-version'), pasted = !!process.env.WORKER;
const PREVIOUS = text('renewal-backend/worker/src/live.js').match(/PREVIOUS_NOTICE_VERSION: '([^']+)'/)[1];
const URL_ = 'https://crebrl.ai/api/v1/renewal-assessments';
async function rig(extra = {}) {
  const g = fakeGoogle('backend');
  await new Promise(r => g.server.listen(0, r));
  g.server.unref();
  const env = { SESSION_SECRET: 'session', BACKEND_SECRET: 'backend', BACKEND_URL: `http://127.0.0.1:${g.server.address().port}/exec`, NOTICE_VERSION: pasted ? '2026-12-28' : NOTICE, CONSENT_COPY_VERSION: pasted ? 'old' : COPY, ASSESSMENT_VERSION: pasted ? 'old' : VERSION, PREVIOUS_NOTICE_VERSION: pasted ? 'old' : PREVIOUS, ...extra };
  const visitor = (tab = randomUUID(), jar = { cookie: '' }) => {
    const call = async (method, path, body, headers = {}) => {
      const h = { 'X-Renewal-Tab': tab, ...(method === 'GET' ? {} : { Origin: 'https://crebrl.ai', 'Content-Type': 'application/json' }), ...(jar.cookie ? { Cookie: jar.cookie } : {}), ...headers };
      for (const k in h) if (h[k] === null) delete h[k];
      const res = await worker.fetch(new Request(URL_ + path, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), env);
      const set = res.headers.get('Set-Cookie');
      if (set) { jar.cookie = set.split(';')[0]; jar.raw = set; }
      return { status: res.status, body: await res.json(), headers: res.headers };
    };
    return { tab, jar, get: () => call('GET', '/current'), post: (b, k = randomUUID(), h) => call('POST', '', b, { 'Idempotency-Key': k, ...h }), patch: (b, k = randomUUID(), h) => call('PATCH', '/current', b, { 'Idempotency-Key': k, ...h }), call };
  };
  return { g, env, visitor };
}
const EXAMPLE = [true, true, false, true, true, true, false, true, false, true, true, false];
const entry = (o = {}) => ({ full_name: 'Sam Rivera', business_email: 'sam@company.test', company: 'Example Co', designation: 'Procurement Lead', assessment_consent: true, consent_copy_version: COPY, notice_version: NOTICE, assessment_version: VERSION, ...o });
const change = (revision, answers) => ({ revision, assessment_version: VERSION, answers });
/* sheet rows as { column: value } */
const table = (g, name) => g.rows(name).map(r => Object.fromEntries(g.tabs.get(name).rows[0].map((h, i) => [h, r[i] ?? ''])));
const people = g => table(g, 'Submissions'), answersOf = r => Object.keys(r).filter(k => /^q\d\d$/.test(k)).map(k => r[k]);
const SCORES = ['renewal_decisions', 'commercial_value', 'terms_and_risk', 'ownership_and_accountability', 'total', 'band'];

test('scoring: all 4,096 combinations agree between page and server', () => {
  for (let n = 0; n < 4096; n++) {
    const a = Array.from({ length: 12 }, (_, i) => !!(n >> i & 1)), s = score(a), w = scoreAnswers(a), count = a.filter(Boolean).length;
    assert.equal(s.total, count); assert.equal([...s.areas].reduce((x, y) => x + y), count);
    assert.deepEqual({ areas: [...s.areas], total: s.total, band: s.band }, w);
    const m = [...s.moves];
    assert.ok(m.every(i => !a[i]) && new Set(m).size === m.length && m.length === Math.min(3, 12 - count));
  }
});

test('scoring: the 13 fixtures in the handoff', () => {
  const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const F = [[0, R(1, 12), '0/0/0/0', [1, 10, 2]], [1, R(1, 11), '0/0/0/1', [1, 10, 2]], [2, R(1, 10), '0/0/0/2', [1, 10, 2]], [3, R(1, 9), '0/0/0/3', [1, 2, 3]], [4, R(1, 8), '0/0/1/3', [1, 2, 3]], [5, [...R(2, 7), 10], '1/0/2/2', [10, 2, 3]], [6, [2, 4, 6, 7, 9, 10], '2/1/1/2', [2, 4, 6]], [7, R(1, 5), '0/1/3/3', [1, 2, 3]], [8, R(1, 4), '0/2/3/3', [1, 2, 3]], [9, [3, 8, 12], '2/3/2/2', [3, 8, 12]], [10, [8, 12], '3/3/2/2', [8, 12]], [11, [12], '3/3/3/2', [12]], [12, [], '3/3/3/3', []]];
  for (const [total, open, areas, moves] of F) {
    const s = score(Q.map((_, i) => !open.includes(i + 1)));
    assert.equal(s.total, total); assert.equal([...s.areas].join('/'), areas); assert.deepEqual([...s.moves].map(i => i + 1), moves);
    assert.equal(s.band, total <= 5 ? 'Reactive' : total <= 9 ? 'Managed' : 'Strategic');
  }
});

test('the page, the Worker settings and the contact forms name the same versions', () => {
  const html = text('resources/contract-renewal-checklist-2027/assessment.html'), cfg = text('renewal-backend/worker/wrangler.jsonc');
  const pick = n => html.match(new RegExp(`data-${n}="([^"]+)"`))[1];
  for (const [n, v] of [['notice-version', 'NOTICE_VERSION'], ['consent-copy-version', 'CONSENT_COPY_VERSION'], ['assessment-version', 'ASSESSMENT_VERSION']])
    assert.equal(cfg.split(`"${v}": "${pick(n)}"`).length, 3, n);
  for (const f of ['live', 'staging']) assert.ok(text(`renewal-backend/worker/src/${f}.js`).includes(`NOTICE_VERSION: '${pick('notice-version')}', CONSENT_COPY_VERSION: '${pick('consent-copy-version')}', ASSESSMENT_VERSION: '${pick('assessment-version')}'`), f);
  assert.ok(text('assets/js/site.js').includes(`NOTICE_VERSION = '${pick('notice-version')}'`));
  assert.ok(text('privacy.html').includes(`Version ${pick('notice-version')}`));
});

test('start, complete, edit, read back', async () => {
  const { g, visitor } = await rig(), v = visitor();
  assert.deepEqual((await v.get()).body, { status: 'none' });
  assert.match(v.jar.raw, /^__Secure-renewal=.*Path=\/api\/v1\/renewal-assessments; Secure; HttpOnly; SameSite=Strict$/);
  const r = await v.post(entry({ full_name: ' =HYPERLINK("x") Zoë 李 ' }));
  assert.equal(r.status, 201); assert.equal(r.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(r.body, { saved: true, replayed: false, submission_id: r.body.submission_id, status: 'Started', revision: 0, assessment_version: VERSION });
  const [s] = people(g);
  assert.equal(g.tabs.get('Submissions').rows[0].length, 26); assert.equal(g.rows('Responses').length, 0, 'no answers yet');
  assert.deepEqual([s.full_name, s.business_email, s.assessment_consent, s.purpose, s.status, s.revision, s.completed_at_utc], ['=HYPERLINK("x") Zoë 李', 'sam@company.test', true, 'renewal_assessment', 'Started', 0, '']);
  assert.ok(SCORES.every(k => s[k] === '')); assert.equal(s.started_at_utc, s.consented_at_utc);
  assert.equal(Date.parse(s.expires_at_utc) - Date.parse(s.started_at_utc), 365 * 86400000);
  assert.deepEqual((await v.get()).body, { status: 'Started', revision: 0, assessment_version: VERSION });

  const done = await v.patch(change(0, EXAMPLE));
  assert.equal(done.status, 200);
  assert.deepEqual(done.body, { saved: true, replayed: false, first_completion: true, status: 'Completed', revision: 1, assessment_version: VERSION, answers: EXAMPLE, result: { areas: [2, 3, 1, 2], total: 8, band: 'Managed' } });
  const [s1] = people(g), [q1] = table(g, 'Responses');
  assert.deepEqual([s1.status, s1.revision, ...SCORES.map(k => s1[k])], ['Completed', 1, 2, 3, 1, 2, 8, 'Managed']);
  assert.deepEqual([s1.full_name, s1.started_at_utc, s1.consented_at_utc, s1.notice_version], [s.full_name, s.started_at_utc, s.consented_at_utc, NOTICE]);
  assert.equal(s1.expires_at_utc, g.ctx.addMonths_(new Date(s.started_at_utc), 12).toISOString());
  assert.deepEqual([q1.submission_id, q1.revision, answersOf(q1)], [s1.submission_id, 1, EXAMPLE]); assert.ok(!JSON.stringify(q1).includes('company.test'));

  const nine = EXAMPLE.with(2, true), e = await v.patch(change(1, nine));
  assert.deepEqual([e.status, e.body.result.total, e.body.revision, e.body.first_completion], [200, 9, 2, false]);
  const [s2] = people(g), [q2] = table(g, 'Responses');
  assert.equal(g.rows('Submissions').length + g.rows('Responses').length, 2);
  for (const k of ['started_at_utc', 'completed_at_utc', 'consented_at_utc', 'expires_at_utc']) assert.equal(s2[k], s1[k], k);
  assert.deepEqual([s2.revision, s2.total, q2.revision, answersOf(q2)], [2, 9, 2, nine]);
  const back = (await v.get()).body;
  assert.deepEqual([back.status, back.answers, back.revision], ['Completed', nine, 2]);
  assert.ok(!/Zo|company\.test|submission_id/.test(JSON.stringify(back)), 'no contact details come back');
});

test('designation is optional and stays an empty cell', async () => {
  const { g, visitor } = await rig();
  for (const d of [null, '', '   ']) { const v = visitor(); await v.get(); assert.equal((await v.post(entry({ designation: d }))).status, 201); }
  assert.ok(people(g).every(r => r.designation === ''));
});

test('every score from 0 to 12 is saved as the server counts it', async () => {
  const { g, visitor } = await rig();
  for (let n = 0; n <= 12; n++) {
    const v = visitor(); await v.get(); await v.post(entry());
    const r = (await v.patch(change(0, Array.from({ length: 12 }, (_, i) => i < n)))).body.result;
    assert.deepEqual([r.total, r.band], [n, n <= 5 ? 'Reactive' : n <= 9 ? 'Managed' : 'Strategic']);
  }
  assert.deepEqual([people(g)[0].total, people(g)[0].band, answersOf(table(g, 'Responses')[0])], [0, 'Reactive', Array(12).fill(false)]);
});

test('business email: the page and the server share one rule', async () => {
  const { g, visitor } = await rig(), v = visitor(); await v.get();
  const try_ = async e => { const r = await v.post(entry({ business_email: e })); assert.equal(r.status, 422, e); assert.deepEqual(r.body.fields, ['business_email']); return r.body.business_email; };
  for (const e of ['a@gmail.com', 'A@GMAIL.com', 'a@mail.yahoo.co.in', 'a@yahoo.es', 'a@outlook.de', 'a@gmx.net', 'a@hotmail.co.uk', 'a@live.nl', 'a@icloud.com', 'a@example.org']) assert.equal(await try_(e), 'personal', e);
  for (const e of ['a', 'a@b', 'a b@c.com', '.a@c.com', 'a..b@c.com', 'a@-c.com', 'a@c.c1', 'x'.repeat(65) + '@c.com', 'a@' + 'x'.repeat(64) + '.com']) assert.equal(await try_(e), 'invalid', e);
  assert.equal(g.rows('Submissions').length, 0);
  for (const e of ['a.b+c@Acme.co.uk', 'a@alive.com', 'a@outlook.acme.com']) { const w = visitor(); await w.get(); assert.equal((await w.post(entry({ business_email: e }))).status, 201, e); }
  assert.ok(text('assets/js/renewal.js').includes('CrebrlBusinessEmail.check'));
});

test('invalid requests write nothing', async () => {
  const { g, visitor } = await rig(), v = visitor(); await v.get();
  for (const o of [{ assessment_consent: undefined }, { assessment_consent: false }, { assessment_consent: 'true' }, { assessment_consent: 1 }, { full_name: '  ' }, { full_name: 'a'.repeat(121) }, { business_email: undefined }, { company: '' }, { company: 'a'.repeat(121) }, { company: 5 }, { designation: 'a\u0007b' }, { designation: 5 }, { designation: undefined }, { answers: EXAMPLE }, { total: 12 }, { notice_version: '' }]) {
    const r = await v.post(entry(o));
    assert.equal(r.status, 422, JSON.stringify(o)); assert.equal(r.body.saved, false); assert.ok(!JSON.stringify(r.body).includes('Rivera'));
  }
  for (const o of [{ notice_version: 'old' }, { consent_copy_version: 'old' }, { assessment_version: 'old' }]) {
    const stale = await v.post(entry(o));
    assert.deepEqual([stale.status, stale.body.code], [409, 'consent_version_changed']);
  }
  assert.equal((await v.patch(change(0, EXAMPLE))).status, 401, 'answers without a start');
  assert.equal((await v.post('{bad')).status, 400);
  assert.equal((await v.post('x'.repeat(5000))).status, 413);
  assert.equal((await v.post(entry(), 'not-a-uuid')).status, 400);
  assert.equal((await v.post(entry(), undefined, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await v.post(entry(), undefined, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await v.post(entry(), undefined, { Origin: null })).status, 403);
  assert.equal((await v.call('GET', '/current', undefined, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await v.call('DELETE', '', undefined)).status, 405);
  assert.equal((await v.call('GET', '/nope')).status, 404);
  assert.equal((await visitor().post(entry())).status, 401);
  assert.equal(g.rows('Submissions').length, 0);
  await v.post(entry());
  for (const b of [change(0, EXAMPLE.slice(1)), change(0, [...EXAMPLE, true]), change(0, EXAMPLE.with(0, 'true')), change(0, EXAMPLE.with(0, null)), change(0, EXAMPLE.with(0, 1)), change(0, undefined), change(-1, EXAMPLE), change('0', EXAMPLE), { ...change(0, EXAMPLE), total: 12 }, { ...change(0, EXAMPLE), band: 'Strategic' }])
    assert.equal((await v.patch(b)).status, 422, JSON.stringify(b));
  assert.equal((await v.patch({ ...change(0, EXAMPLE), assessment_version: '2027-v0' })).body.code, 'assessment_version_changed');
  assert.deepEqual([people(g)[0].status, g.rows('Responses').length], ['Started', 0]);
});

test('retrying a start: one record, original time, and conflicts refused', async () => {
  const { g, visitor, env } = await rig(), v = visitor(), key = randomUUID(); await v.get();
  g.net.dropReply = 1; /* saved, but the answer is lost */
  assert.equal((await v.post(entry(), key)).status, 503);
  const when = people(g)[0].consented_at_utc;
  env.NOTICE_VERSION = 'n2'; /* wording changes in between */
  const again = await v.post(entry(), key);
  assert.deepEqual([again.status, again.body.replayed, again.body.status], [200, true, 'Started']);
  assert.equal(people(g)[0].consented_at_utc, when);
  assert.equal((await v.post(entry({ company: 'Other' }), key)).body.code, 'key_conflict');
  assert.equal((await v.post(entry({ notice_version: 'n2' }))).body.code, 'already_started');
  await v.patch(change(0, EXAMPLE));
  const late = await v.post(entry(), key);
  assert.deepEqual([late.body.replayed, late.body.status, late.body.revision], [true, 'Completed', 1], 'never set back to Started');
  assert.equal(g.rows('Submissions').length, 1); assert.equal(people(g)[0].status, 'Completed');
});

test('retrying a completion: one linked pair of rows', async () => {
  const { g, visitor } = await rig(), v = visitor(), key = randomUUID(); await v.get(); await v.post(entry());
  g.net.dropReply = 1;
  assert.equal((await v.patch(change(0, EXAMPLE), key)).status, 503);
  const again = await v.patch(change(0, EXAMPLE), key);
  assert.deepEqual([again.status, again.body.replayed, again.body.revision, again.body.result.total], [200, true, 1, 8]);
  assert.deepEqual([g.rows('Submissions').length, g.rows('Responses').length], [1, 1]);
});

test('a failed write leaves neither tab changed; an uncertain one is not repeated', async () => {
  const { g, visitor } = await rig(), v = visitor(), key = randomUUID(), k2 = randomUUID(); await v.get();
  g.state.failBatch = 1;
  assert.equal((await v.post(entry(), key)).status, 503);
  assert.equal(g.rows('Submissions').length, 0); assert.deepEqual((await v.get()).body, { status: 'none' });
  g.state.failAfter = 1;
  assert.equal((await v.post(entry(), key)).status, 503);
  assert.equal((await v.get()).body.status, 'Started');
  assert.deepEqual([(await v.post(entry(), key)).status, g.rows('Submissions').length], [200, 1]);
  g.state.failBatch = 1;
  assert.equal((await v.patch(change(0, EXAMPLE), k2)).status, 503);
  assert.deepEqual([people(g)[0].status, people(g)[0].total, g.rows('Responses').length], ['Started', '', 0]);
  assert.equal((await v.patch(change(0, EXAMPLE), k2)).body.replayed, false);
  assert.ok(g.state.errors.every(m => !/Rivera|Example|company\.test/.test(m)));
});

test('double click: identical requests at once give one record', async () => {
  const { g, visitor } = await rig(), v = visitor(), key = randomUUID(), k2 = randomUUID(); await v.get();
  const r = await Promise.all([v.post(entry(), key), v.post(entry(), key)]);
  assert.deepEqual(r.map(x => x.status).sort(), [200, 201]); assert.equal(g.rows('Submissions').length, 1);
  const c = await Promise.all([v.patch(change(0, EXAMPLE), k2), v.patch(change(0, EXAMPLE), k2)]);
  assert.deepEqual(c.map(x => [x.status, x.body.revision]), [[200, 1], [200, 1]]); assert.equal(g.rows('Responses').length, 1);
});

test('edits: replay, stale revision, other people, other tabs', async () => {
  const { g, visitor } = await rig(), v = visitor(); await v.get(); await v.post(entry()); await v.patch(change(0, EXAMPLE));
  const key = randomUUID(), all = Array(12).fill(true);
  assert.equal((await v.patch(change(1, all), key)).body.revision, 2);
  const again = await v.patch(change(1, all), key);
  assert.deepEqual([again.status, again.body.replayed, again.body.revision], [200, true, 2]);
  assert.equal((await v.patch(change(1, EXAMPLE), key)).body.code, 'key_conflict');
  assert.equal((await v.patch(change(1, EXAMPLE))).body.code, 'revision_conflict');
  const race = await Promise.all([v.patch(change(2, EXAMPLE)), v.patch(change(2, all.with(0, false)))]);
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
  const other = visitor(); await other.get(); assert.equal((await other.patch(change(3, all))).status, 401);
  const secondTab = visitor(undefined, v.jar);
  assert.deepEqual((await secondTab.get()).body, { status: 'none' });
  assert.equal((await secondTab.post(entry())).status, 201); assert.equal(g.rows('Submissions').length, 2, 'the same email may start twice');
  const forged = visitor(v.tab, { cookie: v.jar.cookie.slice(0, -1) + (v.jar.cookie.endsWith('0') ? '1' : '0') });
  assert.equal((await forged.patch(change(3, all))).status, 401);
});

test('deletion: 12 months from the start, finished or not, one request, and restored records', async () => {
  const { g, visitor } = await rig(), a = visitor(), b = visitor(), DAY = 86400000;
  await a.get(); await a.post(entry()); await a.patch(change(0, EXAMPLE)); await b.get(); await b.post(entry({ company: 'Unfinished' }));
  const [done, open] = people(g), year = r => (Date.parse(r.expires_at_utc) - Date.parse(r.started_at_utc)) / DAY;
  assert.equal(open.status, 'Started'); assert.ok([done, open].every(r => year(r) === 365 || year(r) === 366), 'both kept 12 months from the start');
  const old = structuredClone([g.tabs.get('Submissions').rows[1], g.tabs.get('Responses').rows[1]]), due = Date.parse(done.expires_at_utc);
  g.state.now = due - 60000; g.ctx.deleteExpired(); assert.equal(g.rows('Submissions').length, 2, 'kept for the full 12 months');
  g.state.now = due + 3600000; g.ctx.deleteExpired();
  assert.equal(g.rows('Submissions').length + g.rows('Responses').length, 0); assert.equal(g.rows('Deleted IDs').length, 2);
  assert.ok(![...g.props.keys()].some(k => k.startsWith('s_')));
  g.state.now = due - 60000;
  g.tabs.get('Submissions').rows.push(old[0]); g.tabs.get('Responses').rows.push(old[1]); g.ctx.deleteExpired();
  assert.equal(g.rows('Submissions').length + g.rows('Responses').length, 0, 'a restored record is removed again');
  g.state.now = null; const c = visitor(), d = visitor(), e = visitor(); await c.get(); await d.get(); await e.get();
  const gone = (await c.post(entry())).body.submission_id; await c.patch(change(0, EXAMPLE)); await d.post(entry()); await d.patch(change(0, Array(12).fill(true)));
  g.props.set('DELETE_ID', gone); g.ctx.deleteOne();
  assert.equal(g.rows('Submissions').length, 1); assert.equal(g.rows('Responses').length, 1); assert.equal(g.rows('Responses')[0][0], g.rows('Submissions')[0][0]);
  assert.equal((await c.patch(change(1, EXAMPLE))).status, 401); assert.deepEqual((await c.get()).body, { status: 'none' });
  const half = (await e.post(entry())).body.submission_id; g.props.set('DELETE_ID', half); g.ctx.deleteOne();
  assert.equal(g.rows('Submissions').length, 1, 'an unfinished record can be deleted too'); assert.equal((await e.patch(change(0, EXAMPLE))).status, 401);
});

test('every answer names the versions the Worker accepts', async () => {
  const { visitor } = await rig(), v = visitor();
  for (const r of [await v.get(), await v.post({}), await v.call('GET', '/nope')]) assert.equal(r.headers.get('X-Renewal-Versions'), `${NOTICE} ${COPY} ${VERSION} (also ${PREVIOUS})`);
});

test('leap day expiry falls on the last day of February', async () => {
  const { g } = await rig();
  assert.equal(g.ctx.addMonths_(new Date('2028-02-29T10:00:00Z'), 12).toISOString(), '2029-02-28T10:00:00.000Z');
});

test('Turnstile is enforced once its secret is set', async () => {
  let answer = {}; const ts = createServer((q, s) => s.end(JSON.stringify(answer))); await new Promise(r => ts.listen(0, r)); ts.unref();
  const { g, visitor } = await rig({ TURNSTILE_SECRET: 't', TURNSTILE_URL: `http://127.0.0.1:${ts.address().port}` }), v = visitor(); await v.get();
  const good = { success: true, action: 'renewal-assessment', hostname: 'crebrl.ai' }, h = { 'X-Turnstile-Token': 'x' };
  assert.equal((await v.post(entry())).body.code, 'challenge_required');
  for (const bad of [{ success: false }, { ...good, action: 'other' }, { ...good, hostname: 'evil.example' }]) { answer = bad; assert.equal((await v.post(entry(), undefined, h)).status, 403); }
  assert.equal(g.rows('Submissions').length, 0);
  answer = good; assert.equal((await v.post(entry(), undefined, h)).status, 201);
  assert.equal((await v.patch(change(0, EXAMPLE))).status, 200, 'one check per assessment');
});

test('limits, missing settings and unsigned storage calls', async () => {
  const { g, visitor, env } = await rig({ WRITE_LIMIT: { limit: async () => ({ success: false }) } }), v = visitor(); await v.get();
  const r = await v.post(entry()); assert.deepEqual([r.status, r.headers.get('Retry-After')], [429, '60']);
  const raw = b => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(b) } }));
  assert.equal(raw({ payload: '{"op":"find"}', sig: 'x' }).status, 403); assert.equal(raw({}).status, 403);
  delete env.BACKEND_SECRET; assert.equal((await v.get()).status, 503);
});

test('search engines are told to list the checklist and not the assessment', () => {
  const guide = text('resources/contract-renewal-checklist-2027.html'), form = text('resources/contract-renewal-checklist-2027/assessment.html');
  const url = 'https://crebrl.ai/resources/contract-renewal-checklist-2027', map = text('sitemap.xml');
  assert.ok(map.includes(`<loc>${url}</loc>`) && !map.includes('/assessment'));
  assert.ok(guide.includes(`<link rel="canonical" href="${url}">`) && guide.includes('content="index, follow,'));
  assert.ok(form.includes('<meta name="robots" content="noindex, follow">') && !/rel="canonical"|ld\+json/.test(form));
  const graph = JSON.parse(guide.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const trail = graph.find(x => x['@type'] === 'BreadcrumbList').itemListElement.map(x => x.name).join(' / ');
  assert.equal(guide.match(/<p class="rn-tag">(<a href="\/">.*?)<\/p>/)[1].replace(/<[^>]+>/g, ''), trail);
});

test('a page opened before a notice change can still start, and its record names the notice that person saw', async () => {
  const { g, visitor } = await rig();
  const v = visitor(); await v.get();
  assert.equal((await v.post(entry({ notice_version: PREVIOUS }))).status, 201);
  const w = visitor(); await w.get();
  assert.equal((await w.post(entry())).status, 201);
  assert.deepEqual(people(g).map(r => r.notice_version).sort(), [PREVIOUS, NOTICE]);
  const x = visitor(); await x.get();
  assert.equal((await x.post(entry({ notice_version: '2026-12-01' }))).body.code, 'consent_version_changed');
});
