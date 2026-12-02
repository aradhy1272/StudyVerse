import mongoose from 'mongoose';

const userXPSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    source: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('UserXP', userXPSchema);
