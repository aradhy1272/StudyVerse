import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: ['teacher', 'student', 'admin'],
      default: 'student',
    },
    type: {
      type: String,
      required: true,
      enum: [
        'STUDENT_JOINED_CLASS',
        'RESOURCE_UPLOADED',
        'ANNOUNCEMENT_POSTED',
        'QUIZ_CREATED',
        'QUIZ_SUBMITTED',
        'QUIZ_RESULT',
        'QUIZ_DEADLINE',
      ],
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    classroomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      default: null,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      default: null,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      default: null,
    },
    announcementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Announcement',
      default: null,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    link: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for fast user notification fetching & unread counters
notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

// Virtual alias getters for backward compatibility
notificationSchema
  .virtual('userId')
  .get(function () {
    return this.recipientId;
  })
  .set(function (val) {
    this.recipientId = val;
  });

notificationSchema
  .virtual('recipient')
  .get(function () {
    return this.recipientId;
  })
  .set(function (val) {
    this.recipientId = val;
  });

notificationSchema
  .virtual('read')
  .get(function () {
    return this.isRead;
  })
  .set(function (val) {
    this.isRead = val;
  });

export default mongoose.model('Notification', notificationSchema);
