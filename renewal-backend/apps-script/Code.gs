/**
 * Contract renewal assessment: storage in a restricted Google Sheets workbook.
 * Only the Cloudflare Worker (renewal-backend/worker) can use it: every request carries a signature.
 * Setup steps: renewal-backend/README.md
 *
 * Script Properties (Project Settings):
 *   BACKEND_SECRET  same long random value as the Worker's secret
 *   SHEET_ID        the workbook: the long string between /d/ and /edit in its address
 * Services: add "Google Sheets API".
 * Never paste secrets into this file: it is published in the public repository.
 */

var SUB = 'Submissions', RES = 'Responses', DEL = 'Deleted IDs';
/* one row per person; the score columns stay empty until status is Completed */
var SUB_COLS = ['submission_id', 'full_name', 'business_email', 'company', 'designation',
  'assessment_consent', 'consented_at_utc', 'consent_copy_version', 'notice_version', 'purpose',
  'assessment_version', 'status', 'revision', 'started_at_utc', 'completed_at_utc', 'updated_at_utc', 'expires_at_utc',
  'renewal_decisions', 'commercial_value', 'terms_and_risk', 'ownership_and_accountability', 'total', 'band',
  'request_key_hash', 'request_fingerprint', 'edit_receipt'];
var AT = {}; /* column name -> position, counted from 0 */
SUB_COLS.forEach(function (name, i) { AT[name] = i; });
var RES_COLS = ['submission_id', 'revision', 'assessment_version', 'updated_at_utc',
  'q01', 'q02', 'q03', 'q04', 'q05', 'q06', 'q07', 'q08', 'q09', 'q10', 'q11', 'q12'];
var DEL_COLS = ['submission_id', 'deleted_at_utc', 'reason'];
var KEEP_MONTHS = 12;       /* completed assessments, counted from the start */
var KEEP_STARTED_DAYS = 30; /* started but never finished */
var SESSION_MS = 2.5 * 60 * 60 * 1000; /* a little longer than the Worker's cookie */

/* ============================== run these by hand ============================== */

/* Once, after setting the two properties: makes the tabs and the daily deletion. Safe to run again. */
function setup() {
  var ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  [[SUB, SUB_COLS], [RES, RES_COLS], [DEL, DEL_COLS]].forEach(function (t) {
    var sheet = ss.getSheetByName(t[0]) || ss.insertSheet(t[0]);
    if (sheet.getLastRow() === 0) { sheet.appendRow(t[1]); sheet.setFrozenRows(1); }
    var head = sheet.getRange(1, 1, 1, t[1].length).getValues()[0];
    if (head.join() !== t[1].join()) throw new Error('The header row of "' + t[0] + '" has been changed. Restore it first.');
    PropertiesService.getScriptProperties().setProperty('GID_' + t[0], String(sheet.getSheetId()));
  });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'deleteExpired') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('deleteExpired').timeBased().everyDays(1).atHour(3).create();
}

/* A withdrawal or erasure request: put the submission_id in the Script Property DELETE_ID, then run this. */
function deleteOne() {
  var id = prop_('DELETE_ID');
  var n = locked_(function () { return remove_(function (row) { return row[0] === id; }, 'request'); });
  if (n !== 1) throw new Error('No submission has that ID. Nothing was deleted.');
  PropertiesService.getScriptProperties().deleteProperty('DELETE_ID');
}

/* Runs every day: removes records past their expiry, and any deleted record that a restore brought back. */
function deleteExpired() {
  locked_(function () {
    var now = new Date().toISOString(), gone = {};
    read_(DEL + '!A2:A').forEach(function (r) { gone[r[0]] = true; });
    remove_(function (row) { return gone[row[0]] || !(row[AT.expires_at_utc] > now); }, 'expired');
    var props = PropertiesService.getScriptProperties(), all = props.getProperties();
    Object.keys(all).forEach(function (k) {
      if (k.indexOf('s_') === 0 && !(Number(all[k].split('|')[1]) > Date.now())) props.deleteProperty(k);
    });
  });
}

/* ============================== web app ============================== */

