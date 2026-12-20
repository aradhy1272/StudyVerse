import express from 'express';
import {
  getAdminStats,
  getUsers,
  toggleUserStatus,
  getReports,
  resolveReport,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { adminOnly } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getAdminStats);
router.get('/users', getUsers);
router.patch('/users/:id/toggle', toggleUserStatus);
router.get('/reports', getReports);
router.patch('/reports/:id', resolveReport);

export default router;
