import mongoose from 'mongoose';

const badgeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    icon: { type: String, default: 'Award' },
    requirementType: { type: String, enum: ['totalXP', 'streak', 'quizzesCompleted', 'resourcesUploaded'], required: true },
    thresholdValue: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('Badge', badgeSchema);