function doGet() { return json_({ status: 200, service: 'renewal storage' }); }

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents), secret = prop_('BACKEND_SECRET');
    if (typeof body.payload !== 'string' || !sameText_(hmac_(body.payload, secret), String(body.sig))) return json_({ status: 403, code: 'forbidden' });
    var req = JSON.parse(body.payload);
    if (!(Math.abs(Date.now() - req.at) < 300000)) return json_({ status: 403, code: 'forbidden' });
    var op = { find: find_, start: start_, complete: complete_ }[req.op];
    if (!op) return json_({ status: 400, code: 'unknown_operation' });
    return json_(locked_(function () { return op(req); }));
  } catch (err) {
    console.error('renewal storage: ' + (err && err.name)); /* never the request itself */
    return json_({ status: 503, code: 'unconfirmed' });
  }
}

/* Which record a browser session owns. */
function find_(req) {
  var key = session_(req.session), row = key && byKey_(key);
  return row ? answer_(200, row) : { status: 200 };
}

/* Business details and consent, saved before the first question. */
function start_(req) {
  /* a retry of something already saved comes first, before any version check */
  var row = byKey_(req.key);
  if (row) {
    if (row.values[AT.request_fingerprint] !== req.fingerprint) return { status: 409, code: 'key_conflict' };
    bind_(req.session, req.key);
    return answer_(200, row);
  }
  var owned = session_(req.session);
  if (owned && byKey_(owned)) return { status: 409, code: 'already_started' };
  if (req.current !== true) return { status: 409, code: 'consent_version_changed' };

  /* remembered before writing, so a lost reply can still be traced to its record */
  bind_(req.session, req.key);
  var x = req.entry, now = new Date(), t = now.toISOString(), id = Utilities.getUuid();
  var values = [id, x.full_name, x.business_email, x.company, x.designation || '',
    true, t, x.consent_copy_version, x.notice_version, 'renewal_assessment',
    x.assessment_version, 'Started', 0, t, '', t, new Date(now.getTime() + KEEP_STARTED_DAYS * 86400000).toISOString(),
    '', '', '', '', '', '', req.key, req.fingerprint, ''];
  batch_([append_(SUB, values)]);
  return { status: 201, submission_id: id, status_name: 'Started', revision: 0, assessment_version: x.assessment_version };
}

/* All 12 answers: the first time completes the record, later times edit it. */
function complete_(req) {
  var owned = session_(req.session), row = owned && byKey_(owned);
  if (!row) return { status: 401, code: 'session_required' };
  var v = row.values, x = req.entry, receipt = req.key + ':' + req.fingerprint, last = String(v[AT.edit_receipt] || '');
  if (last && last.split(':')[0] === req.key) {
    if (last !== receipt) return { status: 409, code: 'key_conflict' };
    var again = answer_(200, row);
    again.replayed = true;
    return again;
  }
  if (x.assessment_version !== v[AT.assessment_version]) return { status: 409, code: 'assessment_version_changed' };
  if (x.revision !== v[AT.revision]) return { status: 409, code: 'revision_conflict' };
  var id = v[AT.submission_id], t = new Date().toISOString(), rev = x.revision + 1, first = v[AT.status] !== 'Completed';
  bind_(req.session, owned);
  var writes = [
    put_(SUB, row.n, AT.status, ['Completed', rev]),
    put_(SUB, row.n, AT.updated_at_utc, [t]),
    put_(SUB, row.n, AT.renewal_decisions, x.areas.concat([x.total, x.band])),
    put_(SUB, row.n, AT.edit_receipt, [receipt])
  ];
  if (first) {
    writes.push(put_(SUB, row.n, AT.completed_at_utc, [t]));
    writes.push(put_(SUB, row.n, AT.expires_at_utc, [addMonths_(new Date(v[AT.started_at_utc]), KEEP_MONTHS).toISOString()]));
    writes.push(append_(RES, [id, rev, x.assessment_version, t].concat(x.answers)));
  } else {
    var r = responses_(id);
    writes.push(put_(RES, r.n, 1, [rev]), put_(RES, r.n, 3, [t].concat(x.answers)));
  }
  batch_(writes);
  return { status: 200, submission_id: id, status_name: 'Completed', revision: rev, assessment_version: x.assessment_version, answers: x.answers };
}

