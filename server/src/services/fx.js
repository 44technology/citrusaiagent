import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const CURRENCIES = ['USD', 'EUR', 'CAD'];
export const normalizeCurrency = (c) => (CURRENCIES.includes(String(c || '').toUpperCase()) ? String(c).toUpperCase() : 'USD');
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const dayStr = (d) => (d ? new Date(d) : new Date()).toISOString().slice(0, 10);

// Frankfurter (ECB reference rates, no API key). We only send the date and currency codes.
// base=USD returns "1 USD = x EUR/CAD"; USD per 1 EUR/CAD is the inverse.
export const ratesFromFrankfurter = (json) => {
  const out = {};
  for (const c of ['EUR', 'CAD']) {
    const r = json?.rates?.[c];
    if (typeof r === 'number' && r > 0) out[c] = 1 / r;
  }
  return out;
};

async function fetchRates(date) {
  const res = await fetch(`https://api.frankfurter.dev/v1/${date}?base=USD&symbols=EUR,CAD`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`FX service HTTP ${res.status}`);
  return ratesFromFrankfurter(await res.json());
}

/** USD per 1 unit of `currency` on `date` (weekends/holidays use the last published rate). */
export async function rateToUsd(currency, date) {
  const cur = normalizeCurrency(currency);
  if (cur === 'USD') return 1;
  const day = dayStr(date);
  const exact = await prisma.fxRate.findUnique({ where: { date_currency: { date: day, currency: cur } } });
  if (exact) return exact.rateToUsd;
  try {
    const rates = await fetchRates(day);
    for (const [c, r] of Object.entries(rates)) {
      await prisma.fxRate.upsert({
        where: { date_currency: { date: day, currency: c } },
        update: { rateToUsd: r }, create: { date: day, currency: c, rateToUsd: r, source: 'frankfurter' },
      });
    }
    if (rates[cur]) return rates[cur];
  } catch (err) {
    console.warn('[fx] live lookup failed:', err.message);
  }
  // Fallback: most recent stored rate on or before that day
  const prev = await prisma.fxRate.findFirst({ where: { currency: cur, date: { lte: day } }, orderBy: { date: 'desc' } });
  if (prev) return prev.rateToUsd;
  throw Object.assign(new Error(`No ${cur}/USD rate available — enter the rate manually`), { status: 422 });
}

/**
 * Resolves { currency, fxRate, amountUsd } for a money record.
 * `fxRate` from the client (manual override) wins; otherwise it is looked up for `date`.
 */
export async function resolveUsd({ amount, currency, fxRate, date }) {
  const cur = normalizeCurrency(currency);
  const manual = parseFloat(fxRate);
  const rate = cur === 'USD' ? 1 : (manual > 0 ? manual : await rateToUsd(cur, date));
  return { currency: cur, fxRate: rate, amountUsd: round2((Number(amount) || 0) * rate) };
}
