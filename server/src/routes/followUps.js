import { Router } from 'express';
import {
  getFollowUps, createFollowUp, updateFollowUp, deleteFollowUp,
  getComments, addComment, deleteComment, updateComment, getByContact,
} from '../controllers/followUpController.js';

const role = (req) => req.user?.role || '';
// Internal staff only: never customer-portal accounts or the external 'market' accounts.
const internalOnly = (req, res, next) =>
  role(req) && role(req) !== 'customer' && !role(req).startsWith('market') ? next() : res.status(403).json({ error: 'Not allowed' });
const adminOnly = (req, res, next) =>
  ['admin', 'super admin'].includes(role(req)) ? next() : res.status(403).json({ error: 'Admin only' });

const router = Router();
router.use(internalOnly);

// Everyone internal (sales included): read, add rows' comments
router.get('/', getFollowUps);
router.get('/by-contact/:contactId', getByContact);
router.get('/:id/comments', getComments);
router.post('/:id/comments', addComment);

// Admin only: create/edit/delete rows, edit/delete comments
router.post('/', adminOnly, createFollowUp);
router.patch('/:id', adminOnly, updateFollowUp);
router.delete('/:id', adminOnly, deleteFollowUp);
router.patch('/:id/comments/:cid', adminOnly, updateComment);
router.delete('/:id/comments/:cid', adminOnly, deleteComment);

export default router;
