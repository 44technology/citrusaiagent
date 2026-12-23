import { Router } from 'express';
import { rateToUsd, normalizeCurrency, CURRENCIES } from '../services/fx.js';

const router = Router();

// GET /api/fx/rate?currency=EUR&date=YYYY-MM-DD  ->  { currency, date, rate }  (USD per 1 unit)
router.get('/rate', async (req, res) => {
  try {
    const currency = normalizeCurrency(req.query.currency);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || '')) ? req.query.date : new Date().toISOString().slice(0, 10);
    res.json({ currency, date, rate: await rateToUsd(currency, date) });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
});
router.get('/currencies', (req, res) => res.json(CURRENCIES));

export default router;
