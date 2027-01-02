/* The live API as one file to paste into the Cloudflare editor, for use without a GitHub connection.
   These versions always win over variables of the same name in the Worker's settings, so a leftover one cannot block the form.
   Build it with:  npx esbuild renewal-backend/worker/src/live.js --bundle --format=esm --charset=utf8 */
import api from './index.js';

const VERSIONS = { NOTICE_VERSION: '2027-01-02', CONSENT_COPY_VERSION: 'assessment-v10', ASSESSMENT_VERSION: '2027-v10', PREVIOUS_NOTICE_VERSION: '2026-12-30' };

export default { fetch: (request, env) => api.fetch(request, { ...env, ...VERSIONS }) };
