import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    classroomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      required: function () {
        // Required for classroom resources
        return !!this.classroomId;
      },
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    fileUrl: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    publicId: {
      type: String,
      default: '',
    },
    fileName: {
      type: String,
      default: '',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    topic: {
      type: String,
      default: 'General',
    },
    tags: [{ type: String }],
    downloadsCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'flagged', 'removed'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Virtual property to guarantee uploadedBy returns user info whether stored in uploadedBy or uploader
resourceSchema.pre('save', function (next) {
  if (!this.uploadedBy && this.uploader) {
    this.uploadedBy = this.uploader;
  } else if (!this.uploader && this.uploadedBy) {
    this.uploader = this.uploadedBy;
  }
  next();
});

export default mongoose.model('Resource', resourceSchema);
