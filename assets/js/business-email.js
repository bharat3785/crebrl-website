/* Which email addresses count as business addresses. The page and the Worker both use this file, so they always agree.
   List version 2027-1. A domain check does not prove that someone works there or owns the mailbox. */
(function (root) {
const PERSONAL = new RegExp('(^|\\.)(' + [
  '(gmail|googlemail|ymail|rocketmail|msn|icloud|aol|me|mac|rediffmail|mail)\\.com',
  '(yahoo|hotmail|outlook|gmx)\\.(com|net|[a-z]{2}|com?\\.[a-z]{2})',
  'live\\.(com|at|be|ca|cl|cn|co\\.uk|co\\.za|com\\.(ar|au|mx|my|pt|sg)|de|dk|fr|hk|ie|in|it|jp|nl|no|ru|se)',
  'proton(mail)?\\.com', 'proton\\.me', 'pm\\.me',
  'example\\.(com|org|net)'
].join('|') + ')$');
/* returns '' for a usable business address, otherwise 'invalid' or 'personal' */
function check(value) {
  const s = String(value).trim().toLowerCase(), [name, host] = s.split('@');
  if (s.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) return 'invalid';
  if (name.length > 64 || /^\.|\.$|\.\./.test(name)) return 'invalid';
  if (host.split('.').some(p => p.length > 63 || /^-|-$/.test(p)) || !/\.[a-z]{2,}$/.test(host)) return 'invalid';
  return PERSONAL.test(host) ? 'personal' : '';
}
root.CrebrlBusinessEmail = { check };
})(globalThis);
