import Classroom from '../models/Classroom.js';
import Enrollment from '../models/Enrollment.js';
import Resource from '../models/Resource.js';
import Quiz from '../models/Quiz.js';
import QuizResult from '../models/QuizResult.js';
import Announcement from '../models/Announcement.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

// Helper to safely extract string IDs
const getIdStr = (idOrDoc) => {
  if (!idOrDoc) return '';
  if (typeof idOrDoc === 'string') return idOrDoc;
  if (idOrDoc._id) return idOrDoc._id.toString();
  if (typeof idOrDoc.toString === 'function') return idOrDoc.toString();
  return String(idOrDoc);
};

// @desc    Get teacher classrooms
// @route   GET /api/teacher/classes
// @access  Private (Teacher only)
export const getTeacherClasses = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id })
      .populate('teacherId', 'name email avatar')
      .populate('students', 'name email avatar')
      .sort({ createdAt: -1 });

    return res.json(classrooms);
  } catch (error) {
    console.error('Error fetching teacher classes:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch classes', error: error.message });
  }
};

// @desc    Get all students enrolled across teacher's classrooms
// @route   GET /api/teacher/students
// @access  Private (Teacher only)
export const getTeacherStudents = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id })
      .populate('students', 'name email avatar createdAt');

    const classIds = classrooms.map((c) => c._id);
    const enrollments = await Enrollment.find({ classroomId: { $in: classIds }, status: 'active' });
    const quizResults = await QuizResult.find({ classroomId: { $in: classIds } });

    const enrollMap = new Map();
    enrollments.forEach((e) => {
      const key = `${e.classroomId}_${e.studentId}`;
      enrollMap.set(key, e.createdAt || e.joinedAt);
    });

    const studentAvgMap = new Map();
    const studentCountMap = new Map();

    quizResults.forEach((r) => {
      const sId = getIdStr(r.student || r.studentId);
      const currentSum = studentAvgMap.get(sId) || 0;
      const currentCount = studentCountMap.get(sId) || 0;
      studentAvgMap.set(sId, currentSum + (r.percentage || 0));
      studentCountMap.set(sId, currentCount + 1);
    });

    const studentRoster = [];
    const seenMap = new Set();

    classrooms.forEach((cls) => {
      cls.students.forEach((st) => {
        const sId = getIdStr(st._id);
        const uniqueKey = `${cls._id}_${sId}`;

        if (!seenMap.has(uniqueKey)) {
          seenMap.add(uniqueKey);

          const joinDate = enrollMap.get(`${cls._id}_${sId}`) || st.createdAt || cls.createdAt;
          const totalPct = studentAvgMap.get(sId);
          const count = studentCountMap.get(sId);
          const quizAverage = count ? Math.round(totalPct / count) : 0;

          studentRoster.push({
            studentId: st._id,
            name: st.name,
            email: st.email,
            avatar: st.avatar,
            classroomId: cls._id,
            className: cls.title,
            subject: cls.subject,
            section: cls.section,
            joinDate,
            quizAverage,
            status: 'Active',
          });
        }
      });
    });

    return res.json(studentRoster);
  } catch (error) {
    console.error('Error fetching teacher students:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch students roster', error: error.message });
  }
};

// @desc    Get teacher study resources
// @route   GET /api/teacher/resources
// @access  Private (Teacher only)
export const getTeacherResources = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id }).select('_id');
    const classIds = classrooms.map((c) => c._id);

    const resources = await Resource.find({
      $or: [{ uploadedBy: req.user._id }, { uploader: req.user._id }, { classroomId: { $in: classIds } }],
      status: { $ne: 'removed' },
    })
      .populate('uploadedBy', 'name email avatar')
      .populate('classroomId', 'title subject code section')
      .sort({ createdAt: -1 });

    return res.json(resources);
  } catch (error) {
    console.error('Error fetching teacher resources:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch resources', error: error.message });
  }
};

