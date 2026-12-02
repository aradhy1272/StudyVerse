import mongoose from 'mongoose';
import Quiz from '../models/Quiz.js';
import QuizResult from '../models/QuizResult.js';
import Classroom from '../models/Classroom.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';
import Subject from '../models/Subject.js';
import { awardXP } from '../utils/xpSystem.js';
import { createNotification } from '../utils/notificationHelper.js';
import { notifyStudentsQuizPublished } from '../services/notificationService.js';

// Helper to format seconds into MMm SSs
const formatTimeTaken = (seconds) => {
  const secs = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
};

const sanitizeQuestions = (questions = []) =>
  questions.map((q, idx) => ({
    _id: q._id,
    questionIndex: idx,
    questionText: q.questionText,
    options: q.options,
  }));

const getMaxAttempts = (quiz) => Math.max(1, Number(quiz?.maxAttempts) || 1);

const getStudentQuizAttempts = async (quizId, studentId) => {
  if (!quizId || !studentId) return [];
  return QuizResult.find({
    $and: [
      { $or: [{ quiz: quizId }, { quizId }] },
      { $or: [{ student: studentId }, { studentId }] },
    ],
  }).sort({ createdAt: -1 });
};

const summarizeAttempts = (attempts = []) =>
  attempts.map((a, idx) => ({
    _id: a._id,
    attemptNumber: a.attemptNumber || attempts.length - idx,
    score: a.score,
    totalMarks: a.totalMarks || a.totalQuestions,
    totalQuestions: a.totalQuestions,
    percentage: a.percentage,
    timeTaken: a.timeTaken || formatTimeTaken(a.timeTakenSeconds),
    submittedAt: a.submittedAt || a.createdAt,
  }));

const verifyStudentEnrollment = async (user, classroomRef) => {
  if (user?.role !== 'student' || !classroomRef) return true;
  const classId = classroomRef._id || classroomRef;
  const classroom = await Classroom.findById(classId);
  const isEnrolledInModel = await Enrollment.exists({
    studentId: user._id,
    classroomId: classId,
    status: 'active',
  });
  const isEnrolledInArray = classroom?.students?.some(
    (s) => (s._id || s).toString() === user._id.toString()
  );
  return Boolean(isEnrolledInModel || isEnrolledInArray);
};

const enrichQuizzesForUser = async (quizzes = [], user) => {
  const isStudent = user?.role === 'student';
  let resultsByQuiz = new Map();

  if (isStudent && quizzes.length > 0 && user?._id) {
    const quizIds = quizzes.map((q) => q._id);
    const results = await QuizResult.find({
      $and: [
        { $or: [{ quiz: { $in: quizIds } }, { quizId: { $in: quizIds } }] },
        { $or: [{ student: user._id }, { studentId: user._id }] },
      ],
    }).sort({ createdAt: -1 });

    results.forEach((r) => {
      const qKey = String(r.quiz?._id || r.quiz || r.quizId);
      if (!resultsByQuiz.has(qKey)) resultsByQuiz.set(qKey, []);
      resultsByQuiz.get(qKey).push(r);
    });
  }

  return quizzes.map((q) => {
    const qObj = typeof q.toObject === 'function' ? q.toObject() : { ...q };
    const maxAttempts = getMaxAttempts(qObj);
    qObj.maxAttempts = maxAttempts;

    if (isStudent) {
      qObj.questions = sanitizeQuestions(qObj.questions);
      const studentAttempts = resultsByQuiz.get(String(qObj._id)) || [];
      const attemptsUsed = studentAttempts.length;
      qObj.attemptsUsed = attemptsUsed;
      qObj.remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
      qObj.hasAttempted = attemptsUsed > 0;
      qObj.latestResultId = studentAttempts[0]?._id || null;
    }

    return qObj;
  });
};