/* ============================== workbook ============================== */

function read_(range) {
  return Sheets.Spreadsheets.Values.get(prop_('SHEET_ID'), range, { valueRenderOption: 'UNFORMATTED_VALUE' }).values || [];
}
/* sheet row number of the first match in one column, or 0 */
function rowOf_(tab, col, value) {
  var rows = read_(tab + '!' + col + '2:' + col);
  for (var i = 0; i < rows.length; i++) if (rows[i][0] === value) return i + 2;
  return 0;
}
/* the live record saved under this request key; expired ones count as gone */
function byKey_(key) {
  var n = rowOf_(SUB, 'X', key);
  if (!n) return null;
  var values = read_(SUB + '!A' + n + ':Z' + n)[0];
  return values[AT.expires_at_utc] > new Date().toISOString() ? { n: n, values: values } : null;
}
function responses_(id) {
  var n = rowOf_(RES, 'A', id);
  if (!n) throw new Error('missing responses');
  return { n: n, values: read_(RES + '!A' + n + ':P' + n)[0] };
}
function answer_(status, row) {
  var v = row.values, out = { status: status, submission_id: v[AT.submission_id], status_name: v[AT.status], revision: v[AT.revision], assessment_version: v[AT.assessment_version] };
  if (out.status_name === 'Completed') out.answers = responses_(out.submission_id).values.slice(4, 16);
  return out;
}
/* everything is written as a typed value: text can never become a formula */
function cells_(list) {
  return { values: list.map(function (v) {
    if (v === '') return {};
    return { userEnteredValue: typeof v === 'boolean' ? { boolValue: v } : typeof v === 'number' ? { numberValue: v } : { stringValue: String(v) } };
  }) };
}
function gid_(tab) { return Number(prop_('GID_' + tab)); }
function append_(tab, list) { return { appendCells: { sheetId: gid_(tab), rows: [cells_(list)], fields: 'userEnteredValue' } }; }
function put_(tab, n, col, list) {
  return { updateCells: { start: { sheetId: gid_(tab), rowIndex: n - 1, columnIndex: col }, rows: [cells_(list)], fields: 'userEnteredValue' } };
}
/* one call: Google applies all of it or none of it */
function batch_(requests) { Sheets.Spreadsheets.batchUpdate({ requests: requests }, prop_('SHEET_ID')); }

/* delete matching records from both tabs in one step and keep only their random IDs */
function remove_(match, reason) {
  var rows = read_(SUB + '!A2:Z'), ids = [], cuts = [], linked = {}, t = new Date().toISOString();
  read_(RES + '!A2:A').forEach(function (r, i) { linked[r[0]] = i + 1; });
  rows.forEach(function (row, i) {
    if (!row[0] || !match(row)) return;
    ids.push(row[0]);
    cuts.push([SUB, i + 1]);
    if (linked[row[0]]) cuts.push([RES, linked[row[0]]]);
  });
  if (!ids.length) return 0;
  /* bottom row first, so earlier deletions do not shift later ones */
  cuts.sort(function (a, b) { return b[1] - a[1]; });
  batch_(cuts.map(function (c) {
    return { deleteDimension: { range: { sheetId: gid_(c[0]), dimension: 'ROWS', startIndex: c[1], endIndex: c[1] + 1 } } };
  }).concat(ids.map(function (id) { return append_(DEL, [id, t, reason]); })));
  return ids.length;
}

/* ============================== helpers ============================== */

function prop_(name) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  if (!v) throw new Error('Script Property ' + name + ' is not set');
  return v;
}
/* one lock for every create, edit, lookup and deletion */
function locked_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function bind_(session, key) {
  PropertiesService.getScriptProperties().setProperty('s_' + session, key + '|' + (Date.now() + SESSION_MS));
}
function session_(session) {
  var v = (PropertiesService.getScriptProperties().getProperty('s_' + session) || '').split('|');
  return Number(v[1]) > Date.now() ? v[0] : '';
}
function hmac_(text, secret) {
  return Utilities.computeHmacSha256Signature(text, secret, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/* same day n months later, or the last day of that month */
function addMonths_(date, n) {
  var d = new Date(date.getTime()), day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
