import { Router } from 'express';
import { getFollowUps, createFollowUp, updateFollowUp, deleteFollowUp } from '../controllers/followUpController.js';

// Admin-only: every route of this tracker (read and write) is limited to admin / super admin.
const adminOnly = (req, res, next) =>
  ['admin', 'super admin'].includes(req.user?.role) ? next() : res.status(403).json({ error: 'Admin only' });

const router = Router();
router.use(adminOnly);
router.get('/', getFollowUps);
router.post('/', createFollowUp);
router.patch('/:id', updateFollowUp);
router.delete('/:id', deleteFollowUp);

export default router;
