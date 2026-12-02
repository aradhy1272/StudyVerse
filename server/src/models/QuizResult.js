import mongoose from 'mongoose';

const answerResultSchema = new mongoose.Schema({
  questionIndex: { type: Number, required: true },
  questionId: { type: String },
  questionText: { type: String },
  options: [{ type: String }],
  selectedOption: { type: String },
  selectedOptionIndex: { type: Number, required: true },
  correctOptionIndex: { type: Number },
  isCorrect: { type: Boolean, required: true },
  points: { type: Number, default: 1 },
  explanation: { type: String, default: '' },
});

const quizResultSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    classroomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' },
    attemptNumber: { type: Number, required: true, default: 1, min: 1 },
    score: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    percentage: { type: Number, required: true },
    timeTakenSeconds: { type: Number, required: true, default: 0 },
    timeTaken: { type: String, default: '' },
    answers: [answerResultSchema],
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

quizResultSchema.pre('save', function (next) {
  if (!this.quizId && this.quiz) this.quizId = this.quiz;
  if (!this.quiz && this.quizId) this.quiz = this.quizId;
  if (!this.studentId && this.student) this.studentId = this.student;
  if (!this.student && this.studentId) this.student = this.studentId;
  if (!this.totalMarks) this.totalMarks = this.totalQuestions;
  if (!this.submittedAt) this.submittedAt = this.createdAt || new Date();
  next();
});

export default mongoose.model('QuizResult', quizResultSchema);