// @desc    Get all quizzes
// @route   GET /api/quizzes
// @access  Public / Private
export const getQuizzes = async (req, res) => {
  try {
    const { subject, difficulty, search } = req.query;
    let query = {};

    if (subject && mongoose.Types.ObjectId.isValid(subject)) query.subject = subject;
    if (difficulty) query.difficulty = difficulty;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { subjectName: { $regex: search, $options: 'i' } },
      ];
    }

    const quizzes = await Quiz.find(query)
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name avatar')
      .sort({ createdAt: -1 });

    const enriched = await enrichQuizzesForUser(quizzes, req.user);
    return res.json(enriched);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch quizzes', error: error.message });
  }
};

// @desc    Get quiz details (Sanitized - no correct answers revealed!)
// @route   GET /api/quizzes/:id
// @access  Private
export const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name avatar');

    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz paper not found' });

    const isEnrolled = await verifyStudentEnrollment(req.user, quiz.classroomId);
    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You must be enrolled in the classroom to access this quiz.',
      });
    }

    const attempts = req.user?._id ? await getStudentQuizAttempts(quiz._id, req.user._id) : [];
    const maxAttempts = getMaxAttempts(quiz);
    const attemptsUsed = attempts.length;
    const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
    const canAttempt = req.user?.role !== 'student' || attemptsUsed < maxAttempts;
    const existingResult = attempts[0] || null;

    const sanitizedQuestions = sanitizeQuestions(quiz.questions);

    const subjectData = quiz.subject || {
      name: quiz.subjectName || 'General',
      code: (quiz.subjectName || 'QUIZ').substring(0, 4).toUpperCase(),
    };

    return res.json({
      _id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      subject: subjectData,
      subjectName: quiz.subjectName || subjectData.name,
      classroomId: quiz.classroomId,
      durationMinutes: quiz.durationMinutes,
      maxAttempts,
      attemptsUsed,
      remainingAttempts,
      canAttempt,
      difficulty: quiz.difficulty,
      totalQuestions: quiz.questions.length,
      questions: sanitizedQuestions,
      isCompleted: !!existingResult,
      existingResultId: existingResult ? existingResult._id : null,
      attempts: summarizeAttempts(attempts),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch quiz paper', error: error.message });
  }
};

// @desc    Start quiz attempt for student
// @route   POST /api/quizzes/:id/start
// @access  Private (Student)
export const startQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name avatar');

    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz paper not found' });

    const isEnrolled = await verifyStudentEnrollment(req.user, quiz.classroomId);
    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You must be enrolled in the classroom to attempt this quiz.',
      });
    }

    const maxAttempts = getMaxAttempts(quiz);
    const attempts = req.user?._id ? await getStudentQuizAttempts(quiz._id, req.user._id) : [];
    const attemptsUsed = attempts.length;

    if (req.user?.role === 'student' && attemptsUsed >= maxAttempts) {
      return res.status(403).json({
        success: false,
        message: `Attempt limit reached. You have used all ${maxAttempts} allowed attempt(s) for this quiz.`,
        attemptsUsed,
        maxAttempts,
        remainingAttempts: 0,
        existingResultId: attempts[0]?._id || null,
      });
    }

    const sanitizedQuestions = sanitizeQuestions(quiz.questions);

    const subjectData = quiz.subject || {
      name: quiz.subjectName || 'General',
      code: (quiz.subjectName || 'QUIZ').substring(0, 4).toUpperCase(),
    };

    return res.json({
      success: true,
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        subject: subjectData,
        subjectName: quiz.subjectName || subjectData.name,
        classroomId: quiz.classroomId,
        durationMinutes: quiz.durationMinutes,
        maxAttempts,
        attemptsUsed,
        remainingAttempts: Math.max(0, maxAttempts - attemptsUsed),
        nextAttemptNumber: attemptsUsed + 1,
        difficulty: quiz.difficulty,
        totalQuestions: quiz.questions.length,
        questions: sanitizedQuestions,
      },
      startTime: new Date(),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to start quiz session', error: error.message });
  }
};