// @desc    Get teacher quizzes
// @route   GET /api/teacher/quizzes
// @access  Private (Teacher only)
export const getTeacherQuizzes = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id }).select('_id');
    const classIds = classrooms.map((c) => c._id);

    const quizzes = await Quiz.find({
      $or: [{ creator: req.user._id }, { classroomId: { $in: classIds } }],
    })
      .populate('subject', 'name code')
      .populate('classroomId', 'title subject section')
      .populate('creator', 'name email avatar')
      .sort({ createdAt: -1 });

    // Attach submission counts to each quiz
    const quizIds = quizzes.map((q) => q._id);
    const results = await QuizResult.find({ quizId: { $in: quizIds } });

    const submissionCountMap = new Map();
    results.forEach((r) => {
      const qId = getIdStr(r.quizId || r.quiz);
      submissionCountMap.set(qId, (submissionCountMap.get(qId) || 0) + 1);
    });

    const enrichedQuizzes = quizzes.map((q) => {
      const qObj = q.toObject();
      qObj.submissionCount = submissionCountMap.get(getIdStr(q._id)) || 0;
      return qObj;
    });

    return res.json(enrichedQuizzes);
  } catch (error) {
    console.error('Error fetching teacher quizzes:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch quizzes', error: error.message });
  }
};

// @desc    Get teacher announcements
// @route   GET /api/teacher/announcements
// @access  Private (Teacher only)
export const getTeacherAnnouncements = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id }).select('_id');
    const classIds = classrooms.map((c) => c._id);

    const announcements = await Announcement.find({
      $or: [{ teacherId: req.user._id }, { classroomId: { $in: classIds } }],
    })
      .populate('teacherId', 'name email avatar')
      .populate('classroomId', 'title subject code section')
      .sort({ createdAt: -1 });

    return res.json(announcements);
  } catch (error) {
    console.error('Error fetching teacher announcements:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch announcements', error: error.message });
  }
};

