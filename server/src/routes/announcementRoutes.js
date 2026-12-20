import express from 'express';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import {
  createAnnouncement,
  getClassAnnouncements,
  getRecentAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';

const router = express.Router();

router.use(protect);

router.get('/', getRecentAnnouncements);
router.post('/', authorizeRoles('teacher'), createAnnouncement);
router.get('/class/:classId', getClassAnnouncements);
router.patch('/:id', authorizeRoles('teacher'), updateAnnouncement);
router.delete('/:id', authorizeRoles('teacher'), deleteAnnouncement);

export default router;