// @desc    Create new quiz (Teacher / Admin)
// @route   POST /api/quizzes
// @access  Private (Teacher, Admin)
export const createQuiz = async (req, res) => {
  try {
    const { title, description, subject, classroomId, durationMinutes, maxAttempts, difficulty, questions, status } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Quiz title is required' });
    }

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one MCQ question is required' });
    }

    const parsedMaxAttempts = maxAttempts !== undefined && maxAttempts !== '' ? Number(maxAttempts) : 1;
    if (!Number.isInteger(parsedMaxAttempts) || parsedMaxAttempts < 1) {
      return res.status(400).json({ success: false, message: 'Allowed attempts must be a whole number of at least 1' });
    }

    // Resolve target classroom if provided
    let targetClassroomId = classroomId || req.body.classId || null;
    let classroomDoc = null;
    if (targetClassroomId && mongoose.Types.ObjectId.isValid(targetClassroomId)) {
      classroomDoc = await Classroom.findById(targetClassroomId);
    }

    // Resolve subject ObjectId and subjectName
    let resolvedSubjectId = null;
    let resolvedSubjectName = '';

    if (subject && mongoose.Types.ObjectId.isValid(subject)) {
      const foundSubject = await Subject.findById(subject);
      if (foundSubject) {
        resolvedSubjectId = foundSubject._id;
        resolvedSubjectName = foundSubject.name;
      } else {
        resolvedSubjectId = subject;
      }
    } else {
      const rawSubject = (subject || classroomDoc?.subject || '').toString().trim();
      resolvedSubjectName = rawSubject;

      if (rawSubject) {
        const matchedSubject = await Subject.findOne({
          $or: [
            { name: { $regex: new RegExp(`^${rawSubject}$`, 'i') } },
            { code: { $regex: new RegExp(`^${rawSubject}$`, 'i') } },
          ],
        });

        if (matchedSubject) {
          resolvedSubjectId = matchedSubject._id;
        } else {
          // Fallback to first available subject if present
          const anySubject = await Subject.findOne();
          if (anySubject) {
            resolvedSubjectId = anySubject._id;
          }
        }
      } else {
        const anySubject = await Subject.findOne();
        if (anySubject) {
          resolvedSubjectId = anySubject._id;
          resolvedSubjectName = anySubject.name;
        }
      }
    }

    const quiz = await Quiz.create({
      title: title.trim(),
      description: description ? description.trim() : 'Subject MCQ Assessment Quiz',
      subject: resolvedSubjectId || null,
      subjectName: resolvedSubjectName || classroomDoc?.subject || 'General',
      classroomId: classroomDoc?._id || (targetClassroomId && mongoose.Types.ObjectId.isValid(targetClassroomId) ? targetClassroomId : null),
      creator: req.user._id,
      durationMinutes: Number(durationMinutes) || 10,
      maxAttempts: parsedMaxAttempts,
      difficulty: difficulty || 'medium',
      questions,
      status: status || 'published',
    });

    try {
      await awardXP(req.user._id, 15, 'quiz_created', `Created quiz paper: ${title}`);
    } catch (e) {
      console.error('Error awarding XP for quiz creation:', e);
    }

    // Trigger Notification for Enrolled Students via Service (ONLY if status is published)
    const finalClassId = quiz.classroomId || targetClassroomId;
    if (finalClassId) {
      try {
        await notifyStudentsQuizPublished({
          classroomId: finalClassId,
          quizId: quiz._id,
          quizTitle: quiz.title,
          teacherId: req.user._id,
          status: quiz.status || 'published',
          req,
        });
      } catch (notifErr) {
        console.error('Error broadcasting quiz published notifications:', notifErr);
      }
    }

    const populatedQuiz = await Quiz.findById(quiz._id)
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name avatar');

    return res.status(201).json(populatedQuiz || quiz);
  } catch (error) {
    console.error('Error creating quiz:', error);
    return res.status(500).json({ success: false, message: 'Failed to create quiz', error: error.message });
  }
};

