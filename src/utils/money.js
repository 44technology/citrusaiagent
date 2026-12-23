// Multi-currency helpers. Supported: USD (US), EUR (Europe), CAD (Canada).
// Every money record keeps its own currency + a USD equivalent (amountUsd); legacy rows are USD.
export const CURRENCIES = ['USD', 'EUR', 'CAD'];
const SYMBOL = { USD: '$', EUR: '€', CAD: 'C$' };
export const currencyLabel = (c) => ({ USD: 'USD — US dollar', EUR: 'EUR — Euro', CAD: 'CAD — Canadian dollar' }[c] || c);

export const fmtMoney = (n, cur = 'USD', digits = 2) => {
  const v = Number(n) || 0;
  const sign = v < 0 ? '-' : '';
  return `${sign}${SYMBOL[cur] || '$'}${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

// USD equivalent of a record (rows saved before multi-currency are USD, so amount itself)
export const usdOf = (r) => (r && r.amountUsd != null ? r.amountUsd : (Number(r?.amount) || 0));
export const isForeign = (r) => !!r && (r.currency || 'USD') !== 'USD';

// "€1,000.00 ≈ $1,087.00" for foreign rows, plain "$1,000.00" for USD
export const fmtWithUsd = (r) => (isForeign(r) ? `${fmtMoney(r.amount, r.currency)} ≈ ${fmtMoney(usdOf(r), 'USD')}` : fmtMoney(r?.amount, 'USD'));
