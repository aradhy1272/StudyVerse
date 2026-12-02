import express from 'express';
import { getSubjects, getSubjectById, createSubject, followSubject } from '../controllers/subjectController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getSubjects);
router.get('/:id', getSubjectById);
router.post('/', protect, authorizeRoles('teacher', 'admin'), createSubject);
router.post('/:id/follow', protect, followSubject);

export default router;
