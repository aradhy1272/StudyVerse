import express from 'express';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import {
  createClass,
  getClasses,
  getClassById,
  updateClass,
  deleteClass,
  joinClassroom,
  getStudentClassrooms,
  leaveClassroom,
  removeStudentFromClassroom,
} from '../controllers/classroomController.js';
import {
  createAnnouncement,
  getClassAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import {
  getClassResources,
  createResource,
  deleteResource,
} from '../controllers/resourceController.js';
import {
  getClassQuizzes,
  createQuiz,
  deleteQuiz,
  getTeacherQuizAnalytics,
} from '../controllers/quizController.js';

const router = express.Router();

router.use(protect);

// Student Join Classroom route
router.post('/join', authorizeRoles('student'), joinClassroom);

// Student Get Enrolled Classrooms route
router.get('/student/classes', authorizeRoles('student'), getStudentClassrooms);

// Base /api/classes routes
router
  .route('/')
  .post(authorizeRoles('teacher'), createClass)
  .get(getClasses);

// Student Leave Classroom route
router.delete('/:id/leave', authorizeRoles('student'), leaveClassroom);

// Teacher Remove Student route
router.delete('/:id/students/:studentId', authorizeRoles('teacher', 'admin'), removeStudentFromClassroom);

// Classroom-scoped Announcements routes
router.get('/:classId/announcements', getClassAnnouncements);
router.post('/:classId/announcements', authorizeRoles('teacher', 'admin'), createAnnouncement);
router.patch('/:classId/announcements/:announcementId', authorizeRoles('teacher', 'admin'), updateAnnouncement);
router.delete('/:classId/announcements/:announcementId', authorizeRoles('teacher', 'admin'), deleteAnnouncement);

// Classroom-scoped Resources routes
router.get('/:classId/resources', getClassResources);
router.post('/:classId/resources', authorizeRoles('teacher', 'admin'), upload.single('file'), (req, res, next) => {
  req.body.classroomId = req.params.classId;
  createResource(req, res, next);
});
router.delete('/:classId/resources/:id', authorizeRoles('teacher', 'admin'), deleteResource);

// Classroom-scoped Quizzes routes
router.get('/:classId/quizzes', getClassQuizzes);
router.post('/:classId/quizzes', authorizeRoles('teacher', 'admin'), (req, res, next) => {
  req.body.classroomId = req.params.classId;
  createQuiz(req, res, next);
});
router.delete('/:classId/quizzes/:id', authorizeRoles('teacher', 'admin'), deleteQuiz);
router.get('/:classId/quizzes/:id/results', authorizeRoles('teacher', 'admin'), getTeacherQuizAnalytics);

// Class by ID routes
router
  .route('/:id')
  .get(getClassById)
  .patch(authorizeRoles('teacher'), updateClass)
  .delete(authorizeRoles('teacher'), deleteClass);

export default router;
