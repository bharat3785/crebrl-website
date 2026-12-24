/* Runs the real Code.gs against an in-memory stand-in for Google Sheets, over HTTP, with Apps Script's redirect. */
import { createServer } from 'node:http';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function fakeGoogle(secret) {
  const props = new Map([['BACKEND_SECRET', secret], ['SHEET_ID', 'test']]);
  const tabs = new Map(); /* name -> { id, rows } ; row 0 is the header */
  const state = { failBatch: 0, failAfter: 0, batches: 0, triggers: [], errors: [], now: null };
  const byId = id => [...tabs.values()].find(t => t.id === id);
  const value = c => { const u = c.userEnteredValue || {}; if ('formulaValue' in u) throw new Error('formula'); return u.stringValue ?? u.numberValue ?? u.boolValue ?? ''; };
  const sheet = name => ({
    getLastRow: () => tabs.get(name).rows.length, appendRow: r => tabs.get(name).rows.push(r.slice()), setFrozenRows() {}, getSheetId: () => tabs.get(name).id,
    getRange: (r, c, h, w) => ({ getValues: () => tabs.get(name).rows.slice(r - 1, r - 1 + h).map(x => x.slice(c - 1, c - 1 + w)) })
  });
  const col = s => s.charCodeAt(0) - 65;
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(FakeDate.now()); } static now() { return state.now ?? Date.now(); } }
  const ctx = vm.createContext({
    Date: FakeDate, console: { error: m => state.errors.push(m) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)), deleteProperty: k => props.delete(k), getProperties: () => Object.fromEntries(props) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { getUuid: randomUUID, Charset: { UTF_8: 'utf8' }, computeHmacSha256Signature: (t, k) => [...createHmac('sha256', k).update(t, 'utf8').digest()].map(b => b > 127 ? b - 256 : b) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ setMimeType: () => t }) },
    ScriptApp: { getProjectTriggers: () => state.triggers, deleteTrigger: t => state.triggers.splice(state.triggers.indexOf(t), 1), newTrigger: f => { const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, create: () => state.triggers.push({ getHandlerFunction: () => f }) }; return b; } },
    SpreadsheetApp: { openById: () => ({ getSheetByName: n => tabs.has(n) ? sheet(n) : null, insertSheet: n => { tabs.set(n, { id: 100 + tabs.size, rows: [] }); return sheet(n); } }) },
    Sheets: { Spreadsheets: {
      Values: { get: (id, range) => {
        const [, name, c1, r1, c2, r2] = range.match(/^(.+)!([A-Z])(\d+):([A-Z])(\d*)$/);
        const rows = tabs.get(name).rows.slice(r1 - 1, r2 ? +r2 : undefined).map(r => { const x = r.slice(col(c1), col(c2) + 1); while (x.length && x.at(-1) === '') x.pop(); return x; });
        while (rows.length && !rows.at(-1).length) rows.pop();
        return rows.length ? { values: rows } : {};
      } },
      batchUpdate: ({ requests }) => {
        state.batches++;
        if (state.failBatch > 0) { state.failBatch--; throw new Error('rejected'); }
        const copy = structuredClone([...tabs]);
        try {
          for (const q of requests) {
            if (q.appendCells) byId(q.appendCells.sheetId).rows.push(q.appendCells.rows[0].values.map(value));
            else if (q.updateCells) { const { start, rows } = q.updateCells; const row = byId(start.sheetId).rows[start.rowIndex]; rows[0].values.forEach((c, i) => { row[start.columnIndex + i] = value(c); }); }
            else { const g = q.deleteDimension.range; byId(g.sheetId).rows.splice(g.startIndex, g.endIndex - g.startIndex); }
          }
        } catch (e) { tabs.clear(); copy.forEach(([k, v]) => tabs.set(k, v)); throw e; }
        if (state.failAfter > 0) { state.failAfter--; throw new Error('lost'); }
      }
    } }
  });
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx);
  ctx.setup();
  const replies = new Map();
  const net = { delay: 0, dropReply: 0, calls: 0 };
  const server = createServer(async (req, res) => {
    if (req.method === 'GET') { const t = replies.get(req.url); replies.delete(req.url); res.setHeader('Content-Type', 'application/json'); return res.end(t ?? '{}'); }
    let body = ''; for await (const c of req) body += c;
    net.calls++;
    const out = ctx.doPost({ postData: { contents: body } });
    if (net.delay) await new Promise(r => setTimeout(r, net.delay));
    if (net.dropReply > 0) { net.dropReply--; res.statusCode = 500; return res.end('<html>error</html>'); }
    const at = '/echo/' + randomUUID(); replies.set(at, out);
    res.writeHead(302, { Location: at }).end();
  });
  const rows = name => tabs.get(name).rows.slice(1);
  const clear = () => { for (const t of tabs.values()) t.rows.length = 1; for (const k of [...props.keys()]) if (k.startsWith('s_')) props.delete(k); };
  return { server, ctx, tabs, props, state, net, rows, clear };
}
