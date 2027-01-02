// assets/js/business-email.js
(function(root) {
  const PERSONAL = new RegExp("(^|\\.)(" + [
    "(gmail|googlemail|ymail|rocketmail|msn|icloud|aol|me|mac|rediffmail|mail)\\.com",
    "(yahoo|hotmail|outlook|gmx)\\.(com|net|[a-z]{2}|com?\\.[a-z]{2})",
    "live\\.(com|at|be|ca|cl|cn|co\\.uk|co\\.za|com\\.(ar|au|mx|my|pt|sg)|de|dk|fr|hk|ie|in|it|jp|nl|no|ru|se)",
    "proton(mail)?\\.com",
    "proton\\.me",
    "pm\\.me",
    "example\\.(com|org|net)"
  ].join("|") + ")$");
  function check(value) {
    const s = String(value).trim().toLowerCase(), [name, host] = s.split("@");
    if (s.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) return "invalid";
    if (name.length > 64 || /^\.|\.$|\.\./.test(name)) return "invalid";
    if (host.split(".").some((p) => p.length > 63 || /^-|-$/.test(p)) || !/\.[a-z]{2,}$/.test(host)) return "invalid";
    return PERSONAL.test(host) ? "personal" : "";
  }
  root.CrebrlBusinessEmail = { check };
})(globalThis);

