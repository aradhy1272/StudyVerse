import express from 'express';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import {
  getTeacherClasses,
  getTeacherStudents,
  getTeacherResources,
  getTeacherQuizzes,
  getTeacherAnnouncements,
  getTeacherAnalytics,
  getTeacherNotifications,
  getTeacherProfile,
  updateTeacherProfile,
} from '../controllers/teacherController.js';

const router = express.Router();

// Enforce authentication & teacher role authorization across all endpoints
router.use(protect);
router.use(authorizeRoles('teacher', 'admin'));

router.get('/classes', getTeacherClasses);
router.get('/students', getTeacherStudents);
router.get('/resources', getTeacherResources);
router.get('/quizzes', getTeacherQuizzes);
router.get('/announcements', getTeacherAnnouncements);
router.get('/analytics', getTeacherAnalytics);
router.get('/notifications', getTeacherNotifications);
router.route('/profile').get(getTeacherProfile).patch(updateTeacherProfile);

export default router;
