# Form backend (Google Apps Script)

The forms on crebrl.ai post JSON to a Google Apps Script web app bound to a
Google Sheet. The script verifies the Cloudflare Turnstile token on the contact
form, stores each submission as a row in the Sheet, and emails the founders.
The browser side lives in `assets/js/site.js` (`FORM_ENDPOINT`).

## One-time setup (about 15 minutes)

1. **Create the Sheet.** In the CrebrlAI Google Workspace account, create a
   Google Sheet named, for example, `crebrl.ai form submissions`. Only the
   founders should have access to it.
2. **Open the script editor.** In the Sheet: Extensions > Apps Script. Delete
   the sample code, paste the contents of `Code.gs` from this folder, and save
   (name the project `crebrl.ai forms`).
3. **Set the three settings.** Either fill in the `CONFIG` block at the top of
   the script (replace each `PASTE_...` placeholder, and never paste the filled-in
   file back into this public repository), or, preferably, leave the placeholders
   and add them as Script Properties: Project Settings (gear icon) > Script
   Properties > Add script property. A Script Property wins if both are set.
   - `TURNSTILE_SECRET`: the Secret Key of the Turnstile widget (Cloudflare
     dashboard > Turnstile > the crebrl.ai widget). Never put this in the site
     or in the script code.
   - `NOTIFY_EMAILS`: who receives each submission, comma-separated, e.g.
     `hello@crebrl.ai`.
   - `SHEET_ID`: the ID of the submissions Sheet, the long string between
     `/d/` and `/edit` in its URL. Required if the script is a standalone
     project rather than one opened from inside the Sheet.
4. **Deploy.** Deploy > New deployment > type "Web app":
   - Description: `v1`
   - Execute as: **Me**
   - Who has access: **Anyone** (the browser posts without signing in; the
     honeypot, timing floor and Turnstile checks in the script keep bots out)
   Click Deploy, approve the permissions it asks for (Sheets, send email,
   external requests), and copy the **Web app URL**. It ends in `/exec`.
5. **Connect the site.** Put that URL in `FORM_ENDPOINT` in
   `assets/js/site.js`, commit, and push.

## Changing the script later

Edit the code, save, then Deploy > Manage deployments > pencil icon > Version:
"New version" > Deploy. This keeps the same URL. A *new* deployment would get a
new URL and the site would have to be updated.

## Why the browser sends `text/plain`

Apps Script web apps don't answer the preflight request that browsers send for
`application/json`. A `text/plain` body is a "simple" request, so it goes
through, and the script parses the JSON itself. The script's JSON reply can be
read by the page because Apps Script answers with permissive CORS headers.

## Testing

Visiting the `/exec` URL in a browser returns `{"ok":true,"service":"crebrl.ai forms"}`.
A real test: submit the form on https://crebrl.ai/contact, then check the
`Enquiries` tab of the Sheet and the notification email.
