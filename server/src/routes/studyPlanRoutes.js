import express from 'express';
import { getStudyPlans, addTask, toggleTask, deleteTask } from '../controllers/studyPlanController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getStudyPlans);
router.post('/tasks', addTask);
router.patch('/tasks/:taskId', toggleTask);
router.delete('/tasks/:taskId', deleteTask);

export default router;
