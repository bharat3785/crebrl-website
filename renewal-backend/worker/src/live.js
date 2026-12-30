/* The live API as one file to paste into the Cloudflare editor, for use without a GitHub connection.
   A Text variable with the same name in the Worker's settings replaces the version given here.
   Build it with:  npx esbuild renewal-backend/worker/src/live.js --bundle --format=esm --charset=utf8 */
import api from './index.js';

const VERSIONS = { NOTICE_VERSION: '2026-12-30', CONSENT_COPY_VERSION: 'assessment-v10', ASSESSMENT_VERSION: '2027-v10' };

export default { fetch: (request, env) => api.fetch(request, { ...VERSIONS, ...env }) };
