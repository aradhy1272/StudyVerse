import mongoose from 'mongoose';

const cardSchema = new mongoose.Schema({
  front: { type: String, required: true },
  back: { type: String, required: true },
  hint: { type: String, default: '' },
});

const flashcardDeckSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cards: [cardSchema],
    masteredCardIds: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model('FlashcardDeck', flashcardDeckSchema);