// @desc    Submit quiz answers and evaluate score on backend
// @route   POST /api/quizzes/:id/submit
// @access  Private (Student)
export const submitQuiz = async (req, res) => {
  try {
    const { answers, timeTakenSeconds, classroomId } = req.body; // answers: [{ questionIndex, selectedOptionIndex }]
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz paper not found' });

    const isEnrolled = await verifyStudentEnrollment(req.user, quiz.classroomId);
    if (!isEnrolled) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You must be enrolled in the classroom to submit this quiz.',
      });
    }

    const maxAttempts = getMaxAttempts(quiz);
    const existingAttempts = await getStudentQuizAttempts(quiz._id, req.user._id);
    const attemptsUsed = existingAttempts.length;

    if (req.user?.role === 'student' && attemptsUsed >= maxAttempts) {
      return res.status(403).json({
        success: false,
        message: `Attempt limit reached. You have already used all ${maxAttempts} allowed attempt(s) for this quiz.`,
        resultId: existingAttempts[0]?._id || null,
        attemptsUsed,
        maxAttempts,
        remainingAttempts: 0,
      });
    }

    // BACKEND EVALUATION OF ANSWERS
    let correctCount = 0;
    const totalQuestions = quiz.questions.length;
    const totalMarks = totalQuestions;

    const answerResults = quiz.questions.map((q, idx) => {
      const userAns = Array.isArray(answers)
        ? answers.find((a) => a.questionIndex === idx || (a.questionId && String(a.questionId) === String(q._id)))
        : null;
      const selectedOptionIndex =
        userAns !== null && userAns !== undefined && userAns.selectedOptionIndex !== undefined
          ? Number(userAns.selectedOptionIndex)
          : -1;

      const isCorrect = selectedOptionIndex >= 0 && selectedOptionIndex === q.correctOptionIndex;
      if (isCorrect) correctCount++;

      const selectedOption =
        selectedOptionIndex >= 0 && q.options[selectedOptionIndex]
          ? q.options[selectedOptionIndex]
          : 'Unanswered';

      return {
        questionIndex: idx,
        questionId: String(q._id || idx),
        questionText: q.questionText,
        options: q.options,
        selectedOption,
        selectedOptionIndex,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        points: isCorrect ? 1 : 0,
        explanation: q.explanation || '',
      };
    });

    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const secs = Number(timeTakenSeconds) || 0;
    const timeTaken = formatTimeTaken(secs);
    const attemptNumber = attemptsUsed + 1;

    const result = await QuizResult.create({
      quiz: quiz._id,
      quizId: quiz._id,
      student: req.user._id,
      studentId: req.user._id,
      classroomId: classroomId || quiz.classroomId || null,
      attemptNumber,
      score: correctCount,
      totalMarks,
      totalQuestions,
      percentage,
      timeTakenSeconds: secs,
      timeTaken,
      answers: answerResults,
      submittedAt: new Date(),
    });

    quiz.totalAttempts += 1;
    await quiz.save();

    // Award XP
    let xpEarned = 20; // base completion XP
    if (percentage >= 80) xpEarned += 30; // High score bonus
    if (percentage === 100) xpEarned += 20; // Perfect score bonus

    try {
      await awardXP(req.user._id, xpEarned, 'quiz_complete', `Completed quiz "${quiz.title}" with score ${percentage}%`);
    } catch (e) {
      console.error('Error awarding XP:', e);
    }

    // Trigger Notification for Student: Quiz Result Available
    try {
      await createNotification({
        userId: req.user._id,
        type: 'QUIZ_RESULT',
        title: '📊 Quiz Result Available',
        message: `Your result for "${quiz.title}" (Attempt #${attemptNumber}) is ready. Score: ${percentage}% (${correctCount}/${totalQuestions})`,
        relatedId: result._id,
        relatedModel: 'QuizResult',
        link: `/quizzes/${quiz._id}/result`,
        sender: quiz.creator,
        req,
      });
    } catch (notifErr) {
      console.error('Error sending quiz result notification:', notifErr);
    }

    // Trigger Notification for Teacher: Student Submits Quiz
    try {
      const teacherId = quiz.creator;
      if (teacherId && String(teacherId) !== String(req.user._id)) {
        await createNotification({
          userId: teacherId,
          type: 'QUIZ_SUBMITTED',
          title: '📥 Student Quiz Submission',
          message: `${req.user.name || 'A student'} submitted quiz "${quiz.title}" (Attempt #${attemptNumber}) with score ${percentage}%`,
          relatedId: quiz._id,
          relatedModel: 'Quiz',
          link: `/quizzes/${quiz._id}/analytics`,
          sender: req.user._id,
          req,
        });
      }
    } catch (teacherNotifErr) {
      console.error('Error sending teacher quiz submission notification:', teacherNotifErr);
    }

    const newAttemptsUsed = attemptNumber;
    const remainingAttempts = Math.max(0, maxAttempts - newAttemptsUsed);
    const updatedAttempts = [result, ...existingAttempts];

    return res.json({
      success: true,
      resultId: result._id,
      quizId: quiz._id,
      quizTitle: quiz.title,
      attemptNumber,
      attemptsUsed: newAttemptsUsed,
      maxAttempts,
      remainingAttempts,
      attempts: summarizeAttempts(updatedAttempts),
      score: correctCount,
      totalMarks,
      totalQuestions,
      percentage,
      timeTaken,
      timeTakenSeconds: secs,
      submittedAt: result.submittedAt,
      xpEarned,
      details: answerResults,
    });
  } catch (error) {
    console.error('Error evaluating quiz submission:', error);
    return res.status(500).json({ success: false, message: 'Failed to evaluate quiz submission', error: error.message });
  }
};