// renewal-backend/worker/src/index.js
var businessEmail = globalThis.CrebrlBusinessEmail;
var BASE = "/api/v1/renewal-assessments";
var COOKIE = "__Secure-renewal";
var SESSION_SECONDS = 7200;
var MAX_BYTES = 4096;
var LIMITS = { full_name: 120, business_email: 254, company: 120, designation: 120 };
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
var CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
var Refusal = class extends Error {
  constructor(status, code, extra = {}, headers = {}) {
    super(code);
    Object.assign(this, { status, code, extra, headers });
  }
};
var reply = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers }
});
function scoreAnswers(a) {
  const areas = [0, 3, 6, 9].map((i) => a.slice(i, i + 3).filter(Boolean).length);
  const total = areas.reduce((x, y) => x + y, 0);
  return { areas, total, band: total <= 5 ? "Reactive" : total <= 9 ? "Managed" : "Strategic" };
}
var enc = new TextEncoder();
async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function readSession(request, env) {
  const raw = (request.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  const [id, until, sig] = raw ? raw.slice(COOKIE.length + 1).split(".") : [];
  if (!sig || !UUID.test(id) || !(Number(until) > Date.now())) return null;
  return equal(sig, await hmac(env.SESSION_SECRET, `session:${id}.${until}`)) ? id : null;
}
async function sessionCookie(id, env) {
  const until = Date.now() + SESSION_SECONDS * 1e3;
  const sig = await hmac(env.SESSION_SECRET, `session:${id}.${until}`);
  return { "Set-Cookie": `${COOKIE}=${id}.${until}.${sig}; Max-Age=${SESSION_SECONDS}; Path=${BASE}; Secure; HttpOnly; SameSite=Strict` };
}
async function readJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) throw new Refusal(415, "json_required");
  if (Number(request.headers.get("Content-Length")) > MAX_BYTES) throw new Refusal(413, "too_large");
  const text = await request.text();
  if (enc.encode(text).length > MAX_BYTES) throw new Refusal(413, "too_large");
  let v;
  try {
    v = JSON.parse(text);
  } catch {
    throw new Refusal(400, "invalid_json");
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Refusal(400, "invalid_json");
  return v;
}
function requireFields(body, names, bad, extra) {
  const unknown = Object.keys(body).some((k) => !names.includes(k)), missing = names.filter((k) => !(k in body));
  if (unknown || missing.length || bad.length) throw new Refusal(422, unknown ? "unexpected_field" : "invalid_fields", { fields: [.../* @__PURE__ */ new Set([...missing, ...bad])], ...extra });
}
var answersOk = (a) => Array.isArray(a) && a.length === 12 && a.every((v) => typeof v === "boolean");
var versionOk = (v) => typeof v === "string" && /^[\w.-]{1,40}$/.test(v);
function idempotencyKey(request) {
  const k = request.headers.get("Idempotency-Key") || "";
  if (!UUID.test(k)) throw new Refusal(400, "idempotency_key_required");
  return k;
}
async function limited(limiter, request) {
  if (!limiter) return;
  const { success } = await limiter.limit({ key: request.headers.get("CF-Connecting-IP") || "local" });
  if (!success) throw new Refusal(429, "too_many_requests", {}, { "Retry-After": "60" });
}
async function checkHuman(request, env) {
  if (!env.TURNSTILE_SECRET) return;
  const token = request.headers.get("X-Turnstile-Token") || "";
  if (!token || token.length > 2048) throw new Refusal(403, "challenge_required");
  const res = await fetch(env.TURNSTILE_URL || "https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token }),
    signal: AbortSignal.timeout(5e3)
  });
  const r = await res.json();
  if (r.success !== true || r.action !== "renewal-assessment" || r.hostname !== new URL(request.url).hostname) throw new Refusal(403, "challenge_failed");
}
async function backend(env, op, data) {
  const payload = JSON.stringify({ op, at: Date.now(), ...data }).replace(/[\u0080-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  let out;
  try {
    const res = await fetch(env.BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload, sig: await hmac(env.BACKEND_SECRET, payload) }),
      signal: AbortSignal.timeout(15e3)
    });
    out = await res.json();
  } catch {
    throw new Refusal(503, "unconfirmed");
  }
  if (!out || !Number.isInteger(out.status)) throw new Refusal(503, "unconfirmed");
  if (out.status >= 500) throw new Refusal(503, "unconfirmed", {}, { "Retry-After": "2" });
  if (out.status >= 400) throw new Refusal(out.status, String(out.code));
  return out;
}
var state = (o) => o.status_name === "Completed" ? { status: "Completed", revision: o.revision, assessment_version: o.assessment_version, answers: o.answers, result: scoreAnswers(o.answers) } : { status: "Started", revision: 0, assessment_version: o.assessment_version };
async function getCurrent(request, env, tab) {
  await limited(env.READ_LIMIT, request);
  const id = await readSession(request, env);
  if (!id) return reply(200, { status: "none" }, await sessionCookie(crypto.randomUUID(), env));
  const out = await backend(env, "find", { session: await hmac(env.SESSION_SECRET, `tab:${id}.${tab}`) });
  return reply(200, out.submission_id ? state(out) : { status: "none" }, await sessionCookie(id, env));
}
async function start(request, env, tab) {
  await limited(env.WRITE_LIMIT, request);
  const key = idempotencyKey(request), body = await readJson(request);
  const bad = [], clean = {}, extra = {};
  for (const [f, max] of Object.entries(LIMITS)) {
    const v = typeof body[f] === "string" ? body[f].trim().normalize("NFC") : "";
    const blankOk = f === "designation" && (body[f] === null || typeof body[f] === "string");
    if (!v && !blankOk || v.length > max || CONTROL.test(v)) bad.push(f);
    clean[f] = v || null;
  }
  const email = clean.business_email && businessEmail.check(clean.business_email);
  if (email) {
    bad.push("business_email");
    extra.business_email = email;
  }
  if (body.assessment_consent !== true) bad.push("assessment_consent");
  const versions = ["consent_copy_version", "notice_version", "assessment_version"];
  versions.forEach((f) => {
    if (!versionOk(body[f])) bad.push(f);
  });
  requireFields(body, [...Object.keys(LIMITS), "assessment_consent", ...versions], bad, extra);
  const id = await readSession(request, env);
  if (!id) throw new Refusal(401, "session_required");
  await checkHuman(request, env);
  const entry = { ...clean, assessment_consent: true, consent_copy_version: body.consent_copy_version, notice_version: body.notice_version, assessment_version: body.assessment_version };
  const out = await backend(env, "start", {
    session: await hmac(env.SESSION_SECRET, `tab:${id}.${tab}`),
    key: await hmac(env.SESSION_SECRET, `key:${key}`),
    fingerprint: await hmac(env.SESSION_SECRET, `start:${JSON.stringify(entry)}`),
    /* an identical retry is honoured even if the wording has changed since.
       The notice before this one is still accepted, for pages opened before the change; the record keeps the version that person saw */
    current: entry.consent_copy_version === env.CONSENT_COPY_VERSION && [env.NOTICE_VERSION, env.PREVIOUS_NOTICE_VERSION].includes(entry.notice_version) && entry.assessment_version === env.ASSESSMENT_VERSION,
    entry
  });
  const replayed = out.status === 200;
  return reply(replayed ? 200 : 201, { saved: true, replayed, submission_id: out.submission_id, ...state(out) }, await sessionCookie(id, env));
}
async function complete(request, env, tab) {
  await limited(env.WRITE_LIMIT, request);
  const key = idempotencyKey(request), body = await readJson(request), bad = [];
  if (!Number.isInteger(body.revision) || body.revision < 0) bad.push("revision");
  if (!versionOk(body.assessment_version)) bad.push("assessment_version");
  if (!answersOk(body.answers)) bad.push("answers");
  requireFields(body, ["revision", "assessment_version", "answers"], bad);
  const id = await readSession(request, env);
  if (!id) throw new Refusal(401, "session_required");
  const { revision, assessment_version, answers } = body;
  const out = await backend(env, "complete", {
    session: await hmac(env.SESSION_SECRET, `tab:${id}.${tab}`),
    key: await hmac(env.SESSION_SECRET, `key:${key}`),
    fingerprint: await hmac(env.SESSION_SECRET, `complete:${JSON.stringify({ revision, assessment_version, answers })}`),
    entry: { revision, assessment_version, answers, ...scoreAnswers(answers) }
  });
  return reply(200, { saved: true, replayed: out.replayed === true, first_completion: out.revision === 1, ...state(out) }, await sessionCookie(id, env));
}
var ROUTES = { [BASE]: { POST: start }, [BASE + "/current"]: { GET: getCurrent, PATCH: complete } };
async function answer(request, env) {
  try {
    const url = new URL(request.url), route = ROUTES[url.pathname];
    if (!route) throw new Refusal(404, "not_found");
    const handler = Object.hasOwn(route, request.method) && route[request.method];
    if (!handler) throw new Refusal(405, "method_not_allowed", {}, { Allow: Object.keys(route).join(", ") });
    if (!env.SESSION_SECRET || !env.BACKEND_SECRET || !env.BACKEND_URL) throw new Refusal(503, "not_configured");
    const origin = request.headers.get("Origin"), site = request.headers.get("Sec-Fetch-Site");
    if (origin ? origin !== url.origin : request.method !== "GET" || site && site !== "same-origin") throw new Refusal(403, "origin_not_allowed");
    const tab = request.headers.get("X-Renewal-Tab") || "";
    if (!UUID.test(tab)) throw new Refusal(400, "tab_required");
    return await handler(request, env, tab);
  } catch (e) {
    if (e instanceof Refusal) return reply(e.status, { saved: false, code: e.code, ...e.extra }, e.headers);
    console.error("renewal-api", e?.name || "Error");
    return reply(500, { saved: false, code: "server_error" });
  }
}
var index_default = {
  async fetch(request, env) {
    const res = await answer(request, env);
    res.headers.set("X-Renewal-Versions", [env.NOTICE_VERSION, env.CONSENT_COPY_VERSION, env.ASSESSMENT_VERSION].join(" ") + (env.PREVIOUS_NOTICE_VERSION ? ` (also ${env.PREVIOUS_NOTICE_VERSION})` : ""));
    return res;
  }
};

// renewal-backend/worker/src/live.js
var VERSIONS = { NOTICE_VERSION: "2027-01-02", CONSENT_COPY_VERSION: "assessment-v10", ASSESSMENT_VERSION: "2027-v10", PREVIOUS_NOTICE_VERSION: "2026-12-30" };
var live_default = { fetch: (request, env) => index_default.fetch(request, { ...env, ...VERSIONS }) };
export {
  live_default as default
};
