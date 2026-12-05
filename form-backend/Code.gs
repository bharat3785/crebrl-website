/**
 * CrebrlAI form backend: a Google Apps Script web app.
 *
 * Receives the JSON that assets/js/site.js posts from the crebrl.ai forms,
 * verifies the Cloudflare Turnstile token on the contact form, keeps one row
 * per submission in the bound Google Sheet, and emails the founders.
 *
 * Settings can be given in either of two places; a Script Property wins when both are set:
 *   1. Project Settings > Script Properties (preferred: keeps secrets out of the code), or
 *   2. the CONFIG block just below, by replacing the PASTE_... placeholders.
 * If you fill in CONFIG, never paste this file back into the public GitHub repository.
 *
 * Deploy > New deployment > Web app, "Execute as: Me", "Who has access: Anyone".
 * After code changes: Deploy > Manage deployments > edit > New version, so the URL stays the same.
 */

/* ============================== CONFIGURATION ============================== */
var CONFIG = {
  /* Secret key of the Turnstile widget used on crebrl.ai/contact (Cloudflare > Turnstile > widget > Settings). */
  TURNSTILE_SECRET: 'PASTE_TURNSTILE_SECRET_KEY_HERE',

  /* Who receives each submission. Several addresses: separate with commas. */
  NOTIFY_EMAILS: 'PASTE_NOTIFICATION_EMAIL_HERE',

  /* ID of the Google Sheet that stores submissions: the long string between /d/ and /edit in its URL. */
  SHEET_ID: 'PASTE_GOOGLE_SHEET_ID_HERE'
};
/* =========================================================================== */

/* A Script Property if set, else the CONFIG value unless it is still a placeholder. */
function setting_(name) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  if (v) return v;
  v = CONFIG[name];
  return v && !/^PASTE_/.test(v) ? v : '';
}

var FORMS = {
  'enquiry':      { label: 'Contact form',    sheet: 'Enquiries',    turnstile: true },
  'rights':       { label: 'Rights request',  sheet: 'Rights',       turnstile: false },
  'early-access': { label: 'Tell me first',   sheet: 'Early access', turnstile: false }
};
var COLUMNS = ['Received', 'Form', 'Name', 'Email', 'Company', 'Topic', 'Message', 'Page', 'Notice version', 'Consent', 'Fill time (s)', 'Turnstile'];
var MIN_FILL_MS = 3000;
var MAX_LEN = { name: 120, email: 160, company: 160, topic: 40, message: 2000 };

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!data || typeof data !== 'object') return json_({ ok: false, error: 'bad request' });
    var form = FORMS[String(data.kind || '')];
    if (!form) return json_({ ok: false, error: 'unknown form' });

    /* Bots: answer "ok" and store nothing, so they learn nothing. */
    if (data.website || Number(data.elapsedMs) < MIN_FILL_MS) return json_({ ok: true });

    if (data.consent !== true) return json_({ ok: false, error: 'consent required' });
    var clean = sanitise_(data);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return json_({ ok: false, error: 'invalid email' });

    var turnstile = 'n/a';
    if (form.turnstile) {
      var check = verifyTurnstile_(data['cf-turnstile-response']);
      if (!check.ok) return json_({ ok: false, error: 'verification failed' });
      turnstile = 'passed' + (check.hostname ? ' (' + check.hostname + ')' : '');
    }

    record_(form, clean, data, turnstile);
    notify_(form, clean, data);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server error' });
  }
}

/* Visiting the URL in a browser should be harmless. */
function doGet() {
  return json_({ ok: true, service: 'crebrl.ai forms' });
}

function verifyTurnstile_(token) {
  var secret = setting_('TURNSTILE_SECRET');
  if (!secret) throw new Error('TURNSTILE_SECRET is not set: fill it in CONFIG or Script Properties');
  if (!token) return { ok: false };
  var res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post',
    payload: { secret: secret, response: String(token) },
    muteHttpExceptions: true
  });
  var body = {};
  try { body = JSON.parse(res.getContentText()); } catch (ignore) {}
  return { ok: body.success === true, hostname: body.hostname || '' };
}

function sanitise_(data) {
  var out = {};
  Object.keys(MAX_LEN).forEach(function (k) {
    out[k] = String(data[k] == null ? '' : data[k]).replace(/[\r\n\t]+/g, k === 'message' ? '\n' : ' ').trim().slice(0, MAX_LEN[k]);
  });
  return out;
}

function record_(form, clean, data, turnstile) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheetId = setting_('SHEET_ID');
    var ss = sheetId ? SpreadsheetApp.openById(sheetId) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw new Error('SHEET_ID is not set: this script is not attached to a Sheet');
    var sheet = ss.getSheetByName(form.sheet) || ss.insertSheet(form.sheet);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLUMNS);
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([
      new Date(), form.label, clean.name, clean.email, clean.company, clean.topic, clean.message,
      String(data.page || ''), String(data.noticeVersion || ''), data.consent === true ? 'yes' : 'no',
      Math.round(Number(data.elapsedMs || 0) / 1000), turnstile
    ]);
  } finally {
    lock.releaseLock();
  }
}

function notify_(form, clean, data) {
  var to = setting_('NOTIFY_EMAILS');
  if (!to) throw new Error('NOTIFY_EMAILS is not set: fill it in CONFIG or Script Properties');
  var lines = [
    'Form: ' + form.label,
    'Name: ' + clean.name,
    'Email: ' + clean.email,
    clean.company ? 'Company: ' + clean.company : null,
    clean.topic ? 'Topic: ' + clean.topic : null,
    '',
    clean.message || '(no message)',
    '',
    'Page: https://crebrl.ai' + String(data.page || ''),
    'Consent: ' + (data.consent === true ? 'given' : 'not given') + ' (notice version ' + String(data.noticeVersion || '?') + ')',
    'Received: ' + new Date().toUTCString()
  ].filter(function (l) { return l !== null; });
  MailApp.sendEmail({
    to: to,
    replyTo: clean.email,
    name: 'crebrl.ai forms',
    subject: 'crebrl.ai ' + form.label.toLowerCase() + ' from ' + (clean.name || 'a visitor'),
    body: lines.join('\n')
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
