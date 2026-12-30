import { Router } from 'express';
import { getPriceLists, createPriceList, updatePriceList, deletePriceList } from '../controllers/priceListController.js';

const role = (req) => req.user?.role || '';
// Internal staff only: never customer-portal accounts or the external 'market' accounts.
const internalOnly = (req, res, next) =>
  role(req) && role(req) !== 'customer' && !role(req).startsWith('market') ? next() : res.status(403).json({ error: 'Not allowed' });
const editorsOnly = (req, res, next) =>
  ['admin', 'super admin', 'sales'].includes(role(req)) ? next() : res.status(403).json({ error: 'Only admin or sales can change price lists' });
const adminOnly = (req, res, next) =>
  ['admin', 'super admin'].includes(role(req)) ? next() : res.status(403).json({ error: 'Admin only' });

const router = Router();
router.use(internalOnly);
router.get('/', getPriceLists);
router.post('/', editorsOnly, createPriceList);
router.put('/:id', editorsOnly, updatePriceList);
router.delete('/:id', adminOnly, deletePriceList);

export default router;
