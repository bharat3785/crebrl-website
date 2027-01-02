/* Staging without a GitHub connection: one file to paste into the Cloudflare editor.
   The API is the real one from index.js. The pages are read from the working branch of the public repository.
   Build it with:  npx esbuild renewal-backend/worker/src/staging.js --bundle --format=esm --charset=utf8 */
import api from './index.js';

const PAGES = 'https://raw.githubusercontent.com/bharat3785/crebrl-website/claude/dreamy-knuth-roqj5w';
const VERSIONS = { NOTICE_VERSION: '2027-01-02', CONSENT_COPY_VERSION: 'assessment-v10', ASSESSMENT_VERSION: '2027-v10', PREVIOUS_NOTICE_VERSION: '2026-12-30' };
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain; charset=utf-8' };

const load = (env, path) => fetch((env.PAGES_URL || PAGES) + path, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 120, '400-599': 0 } } });
function page(res, ext, status) {
  return new Response(res.body, { status, headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api.fetch(request, { ...env, ...VERSIONS });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    let path = url.pathname;
    if (path === '/') path = '/index.html';
    else if (path.endsWith('/')) return Response.redirect(url.origin + path.replace(/\/+$/, '') + url.search, 307);
    if (!/\.\w+$/.test(path)) path += '.html';
    const res = await load(env, path);
    if (res.ok) return page(res, path.split('.').pop(), 200);
    if (res.status === 404) return page(await load(env, '/404.html'), 'html', 404);
    return new Response('The staging pages are busy. Please try again in a minute.', { status: 503, headers: { 'Retry-After': '60' } });
  }
};
