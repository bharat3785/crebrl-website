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

const URL_ = 'https://crebrl.ai/api/v1/renewal-assessments';
async function rig(extra = {}) {
  const g = fakeGoogle('backend');
  await new Promise(r => g.server.listen(0, r));
  g.server.unref();
  const env = { SESSION_SECRET: 'session', BACKEND_SECRET: 'backend', BACKEND_URL: `http://127.0.0.1:${g.server.address().port}/exec`, NOTICE_VERSION: 'n1', CONSENT_COPY_VERSION: 'c1', ASSESSMENT_VERSION: '2027-v1', ...extra };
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
const entry = (o = {}) => ({ full_name: 'Sam Rivera', company: 'Example Co', designation: 'Procurement Lead', assessment_consent: true, consent_copy_version: 'c1', notice_version: 'n1', assessment_version: '2027-v1', answers: EXAMPLE, ...o });
const change = (revision, answers) => ({ revision, assessment_version: '2027-v1', answers });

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

test('save, edit, read back', async () => {
  const { g, visitor } = await rig(), v = visitor();
  assert.deepEqual((await v.get()).body, { status: 'none' });
  assert.match(v.jar.raw, /^__Secure-renewal=.*Path=\/api\/v1\/renewal-assessments; Secure; HttpOnly; SameSite=Strict$/);
  const r = await v.post(entry({ full_name: ' =HYPERLINK("x") Zoë 李 ' }));
  assert.equal(r.status, 201); assert.equal(r.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(r.body, { saved: true, replayed: false, submission_id: r.body.submission_id, revision: 1, result: { areas: [2, 3, 1, 2], total: 8, band: 'Managed' } });
  const [s] = g.rows('Submissions'), [q] = g.rows('Responses');
  assert.equal(s.length, 24); assert.equal(q.length, 16); assert.equal(s[0], q[0]);
  assert.equal(s[4], '=HYPERLINK("x") Zoë 李'); assert.equal(s[8], true); assert.equal(s[12], 'renewal_assessment');
  assert.equal(s[1], s[9]); assert.deepEqual([...q.slice(4)], EXAMPLE); assert.deepEqual([...s.slice(16, 18)], ['', '']);
  const nine = EXAMPLE.with(2, true), e = await v.patch(change(1, nine));
  assert.equal(e.status, 200); assert.deepEqual([e.body.result.total, e.body.revision, e.body.submission_id], [9, 2, r.body.submission_id]);
  const [s2] = g.rows('Submissions');
  assert.equal(g.rows('Submissions').length, 1); assert.deepEqual([s2[9], s2[13], s2[3], s2[22]], [s[9], s[13], 2, 9]); assert.deepEqual([...g.rows('Responses')[0].slice(4)], nine);
  const back = (await v.get()).body;
  assert.deepEqual([back.status, back.answers, back.revision, 'full_name' in back], ['saved', nine, 2, false]);
});

test('all clear and all checked', async () => {
  const { visitor } = await rig();
  for (const [b, total] of [[false, 0], [true, 12]]) { const v = visitor(); await v.get(); assert.equal((await v.post(entry({ answers: Array(12).fill(b) }))).body.result.total, total); }
});

test('invalid requests write nothing', async () => {
  const { g, visitor } = await rig(), v = visitor(); await v.get();
  const no = { assessment_consent: undefined };
  for (const o of [no, { assessment_consent: false }, { assessment_consent: 'true' }, { assessment_consent: 1 }, { full_name: '  ' }, { full_name: 'a'.repeat(121) }, { company: 'a'.repeat(161) }, { designation: 'a\u0007b' }, { company: 5 }, { answers: EXAMPLE.slice(1) }, { answers: [...EXAMPLE, true] }, { answers: EXAMPLE.with(0, 'true') }, { answers: EXAMPLE.with(0, null) }, { answers: EXAMPLE.with(0, 1) }, { total_score: 12 }, { score_band: 'Strategic' }, { notice_version: '' }]) {
    const r = await v.post(entry(o));
    assert.equal(r.status, 422, JSON.stringify(o)); assert.equal(r.body.saved, false); assert.ok(!JSON.stringify(r.body).includes('Rivera'));
  }
  const stale = await v.post(entry({ notice_version: 'old' }));
  assert.deepEqual([stale.status, stale.body.code], [409, 'consent_version_changed']);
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
  assert.equal(g.rows('Submissions').length + g.rows('Responses').length, 0);
});

test('retries: one record, original time, and conflicts refused', async () => {
  const { g, visitor, env } = await rig(), v = visitor(), key = randomUUID(); await v.get();
  g.net.dropReply = 1; /* saved, but the answer is lost */
  assert.equal((await v.post(entry(), key)).status, 503);
  const when = g.rows('Submissions')[0][9];
  env.NOTICE_VERSION = 'n2'; /* wording changes in between */
  const again = await v.post(entry(), key);
  assert.deepEqual([again.status, again.body.saved, again.body.replayed], [200, true, true]);
  assert.equal(g.rows('Submissions')[0][9], when);
  assert.equal((await v.post(entry({ company: 'Other' }), key)).body.code, 'key_conflict');
  assert.equal((await v.post(entry({ notice_version: 'n2' }))).body.code, 'already_saved');
  assert.equal(g.rows('Submissions').length, 1);
});

test('a failed write leaves neither tab changed; an uncertain one is not repeated', async () => {
  const { g, visitor } = await rig(), v = visitor(), key = randomUUID(); await v.get();
  g.state.failBatch = 1;
  assert.equal((await v.post(entry(), key)).status, 503);
  assert.equal(g.rows('Submissions').length + g.rows('Responses').length, 0);
  assert.deepEqual((await v.get()).body, { status: 'none' });
  g.state.failAfter = 1;
  assert.equal((await v.post(entry(), key)).status, 503);
  assert.equal((await v.get()).body.status, 'saved');
  assert.deepEqual([(await v.post(entry(), key)).status, g.rows('Submissions').length], [200, 1]);
  assert.ok(g.state.errors.every(m => !/Rivera|Example/.test(m)));
});

test('double click: two identical requests at once give one record', async () => {
  const { g, visitor } = await rig(), v = visitor(), key = randomUUID(); await v.get();
  const r = await Promise.all([v.post(entry(), key), v.post(entry(), key)]);
  assert.deepEqual(r.map(x => x.status).sort(), [200, 201]); assert.equal(g.rows('Submissions').length, 1);
});

test('edits: replay, stale revision, other people, other tabs', async () => {
  const { g, visitor } = await rig(), v = visitor(); await v.get(); await v.post(entry());
  const key = randomUUID(), all = Array(12).fill(true);
  assert.equal((await v.patch(change(1, all), key)).body.revision, 2);
  const again = await v.patch(change(1, all), key);
  assert.deepEqual([again.status, again.body.replayed, again.body.revision], [200, true, 2]);
  assert.equal((await v.patch(change(1, EXAMPLE), key)).body.code, 'key_conflict');
  assert.equal((await v.patch(change(1, EXAMPLE))).body.code, 'revision_conflict');
  const race = await Promise.all([v.patch(change(2, EXAMPLE)), v.patch(change(2, all.with(0, false)))]);
  assert.deepEqual(race.map(r => r.status).sort(), [200, 409]);
  assert.equal((await v.patch({ ...change(3, all), total_score: 12 })).status, 422);
  const other = visitor(); await other.get(); assert.equal((await other.patch(change(3, all))).status, 401);
  const secondTab = visitor(undefined, v.jar);
  assert.deepEqual((await secondTab.get()).body, { status: 'none' });
  assert.equal((await secondTab.post(entry())).status, 201); assert.equal(g.rows('Submissions').length, 2);
  const forged = visitor(v.tab, { cookie: v.jar.cookie.slice(0, -1) + (v.jar.cookie.endsWith('0') ? '1' : '0') });
  assert.equal((await forged.patch(change(3, all))).status, 401);
});

test('deletion: expiry, one request, and restored records', async () => {
  const { g, visitor } = await rig(), a = visitor(), b = visitor();
  await a.get(); await a.post(entry());
  const saved = g.rows('Submissions')[0], due = Date.parse(saved[13]);
  assert.equal(saved[13], g.ctx.addMonths_(new Date(saved[9]), 12).toISOString());
  g.state.now = due - 60000; g.ctx.deleteExpired(); assert.equal(g.rows('Submissions').length, 1, 'kept until the last minute');
  g.state.now = null; await b.get(); const id = (await b.post(entry())).body.submission_id;
  const old = structuredClone([g.tabs.get('Submissions').rows[1], g.tabs.get('Responses').rows[1]]);
  g.state.now = due + 3600000; g.ctx.deleteExpired();
  assert.equal(g.rows('Submissions').length, 0); assert.equal(g.rows('Responses').length, 0); assert.equal(g.rows('Deleted IDs').length, 2);
  assert.ok(![...g.props.keys()].some(k => k.startsWith('s_')));
  g.state.now = due - 60000;
  g.tabs.get('Submissions').rows.push(old[0]); g.tabs.get('Responses').rows.push(old[1]); g.ctx.deleteExpired();
  assert.equal(g.rows('Submissions').length, 0, 'a restored record is removed again');
  g.state.now = null; const c = visitor(), d = visitor(); await c.get(); await d.get();
  const gone = (await c.post(entry())).body.submission_id; await d.post(entry({ answers: Array(12).fill(true) }));
  g.props.set('DELETE_ID', gone); g.ctx.deleteOne();
  assert.equal(g.rows('Submissions').length, 1); assert.equal(g.rows('Responses')[0][0], g.rows('Submissions')[0][0]);
  assert.equal((await c.patch(change(1, EXAMPLE))).status, 401); assert.deepEqual((await c.get()).body, { status: 'none' });
  assert.notEqual(id, gone);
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
