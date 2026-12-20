import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    classroomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'dropped'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate enrollments for the same student and classroom
enrollmentSchema.index({ studentId: 1, classroomId: 1 }, { unique: true });

export default mongoose.model('Enrollment', enrollmentSchema);