// @desc    Get quiz result details by quiz ID for logged in student
// @route   GET /api/quizzes/:id/result
// @access  Private (Student)
export const getQuizResultById = async (req, res) => {
  try {
    const quizId = req.params.id;
    const requestedResultId = req.query.resultId;

    const filter = {
      $and: [
        requestedResultId && mongoose.Types.ObjectId.isValid(requestedResultId)
          ? { _id: requestedResultId }
          : { $or: [{ quiz: quizId }, { quizId: quizId }, { _id: quizId }] },
        { $or: [{ student: req.user._id }, { studentId: req.user._id }] },
      ],
    };

    const result = await QuizResult.findOne(filter)
      .populate('quiz', 'title description difficulty durationMinutes maxAttempts questions subject')
      .populate({ path: 'quiz', populate: { path: 'subject', select: 'name code' } })
      .populate('student', 'name email avatar')
      .sort({ createdAt: -1 });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Quiz result not found. You must attempt the quiz first to view answers.' });
    }

    const resolvedQuizId = result.quiz?._id || result.quizId;
    const allAttempts = await getStudentQuizAttempts(resolvedQuizId, req.user._id);
    const maxAttempts = getMaxAttempts(result.quiz);
    const attemptsUsed = allAttempts.length;
    const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);

    return res.json({
      success: true,
      resultId: result._id,
      quizId: resolvedQuizId,
      quizTitle: result.quiz?.title || 'Quiz Assessment',
      attemptNumber: result.attemptNumber || 1,
      attemptsUsed,
      maxAttempts,
      remainingAttempts,
      attempts: summarizeAttempts(allAttempts),
      score: result.score,
      totalMarks: result.totalMarks || result.totalQuestions,
      totalQuestions: result.totalQuestions,
      percentage: result.percentage,
      timeTaken: result.timeTaken || formatTimeTaken(result.timeTakenSeconds),
      timeTakenSeconds: result.timeTakenSeconds,
      submittedAt: result.submittedAt || result.createdAt,
      answers: result.answers,
      details: result.answers,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch quiz result', error: error.message });
  }
};

