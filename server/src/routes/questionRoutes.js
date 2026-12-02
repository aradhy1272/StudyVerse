import express from 'express';
import {
  getQuestions,
  getQuestionById,
  createQuestion,
  postAnswer,
  voteQuestion,
  voteAnswer,
  markBestAnswer,
  reportQuestion,
} from '../controllers/questionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getQuestions);
router.get('/:id', getQuestionById);
router.post('/', protect, createQuestion);
router.post('/:id/answers', protect, postAnswer);
router.post('/:id/vote', protect, voteQuestion);
router.post('/:id/answers/:answerId/vote', protect, voteAnswer);
router.patch('/:id/answers/:answerId/best', protect, markBestAnswer);
router.post('/:id/report', protect, reportQuestion);

export default router;
