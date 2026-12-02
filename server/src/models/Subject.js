import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, default: 'Computer Science' },
    icon: { type: String, default: 'BookOpen' },
    topics: [{ type: String }],
    followerCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Subject', subjectSchema);