// @desc    Get my quiz results history
// @route   GET /api/student/quiz-results or GET /api/quizzes/results/my
// @access  Private (Student)
export const getMyQuizResults = async (req, res) => {
  try {
    const results = await QuizResult.find({
      $or: [{ student: req.user._id }, { studentId: req.user._id }],
    })
      .populate({
        path: 'quiz',
        select: 'title difficulty subject durationMinutes',
        populate: { path: 'subject', select: 'name code' },
      })
      .sort({ createdAt: -1 });

    return res.json(results);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch quiz results', error: error.message });
  }
};

// @desc    Get teacher quiz results & analytics for classroom
// @route   GET /api/quizzes/:id/teacher-results or GET /api/quizzes/:id/analytics
// @access  Private (Teacher owner or Admin)
export const getTeacherQuizAnalytics = async (req, res) => {
  try {
    const quizId = req.params.id;
    const { classroomId } = req.query;

    const quiz = await Quiz.findById(quizId)
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name email');

    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // Verify teacher authorization (Teacher must be creator or owner of the classroom)
    if (req.user.role === 'teacher') {
      const isCreator = String(quiz.creator?._id || quiz.creator) === String(req.user._id);
      let isClassTeacher = false;

      const targetClassId = classroomId || quiz.classroomId?._id || quiz.classroomId;
      if (targetClassId) {
        const cls = await Classroom.findById(targetClassId);
        if (cls && String(cls.teacherId) === String(req.user._id)) {
          isClassTeacher = true;
        }
      }

      if (!isCreator && !isClassTeacher) {
        const teacherClasses = await Classroom.find({ teacherId: req.user._id }).select('_id');
        const classIdStrings = teacherClasses.map((c) => String(c._id));
        if (quiz.classroomId && classIdStrings.includes(String(quiz.classroomId?._id || quiz.classroomId))) {
          isClassTeacher = true;
        }
      }

      if (!isCreator && !isClassTeacher) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only view quiz results and analytics for your own classroom quizzes.',
        });
      }
    }

    // Fetch quiz results with full answers array populated
    const results = await QuizResult.find({
      $or: [{ quiz: quizId }, { quizId: quizId }],
    })
      .populate('student', 'name email avatar')
      .sort({ createdAt: -1 });

    // Classroom info for submission percentage
    let totalEnrolled = results.length;
    const targetClassId = classroomId || quiz.classroomId?._id || quiz.classroomId;
    if (targetClassId) {
      const cls = await Classroom.findById(targetClassId);
      if (cls && Array.isArray(cls.students)) {
        totalEnrolled = cls.students.length || results.length;
      }
    }

    const totalQuestions = quiz.questions.length || 1;
    const submissionsCount = results.length;
    const submissionPercentage = totalEnrolled > 0
      ? Math.round((submissionsCount / Math.max(totalEnrolled, submissionsCount)) * 100)
      : 0;

    const scores = results.map((r) => r.score);
    const percentages = results.map((r) => r.percentage);

    const highestScore = results.length > 0 ? Math.max(...scores) : 0;
    const lowestScore = results.length > 0 ? Math.min(...scores) : 0;
    const averageScoreNum = results.length > 0 ? scores.reduce((a, b) => a + b, 0) / results.length : 0;
    const averageScore = Number(averageScoreNum.toFixed(1));
    const averagePercentage = results.length > 0 ? Math.round(percentages.reduce((a, b) => a + b, 0) / results.length) : 0;

    const passCount = results.filter((r) => r.percentage >= 50).length;
    const passPercentage = results.length > 0 ? Math.round((passCount / results.length) * 100) : 0;
    const failCount = submissionsCount - passCount;

    // Time statistics
    const validTimes = results.map((r) => r.timeTakenSeconds || 0).filter((t) => t > 0);
    const averageTimeSeconds = validTimes.length > 0
      ? Math.round(validTimes.reduce((a, b) => a + b, 0) / validTimes.length)
      : 0;
    const fastestTimeSeconds = validTimes.length > 0 ? Math.min(...validTimes) : 0;
    const slowestTimeSeconds = validTimes.length > 0 ? Math.max(...validTimes) : 0;

    // Score distribution bins for Recharts
    const scoreBins = [
      { range: '0-49%', label: 'Below 50% (Needs Support)', count: 0 },
      { range: '50-69%', label: '50-69% (Pass / Average)', count: 0 },
      { range: '70-89%', label: '70-89% (Proficient)', count: 0 },
      { range: '90-100%', label: '90-100% (Mastery)', count: 0 },
    ];

    results.forEach((r) => {
      const pct = r.percentage;
      if (pct < 50) scoreBins[0].count++;
      else if (pct < 70) scoreBins[1].count++;
      else if (pct < 90) scoreBins[2].count++;
      else scoreBins[3].count++;
    });

    // Student performance comparison list for Recharts
    const studentPerformance = results.map((r) => ({
      name: r.student?.name || 'Student',
      score: r.score,
      percentage: r.percentage,
      totalMarks: r.totalMarks || totalQuestions,
    }));

    // QUESTION-BY-QUESTION ITEM ANALYSIS
    const questionAnalysis = quiz.questions.map((q, idx) => {
      const qIdStr = String(q._id || idx);
      let totalAttempts = 0;
      let correctAttempts = 0;
      let unansweredCount = 0;

      // Option distribution counter
      const optionCounts = (q.options || []).map((opt, oIdx) => ({
        optionIndex: oIdx,
        optionText: opt,
        count: 0,
        percentage: 0,
        isCorrect: oIdx === q.correctOptionIndex,
      }));

      results.forEach((r) => {
        const ans = Array.isArray(r.answers)
          ? r.answers.find(
              (a) => a.questionIndex === idx || (a.questionId && String(a.questionId) === qIdStr)
            )
          : null;

        if (!ans || ans.selectedOptionIndex === undefined || ans.selectedOptionIndex === -1) {
          unansweredCount++;
        } else {
          totalAttempts++;
          const selIdx = Number(ans.selectedOptionIndex);
          if (optionCounts[selIdx]) {
            optionCounts[selIdx].count++;
          }
          if (selIdx === q.correctOptionIndex || ans.isCorrect) {
            correctAttempts++;
          }
        }
      });

      // Compute percentages for each option
      optionCounts.forEach((opt) => {
        opt.percentage = totalAttempts > 0 ? Math.round((opt.count / totalAttempts) * 100) : 0;
      });

      const accuracy = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

      let difficultyLevel = 'Moderate';
      if (accuracy >= 75) difficultyLevel = 'Easy';
      else if (accuracy < 50) difficultyLevel = 'Challenging';

      return {
        questionNumber: idx + 1,
        questionIndex: idx,
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        correctOptionText: q.options[q.correctOptionIndex] || '',
        explanation: q.explanation || '',
        totalAttempts,
        correctAttempts,
        incorrectAttempts: totalAttempts - correctAttempts,
        unansweredCount,
        accuracy,
        difficultyLevel,
        isChallenging: accuracy < 50,
        optionDistribution: optionCounts,
      };
    });

    // Key Highlights: Toughest & Easiest Questions
    let easiestQuestion = null;
    let toughestQuestion = null;
    if (questionAnalysis.length > 0 && submissionsCount > 0) {
      const sortedByAccuracy = [...questionAnalysis].sort((a, b) => b.accuracy - a.accuracy);
      easiestQuestion = sortedByAccuracy[0];
      toughestQuestion = sortedByAccuracy[sortedByAccuracy.length - 1];
    }

    // Formatted student results table including their full answers array
    const studentResultsTable = results.map((r) => ({
      resultId: r._id,
      attemptNumber: r.attemptNumber || 1,
      studentId: r.student?._id || r.studentId,
      studentName: r.student?.name || 'Student',
      studentEmail: r.student?.email || '',
      studentAvatar: r.student?.avatar || '',
      score: r.score,
      totalMarks: r.totalMarks || totalQuestions,
      percentage: r.percentage,
      submissionTime: r.submittedAt || r.createdAt,
      timeTaken: r.timeTaken || formatTimeTaken(r.timeTakenSeconds),
      timeTakenSeconds: r.timeTakenSeconds || 0,
      status: r.percentage >= 50 ? 'Passed' : 'Failed',
      answers: r.answers || [],
    }));

    return res.json({
      success: true,
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        subject: quiz.subject,
        classroomId: quiz.classroomId,
        difficulty: quiz.difficulty,
        durationMinutes: quiz.durationMinutes,
        maxAttempts: getMaxAttempts(quiz),
        totalQuestions,
        createdAt: quiz.createdAt,
      },
      analytics: {
        averageScore,
        highestScore,
        lowestScore,
        submissionsCount,
        totalEnrolled,
        submissionPercentage,
        passPercentage,
        averagePercentage,
        passCount,
        failCount,
        timeStats: {
          averageTimeSeconds,
          averageTimeFormatted: formatTimeTaken(averageTimeSeconds),
          fastestTimeFormatted: formatTimeTaken(fastestTimeSeconds),
          slowestTimeFormatted: formatTimeTaken(slowestTimeSeconds),
        },
        easiestQuestion,
        toughestQuestion,
        questionAnalysis,
        scoreDistribution: scoreBins,
        studentPerformance,
      },
      studentResults: studentResultsTable,
    });
  } catch (error) {
    console.error('Error fetching teacher quiz analytics:', error);
    return res.status(500).json({ success: false, message: 'Failed to load teacher analytics', error: error.message });
  }
};

