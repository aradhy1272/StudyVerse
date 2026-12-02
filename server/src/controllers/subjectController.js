import Subject from '../models/Subject.js';
import Resource from '../models/Resource.js';
import Question from '../models/Question.js';
import Quiz from '../models/Quiz.js';
import FlashcardDeck from '../models/FlashcardDeck.js';
import User from '../models/User.js';

export const getSubjects = async (req, res) => {
  const { search, category } = req.query;
  let query = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  if (category && category !== 'All') {
    query.category = category;
  }

  const subjects = await Subject.find(query).sort({ followerCount: -1 });
  res.json(subjects);
};

export const getSubjectById = async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    return res.status(404).json({ message: 'Subject not found' });
  }

  const resources = await Resource.find({ subject: subject._id, status: 'active' })
    .populate('uploader', 'name avatar')
    .sort({ createdAt: -1 });

  const questions = await Question.find({ subject: subject._id, status: 'active' })
    .populate('author', 'name avatar')
    .sort({ createdAt: -1 });

  const quizzesRaw = await Quiz.find({ subject: subject._id }).sort({ createdAt: -1 });
  const quizzes =
    req.user?.role === 'student'
      ? quizzesRaw.map((q) => {
          const obj = q.toObject();
          obj.maxAttempts = Math.max(1, Number(obj.maxAttempts) || 1);
          obj.questions = (obj.questions || []).map((qn, idx) => ({
            _id: qn._id,
            questionIndex: idx,
            questionText: qn.questionText,
            options: qn.options,
          }));
          return obj;
        })
      : quizzesRaw;

  const flashcardDecks = await FlashcardDeck.find({ subject: subject._id })
    .populate('creator', 'name avatar')
    .sort({ createdAt: -1 });

  res.json({
    subject,
    resources,
    questions,
    quizzes,
    flashcardDecks,
  });
};

export const createSubject = async (req, res) => {
  const { name, code, description, category, icon, topics } = req.body;

  if (!name || !code || !description) {
    return res.status(400).json({ message: 'Name, code, and description are required' });
  }

  const existing = await Subject.findOne({ $or: [{ name }, { code }] });
  if (existing) {
    return res.status(400).json({ message: 'Subject with this name or code already exists' });
  }

  const subject = await Subject.create({
    name,
    code,
    description,
    category: category || 'Computer Science',
    icon: icon || 'BookOpen',
    topics: topics || [],
  });

  res.status(201).json(subject);
};

export const followSubject = async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  const user = await User.findById(req.user._id);

  if (!subject || !user) {
    return res.status(404).json({ message: 'Subject or user not found' });
  }

  const isFollowing = user.followedSubjects.includes(subject._id);

  if (isFollowing) {
    user.followedSubjects = user.followedSubjects.filter(
      (id) => id.toString() !== subject._id.toString()
    );
    subject.followerCount = Math.max(0, subject.followerCount - 1);
  } else {
    user.followedSubjects.push(subject._id);
    subject.followerCount += 1;
  }

  await user.save();
  await subject.save();

  res.json({
    isFollowing: !isFollowing,
    followerCount: subject.followerCount,
    followedSubjects: user.followedSubjects,
  });
};
