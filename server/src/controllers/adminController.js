import User from '../models/User.js';
import Resource from '../models/Resource.js';
import Question from '../models/Question.js';
import Quiz from '../models/Quiz.js';
import Report from '../models/Report.js';
import Subject from '../models/Subject.js';

export const getAdminStats = async (req, res) => {
  const totalUsers = await User.countDocuments();
  const activeUsers = await User.countDocuments({ status: 'active' });
  const totalResources = await Resource.countDocuments({ status: 'active' });
  const totalQuestions = await Question.countDocuments({ status: 'active' });
  const totalQuizzes = await Quiz.countDocuments();
  const pendingReports = await Report.countDocuments({ status: 'pending' });

  // Signup analytics
  const recentUsers = await User.find()
    .select('name email role status totalXP createdAt')
    .sort({ createdAt: -1 })
    .limit(10);

  res.json({
    kpis: {
      totalUsers,
      activeUsers,
      totalResources,
      totalQuestions,
      totalQuizzes,
      pendingReports,
    },
    recentUsers,
  });
};

export const getUsers = async (req, res) => {
  const { search, role, status } = req.query;
  let query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  if (role) query.role = role;
  if (status) query.status = status;

  const users = await User.find(query).select('-password').sort({ createdAt: -1 });
  res.json(users);
};

export const toggleUserStatus = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  if (user._id.toString() === req.user._id.toString()) {
    return res.status(400).json({ message: 'You cannot disable your own admin account' });
  }

  user.status = user.status === 'active' ? 'disabled' : 'active';
  await user.save();

  res.json({ _id: user._id, status: user.status, message: `User status changed to ${user.status}` });
};

export const getReports = async (req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'name email avatar')
    .sort({ status: 1, createdAt: -1 });

  res.json(reports);
};

export const resolveReport = async (req, res) => {
  const { action } = req.body; // 'delete_content', 'dismiss'
  const report = await Report.findById(req.params.id);

  if (!report) return res.status(404).json({ message: 'Report item not found' });

  if (action === 'delete_content') {
    if (report.contentType === 'Resource') {
      await Resource.findByIdAndUpdate(report.contentId, { status: 'removed' });
    } else if (report.contentType === 'Question') {
      await Question.findByIdAndUpdate(report.contentId, { status: 'removed' });
    }
    report.status = 'resolved';
  } else if (action === 'dismiss') {
    report.status = 'dismissed';
  }

  await report.save();
  res.json({ message: `Report ${action} processed successfully`, report });
};