// @desc    Get real database-driven analytics for teacher
// @route   GET /api/teacher/analytics
// @access  Private (Teacher only)
export const getTeacherAnalytics = async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacherId: req.user._id })
      .populate('students', 'name email avatar');

    const classIds = classrooms.map((c) => c._id);
    const resources = await Resource.find({ classroomId: { $in: classIds }, status: { $ne: 'removed' } });
    
    // Find quizzes created by this teacher or attached to teacher's classrooms
    const quizzes = await Quiz.find({
      $or: [{ creator: req.user._id }, { classroomId: { $in: classIds } }],
    })
      .populate('classroomId', 'title subject section')
      .populate('subject', 'name code')
      .sort({ createdAt: -1 });

    const quizIds = quizzes.map((q) => q._id);
    
    // Find all results for these classrooms or quizzes
    const quizResults = await QuizResult.find({
      $or: [
        { classroomId: { $in: classIds } },
        { quiz: { $in: quizIds } },
        { quizId: { $in: quizIds } },
      ],
    })
      .populate('student', 'name email avatar')
      .populate('quiz', 'title')
      .sort({ createdAt: -1 });

    // Summary metrics
    const totalClasses = classrooms.length;
    const totalStudents = classrooms.reduce((sum, c) => sum + (c.students?.length || 0), 0);
    const totalResources = resources.length;
    const totalQuizzes = quizzes.length;
    const totalSubmissions = quizResults.length;

    const overallAverageScore = totalSubmissions > 0
      ? Math.round(quizResults.reduce((sum, r) => sum + (r.percentage || 0), 0) / totalSubmissions)
      : 0;

    const passedSubmissions = quizResults.filter((r) => (r.percentage || 0) >= 50).length;
    const overallPassRate = totalSubmissions > 0
      ? Math.round((passedSubmissions / totalSubmissions) * 100)
      : 0;

    // Per-class enrollment & metrics
    const classAnalytics = classrooms.map((cls) => {
      const studentCount = cls.students?.length || 0;
      const resCount = resources.filter((r) => getIdStr(r.classroomId) === getIdStr(cls._id)).length;
      const quizCount = quizzes.filter((q) => getIdStr(q.classroomId) === getIdStr(cls._id)).length;

      const clsResults = quizResults.filter((r) => getIdStr(r.classroomId) === getIdStr(cls._id));
      const avgScore = clsResults.length > 0
        ? Math.round(clsResults.reduce((acc, r) => acc + (r.percentage || 0), 0) / clsResults.length)
        : 0;

      const clsPassed = clsResults.filter((r) => (r.percentage || 0) >= 50).length;
      const passRate = clsResults.length > 0 ? Math.round((clsPassed / clsResults.length) * 100) : 0;

      return {
        classId: cls._id,
        className: cls.title,
        subject: cls.subject,
        section: cls.section,
        students: studentCount,
        resources: resCount,
        quizzes: quizCount,
        avgScorePct: avgScore,
        passRate,
        submissionsCount: clsResults.length,
      };
    });

    // Score distribution bins for Recharts
    const scoreDistribution = [
      { range: '0-49%', label: 'Below 50% (Needs Support)', count: 0 },
      { range: '50-69%', label: '50-69% (Pass / Average)', count: 0 },
      { range: '70-89%', label: '70-89% (Proficient)', count: 0 },
      { range: '90-100%', label: '90-100% (Mastery)', count: 0 },
    ];

    quizResults.forEach((r) => {
      const pct = r.percentage || 0;
      if (pct < 50) scoreDistribution[0].count++;
      else if (pct < 70) scoreDistribution[1].count++;
      else if (pct < 90) scoreDistribution[2].count++;
      else scoreDistribution[3].count++;
    });

    // Detailed Quiz Performance Overview
    const quizOverview = quizzes.map((qz) => {
      const qResults = quizResults.filter(
        (r) => getIdStr(r.quiz || r.quizId) === getIdStr(qz._id)
      );

      const qSubmissions = qResults.length;
      const scores = qResults.map((r) => r.percentage || 0);
      const avgScore = qSubmissions > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / qSubmissions)
        : 0;
      const passed = qResults.filter((r) => (r.percentage || 0) >= 50).length;
      const passRate = qSubmissions > 0 ? Math.round((passed / qSubmissions) * 100) : 0;
      const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
      const lowestScore = scores.length > 0 ? Math.min(...scores) : 0;

      return {
        _id: qz._id,
        title: qz.title,
        className: qz.classroomId?.title || 'General Classroom',
        classroomId: qz.classroomId?._id || qz.classroomId,
        subject: qz.subject?.name || qz.subjectName || 'General',
        difficulty: qz.difficulty || 'medium',
        durationMinutes: qz.durationMinutes,
        totalQuestions: qz.questions?.length || 0,
        submissionsCount: qSubmissions,
        avgScorePct: avgScore,
        passRate,
        highestScore,
        lowestScore,
        createdAt: qz.createdAt,
      };
    });

    // Student Performance Aggregation across all quizzes
    const studentAggMap = new Map();
    quizResults.forEach((r) => {
      const st = r.student;
      if (!st) return;
      const sId = getIdStr(st._id || r.studentId);
      if (!studentAggMap.has(sId)) {
        studentAggMap.set(sId, {
          studentId: sId,
          name: st.name || 'Student',
          email: st.email || '',
          avatar: st.avatar || '',
          totalPercentage: 0,
          attempts: 0,
          passedCount: 0,
          failedCount: 0,
          classNames: new Set(),
        });
      }
      const entry = studentAggMap.get(sId);
      entry.totalPercentage += r.percentage || 0;
      entry.attempts += 1;
      if ((r.percentage || 0) >= 50) entry.passedCount += 1;
      else entry.failedCount += 1;

      // Find classroom title if present
      if (r.classroomId) {
        const cls = classrooms.find((c) => getIdStr(c._id) === getIdStr(r.classroomId));
        if (cls) entry.classNames.add(cls.title);
      }
    });

    const studentList = Array.from(studentAggMap.values()).map((s) => ({
      ...s,
      averageScore: Math.round(s.totalPercentage / (s.attempts || 1)),
      classrooms: Array.from(s.classNames).join(', ') || 'Enrolled Class',
    }));

    // Top 5 Performing Students
    const topStudents = [...studentList]
      .sort((a, b) => b.averageScore - a.averageScore || b.attempts - a.attempts)
      .slice(0, 8);

    // At-Risk Students (Average score < 50% or failed attempts)
    const atRiskStudents = studentList
      .filter((s) => s.averageScore < 50 || s.failedCount > 0)
      .sort((a, b) => a.averageScore - b.averageScore || b.failedCount - a.failedCount)
      .slice(0, 8);

    // Difficulty Breakdown
    const difficultyMap = { easy: { total: 0, count: 0 }, medium: { total: 0, count: 0 }, hard: { total: 0, count: 0 } };
    quizOverview.forEach((q) => {
      const diff = (q.difficulty || 'medium').toLowerCase();
      if (difficultyMap[diff] && q.submissionsCount > 0) {
        difficultyMap[diff].total += q.avgScorePct;
        difficultyMap[diff].count += 1;
      }
    });

    const difficultyBreakdown = [
      {
        difficulty: 'Easy',
        avgScore: difficultyMap.easy.count > 0 ? Math.round(difficultyMap.easy.total / difficultyMap.easy.count) : 0,
        quizzesCount: quizzes.filter((q) => (q.difficulty || '').toLowerCase() === 'easy').length,
      },
      {
        difficulty: 'Medium',
        avgScore: difficultyMap.medium.count > 0 ? Math.round(difficultyMap.medium.total / difficultyMap.medium.count) : 0,
        quizzesCount: quizzes.filter((q) => (q.difficulty || 'medium').toLowerCase() === 'medium').length,
      },
      {
        difficulty: 'Hard',
        avgScore: difficultyMap.hard.count > 0 ? Math.round(difficultyMap.hard.total / difficultyMap.hard.count) : 0,
        quizzesCount: quizzes.filter((q) => (q.difficulty || '').toLowerCase() === 'hard').length,
      },
    ];

    // Recent Submissions Feed (Latest 8 submissions)
    const recentSubmissions = quizResults.slice(0, 8).map((r) => ({
      _id: r._id,
      studentName: r.student?.name || 'Student',
      studentEmail: r.student?.email || '',
      studentAvatar: r.student?.avatar || '',
      quizTitle: r.quiz?.title || 'Classroom Quiz',
      quizId: r.quiz?._id || r.quizId,
      score: r.score,
      totalMarks: r.totalMarks,
      percentage: r.percentage,
      timeTaken: r.timeTaken,
      status: (r.percentage || 0) >= 50 ? 'Passed' : 'Failed',
      submittedAt: r.submittedAt || r.createdAt,
    }));

    return res.json({
      summary: {
        totalClasses,
        totalStudents,
        totalResources,
        totalQuizzes,
        totalSubmissions,
        overallAverageScore,
        overallPassRate,
      },
      classAnalytics,
      scoreDistribution,
      quizOverview,
      topStudents,
      atRiskStudents,
      difficultyBreakdown,
      recentSubmissions,
    });
  } catch (error) {
    console.error('Error fetching teacher analytics:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch analytics data', error: error.message });
  }
};

// @desc    Get teacher notifications
// @route   GET /api/teacher/notifications
// @access  Private (Teacher only)
export const getTeacherNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('sender', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

    return res.json({ notifications, unreadCount });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message });
  }
};

// @desc    Get teacher profile
// @route   GET /api/teacher/profile
// @access  Private (Teacher only)
export const getTeacherProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch profile', error: error.message });
  }
};

// @desc    Update teacher profile (Name, Department, Designation, Bio, Avatar)
// @route   PATCH /api/teacher/profile
// @access  Private (Teacher only)
export const updateTeacherProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const { name, avatar, bio, department, designation } = req.body;

    if (name) user.name = name.trim();
    if (avatar) user.avatar = avatar;
    if (bio !== undefined) user.bio = bio;
    if (department !== undefined) user.department = department;
    if (designation !== undefined) user.designation = designation;

    await user.save();

    const updatedUser = await User.findById(user._id).select('-password');
    return res.json(updatedUser);
  } catch (error) {
    console.error('Error updating teacher profile:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile', error: error.message });
  }
};
