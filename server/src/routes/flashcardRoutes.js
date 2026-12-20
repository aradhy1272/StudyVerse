import express from 'express';
import {
  getDecks,
  getDeckById,
  createDeck,
  toggleMasteredCard,
  deleteDeck,
} from '../controllers/flashcardController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getDecks);
router.get('/:id', getDeckById);
router.post('/', protect, authorizeRoles('teacher', 'admin'), createDeck);
router.patch('/:id/master', protect, toggleMasteredCard);
router.delete('/:id', protect, authorizeRoles('teacher', 'admin'), deleteDeck);

export default router;
