import express from 'express';
import {
  getQuizzes,
  getQuizById,
  startQuiz,
  createQuiz,
  submitQuiz,
  getQuizResultById,
  getMyQuizResults,
  getTeacherQuizAnalytics,
} from '../controllers/quizController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getQuizzes);
router.get('/results/my', getMyQuizResults);
router.get('/student/quiz-results', getMyQuizResults);

router.post('/', authorizeRoles('teacher', 'admin'), createQuiz);
router.get('/:id', getQuizById);
router.post('/:id/start', startQuiz);
router.post('/:id/submit', submitQuiz);
router.get('/:id/result', getQuizResultById);
router.get('/:id/teacher-results', authorizeRoles('teacher', 'admin'), getTeacherQuizAnalytics);
router.get('/:id/analytics', authorizeRoles('teacher', 'admin'), getTeacherQuizAnalytics);

export default router;
