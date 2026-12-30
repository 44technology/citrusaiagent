import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MARKETS = ['US', 'CANADA', 'EUROPE', 'UK'];
const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP'];
const TEXT_FIELDS = ['itemCode', 'product', 'variety', 'salesUnit', 'origin', 'size', 'availableQty', 'deliveryTerms', 'grade', 'packingNotes'];
const WITH_ITEMS = { items: { orderBy: { sortOrder: 'asc' } } };
const companyOf = (req) => req.companyId || 'cmp-sweetfresh-0001';

const cleanItems = (items) => (Array.isArray(items) ? items : [])
  .map((it) => {
    const row = {};
    TEXT_FIELDS.forEach((f) => { row[f] = String(it[f] ?? '').trim() || null; });
    const price = parseFloat(it.price);
    row.price = Number.isFinite(price) ? price : null;
    return row;
  })
  .filter((r) => r.product || r.itemCode)
  .map((r, i) => ({ ...r, sortOrder: i }));

const parseWeek = (v) => {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};

const header = (body) => ({
  ...(CURRENCIES.includes(body.currency) ? { currency: body.currency } : {}),
  terms: String(body.terms || '').trim() || null,
  notes: String(body.notes || '').trim() || null,
});

const fail = (res, e, what) => {
  if (e.code === 'P2002') return res.status(400).json({ error: 'A price list for this market and week already exists.' });
  console.error(what, e);
  return res.status(500).json({ error: `${what}: ${e.message}` });
};

// Latest 26 weeks of one market, items included (the page builds the price history from these)
export const getPriceLists = async (req, res) => {
  try {
    const market = String(req.query.market || '');
    if (!MARKETS.includes(market)) return res.status(400).json({ error: 'Unknown market' });
    res.json(await prisma.priceList.findMany({
      where: { companyId: companyOf(req), market }, orderBy: { weekStart: 'desc' }, take: 26, include: WITH_ITEMS,
    }));
  } catch (e) { fail(res, e, 'Failed to load price lists'); }
};

export const createPriceList = async (req, res) => {
  try {
    const { market } = req.body;
    const weekStart = parseWeek(req.body.weekStart);
    if (!MARKETS.includes(market) || !weekStart) return res.status(400).json({ error: 'Market and week are required' });
    const list = await prisma.priceList.create({
      data: {
        companyId: companyOf(req), market, weekStart, ...header(req.body),
        createdBy: req.user?.username || null,
        items: { create: cleanItems(req.body.items) },
      },
      include: WITH_ITEMS,
    });
    res.status(201).json(list);
  } catch (e) { fail(res, e, 'Failed to create price list'); }
};

export const updatePriceList = async (req, res) => {
  try {
    const existing = await prisma.priceList.findFirst({ where: { id: req.params.id, companyId: companyOf(req) } });
    if (!existing) return res.status(404).json({ error: 'Price list not found' });
    const rows = cleanItems(req.body.items);
    const list = await prisma.priceList.update({
      where: { id: existing.id },
      // nested delete + create runs in one transaction
      data: { ...header(req.body), items: { deleteMany: {}, create: rows } },
      include: WITH_ITEMS,
    });
    res.json(list);
  } catch (e) { fail(res, e, 'Failed to save price list'); }
};

export const deletePriceList = async (req, res) => {
  try {
    const { count } = await prisma.priceList.deleteMany({ where: { id: req.params.id, companyId: companyOf(req) } });
    if (!count) return res.status(404).json({ error: 'Price list not found' });
    res.json({ ok: true });
  } catch (e) { fail(res, e, 'Failed to delete price list'); }
};
