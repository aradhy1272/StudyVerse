import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ['teacher', 'student', 'admin'], default: 'student' },
    profileImage: { type: String, default: '' },
    avatar: { type: String, default: '' },
    bio: { type: String, default: 'Passionate student exploring new knowledge.' },
    studyGoal: { type: String, default: 'Master core subjects & build awesome study habits.' },
    streak: { type: Number, default: 1 },
    lastActiveDate: { type: Date, default: Date.now },
    totalXP: { type: Number, default: 0 },
    followedSubjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
    badges: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Badge' }],
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
