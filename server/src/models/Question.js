import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    topic: { type: String, default: 'General' },
    tags: [{ type: String }],
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    views: { type: Number, default: 0 },
    answersCount: { type: Number, default: 0 },
    bestAnswer: { type: mongoose.Schema.Types.ObjectId, ref: 'Answer', default: null },
    status: { type: String, enum: ['active', 'flagged', 'removed'], default: 'active' },
  },
  { timestamps: true }
);

export default mongoose.model('Question', questionSchema);
