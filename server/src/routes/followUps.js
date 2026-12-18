import { Router } from 'express';
import { getFollowUps, createFollowUp, updateFollowUp, deleteFollowUp, getComments, addComment, deleteComment, updateComment } from '../controllers/followUpController.js';

// Admin-only: every route of this tracker (read and write) is limited to admin / super admin.
const adminOnly = (req, res, next) =>
  ['admin', 'super admin'].includes(req.user?.role) ? next() : res.status(403).json({ error: 'Admin only' });

const router = Router();
router.use(adminOnly);
router.get('/', getFollowUps);
router.post('/', createFollowUp);
router.patch('/:id', updateFollowUp);
router.delete('/:id', deleteFollowUp);
router.get('/:id/comments', getComments);
router.post('/:id/comments', addComment);
router.patch('/:id/comments/:cid', updateComment);
router.delete('/:id/comments/:cid', deleteComment);

export default router;
