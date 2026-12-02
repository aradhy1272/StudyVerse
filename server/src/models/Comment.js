import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    parentType: { type: String, enum: ['Answer', 'Resource'], required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Comment', commentSchema);
