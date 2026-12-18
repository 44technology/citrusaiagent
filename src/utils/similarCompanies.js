// Finds existing Leads/Customers that look like the same company, so we link instead of duplicating.
const GENERIC = new Set(['inc', 'llc', 'ltd', 'co', 'corp', 'corporation', 'company', 'the', 'and', 'of', 'international', 'intl', 'group', 'sales', 'farms', 'farm', 'produce', 'fresh', 'marketing', 'distributors', 'distribution', 'brothers', 'bros', 'us', 'usa']);
const FREE_MAIL = new Set(['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com', 'live.com', 'msn.com']);

const clean = (s) => String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const tokens = (s) => clean(s).split(' ').filter(Boolean);
const keyTokens = (s) => tokens(s).filter((t) => !GENERIC.has(t) && t.length > 1);
const domain = (e) => {
  const m = String(e || '').toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,})$/);
  return m && !FREE_MAIL.has(m[1]) ? m[1] : null;
};

export const similarContacts = (target, contacts = []) => {
  const name = clean(target.company || target.name);
  if (!name) return [];
  const key = keyTokens(target.company || target.name);
  const dom = domain(target.email);
  const out = [];
  for (const c of contacts) {
    const cn = clean(c.name || c.company);
    if (!cn) continue;
    let score = 0;
    const ck = keyTokens(c.name || c.company);
    if (cn === name) score = 1;
    else if (dom && domain(c.email) === dom) score = 0.95;
    else if (key.length && ck.length) {
      const shared = key.filter((t) => ck.includes(t)).length;
      const union = new Set([...key, ...ck]).size;
      score = shared / union;                                  // distinctive-word overlap
      if (shared && (cn.includes(name) || name.includes(cn)) && Math.min(cn.length, name.length) >= 5) score = Math.max(score, 0.8);
    }
    if (score >= 0.6) out.push({ contact: c, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.contact);
};
