# Contract renewal assessment: backend

```
visitor's browser -> Cloudflare Worker (crebrl.ai/api/*) -> Apps Script -> restricted Google Sheet
```

- `worker/` checks requests, handles sessions and calculates the score. It stores nothing.
- `apps-script/Code.gs` saves, edits and deletes records under one lock.
- `test/` runs both together with a stand-in for Google: `node --test renewal-backend/test/api.test.mjs`

This repository is public. Secrets go only into Script Properties and Cloudflare secrets, never into a file here.
Rehearse everything on staging first, with its own workbook, script and secrets. Then repeat steps 1 to 3 for production.

## 1. Google workbook and script

1. In the company Google Workspace account, create a blank Google Sheet and share it with the founders only. Copy its ID: the long string between `/d/` and `/edit`.
2. Go to script.google.com, choose New project, and replace everything in `Code.gs` with `apps-script/Code.gs`.
3. Services > + > Google Sheets API > Add.
4. Project Settings > Script Properties, add:
   - `SHEET_ID`: the ID from step 1
   - `BACKEND_SECRET`: a long random password (40 characters or more, from a password manager)
5. In the editor choose `setup` and press Run, then approve access. The Sheet now has three tabs, and daily deletion is scheduled.
6. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the address ending in `/exec`.
   "Anyone" only means the address answers. Requests without the Worker's signature are refused.
7. Triggers (clock icon) > `deleteExpired` > edit > failure notifications: immediately.

After a code change: Deploy > Manage deployments > edit > New version, so the address stays the same.

## 2. Cloudflare Worker

1. Cloudflare dashboard > Workers & Pages > Create > import a repository > this repository.
2. Build settings:

| | Staging | Production |
|---|---|---|
| Worker name | `crebrl-staging` | `crebrl-renewal-api` |
| Branch | the working branch | `main` |
| Root directory | `renewal-backend/worker` | `renewal-backend/worker` |
| Build command | leave empty | leave empty |
| Deploy command | `npx wrangler deploy --env staging` | `npx wrangler deploy --env=""` |

3. In the Worker: Settings > Variables and Secrets, add as type **Secret**:
   - `BACKEND_URL`: the `/exec` address
   - `BACKEND_SECRET`: the same value as in Script Properties
   - `SESSION_SECRET`: another long random password, used nowhere else
   - `TURNSTILE_SECRET`: the secret key of the Turnstile widget. Until it is set, the bot check is off.
4. Turnstile > the widget > Hostname management: add the staging address (`crebrl-staging.<account>.workers.dev`). `crebrl.ai` is already there.

Connecting the repository needs the GitHub account that owns it. Without it, staging can still run: create a Hello World Worker named `crebrl-staging`, add the secrets, and paste the single file built from `worker/src/staging.js` (its first lines give the command) into Edit code. Pages then come from the working branch. That version has no request limit, so do not use it for production.

Production without the GitHub connection:

1. Build `worker/src/live.js` (its first lines give the command) and paste the result into a Hello World Worker named `crebrl-renewal-api`.
2. Add the four secrets from step 3. All are required here: with no `TURNSTILE_SECRET` the bot check is silently off.
3. Settings > Domains & Routes: add the route `crebrl.ai/api/*`, then disable `workers.dev` and preview URLs. Under Observability, turn Workers Logs off.
4. This version has no request limit of its own. Add a Cloudflare rate limiting rule for URI Path contains `/api/v1/renewal-assessments`: 20 requests in 10 seconds per IP address, then block.
5. After a code change, build and paste again. When only the notice date changes, a Text variable named `NOTICE_VERSION` replaces the built-in one.

Production answers only on `crebrl.ai/api/*`. The rest of the site stays on GitHub Pages.

## 3. Tag Manager (container GTM-WVHHJ79Q)

The site loads Tag Manager only after a visitor accepts analytics.

1. Pause or delete the **Microsoft Clarity** tag. The Privacy Notice says there is no session recording.
2. GA4 > Admin > Data streams > the crebrl.ai stream: turn off **Form interactions** in Enhanced measurement. In Admin > Data collection, turn off user-provided data collection. The published container currently detects emails, phone numbers and addresses automatically.
3. Create three Custom Event triggers, for `renewal_form_view`, `renewal_save_confirmed` and `renewal_result_view`, limited to Page Path contains `/contract-renewal-checklist-2027/assessment`.
4. Create three GA4 Event tags with no parameters: `renewal_form_view`, `renewal_complete` (fired by `renewal_save_confirmed`) and `renewal_result_view`.
5. Fire the existing `generate_lead` tag from a Custom Event trigger named `generate_lead`, with Page Path contains `/contact`, instead of its Element Visibility trigger. The old trigger misses a lead when the thank-you message is below the visible part of the screen.
6. In GA4, mark `renewal_complete` as a key event.

Keep Cloudflare's **Google tag gateway** off for crebrl.ai. It adds its own copy of Tag Manager to every page before the visitor has chosen, and then nothing is recorded for visitors who accept. Keep automatic **Cloudflare Web Analytics** off too: the Privacy Notice does not mention it.

## Changing the wording

The notice version, consent wording version and assessment version must be the same in `resources/contract-renewal-checklist-2027/assessment.html`, in both blocks of `worker/wrangler.jsonc`, and in `worker/src/live.js` and `worker/src/staging.js`. The notice version is also in `privacy.html` and `assets/js/site.js`. The tests check this. Git history is the archive of each version.

## Deletion requests

Find the record by company and date, copy its `submission_id` into the Script Property `DELETE_ID`, and run `deleteOne`. Both rows go, and only the random ID is kept, so a restored backup cannot bring the record back unnoticed. Google Sheets version history can still hold deleted rows for a time.
Do not sort, edit or delete rows by hand.