// @desc    Get classroom quizzes
// @route   GET /api/classes/:classId/quizzes
// @access  Private (Teacher owner or enrolled student)
export const getClassQuizzes = async (req, res) => {
  try {
    const classId = req.params.classId || req.params.id;
    const classroom = await Classroom.findById(classId);
    if (!classroom) {
      return res.status(404).json({ success: false, message: 'Classroom not found' });
    }

    if (req.user.role === 'teacher') {
      if (String(classroom.teacherId) !== String(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'You do not own this classroom' });
      }
    } else if (req.user.role === 'student') {
      const isEnrolled = await verifyStudentEnrollment(req.user, classId);
      if (!isEnrolled) {
        return res.status(403).json({ success: false, message: 'You are not enrolled in this classroom' });
      }
    }

    const quizzes = await Quiz.find({ classroomId: classId }).sort({ createdAt: -1 });
    const enriched = await enrichQuizzesForUser(quizzes, req.user);
    return res.json(enriched);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch class quizzes', error: error.message });
  }
};

// @desc    Delete quiz paper
// @route   DELETE /api/quizzes/:id or DELETE /api/classes/:classId/quizzes/:quizId
// @access  Private (Teacher owner)
export const deleteQuiz = async (req, res) => {
  try {
    const quizId = req.params.quizId || req.params.id;
    const quiz = await Quiz.findById(quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    if (req.user.role === 'teacher') {
      const isCreator = String(quiz.creator) === String(req.user._id);
      let isClassOwner = false;
      if (quiz.classroomId) {
        const cls = await Classroom.findById(quiz.classroomId);
        if (cls && String(cls.teacherId) === String(req.user._id)) {
          isClassOwner = true;
        }
      }
      if (!isCreator && !isClassOwner && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. You can only delete your own quizzes.' });
      }
    }

    await QuizResult.deleteMany({ $or: [{ quiz: quizId }, { quizId }] });
    await quiz.deleteOne();

    return res.json({ success: true, message: 'Quiz deleted successfully', _id: quizId });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to delete quiz', error: error.message });
  }
};

