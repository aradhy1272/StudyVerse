import FlashcardDeck from '../models/FlashcardDeck.js';
import { awardXP } from '../utils/xpSystem.js';

export const getDecks = async (req, res) => {
  const { subject, search } = req.query;
  let query = {};

  if (subject) query.subject = subject;
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const decks = await FlashcardDeck.find(query)
    .populate('subject', 'name code')
    .populate('creator', 'name avatar')
    .sort({ createdAt: -1 });

  res.json(decks);
};

export const getDeckById = async (req, res) => {
  const deck = await FlashcardDeck.findById(req.params.id)
    .populate('subject', 'name code')
    .populate('creator', 'name avatar');

  if (!deck) return res.status(404).json({ message: 'Flashcard deck not found' });
  res.json(deck);
};

export const createDeck = async (req, res) => {
  const { title, description, subject, cards } = req.body;

  if (!title || !subject || !cards || !Array.isArray(cards) || cards.length === 0) {
    return res.status(400).json({ message: 'Title, subject, and at least one flashcard front/back pair are required' });
  }

  const deck = await FlashcardDeck.create({
    title,
    description: description || '',
    subject,
    creator: req.user._id,
    cards,
  });

  await awardXP(req.user._id, 15, 'flashcard_created', `Created flashcard deck: ${title}`);

  res.status(201).json(deck);
};

export const toggleMasteredCard = async (req, res) => {
  const { cardId } = req.body;
  const deck = await FlashcardDeck.findById(req.params.id);

  if (!deck) return res.status(404).json({ message: 'Deck not found' });

  const isMastered = deck.masteredCardIds.includes(cardId);
  if (isMastered) {
    deck.masteredCardIds = deck.masteredCardIds.filter((id) => id !== cardId);
  } else {
    deck.masteredCardIds.push(cardId);
    await awardXP(req.user._id, 5, 'card_mastered', 'Mastered flashcard concept!');
  }

  await deck.save();
  res.json({ masteredCardIds: deck.masteredCardIds });
};

export const deleteDeck = async (req, res) => {
  const deck = await FlashcardDeck.findById(req.params.id);
  if (!deck) return res.status(404).json({ message: 'Deck not found' });

  if (deck.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this flashcard deck' });
  }

  await FlashcardDeck.findByIdAndDelete(req.params.id);
  res.json({ message: 'Flashcard deck deleted successfully' });
};
