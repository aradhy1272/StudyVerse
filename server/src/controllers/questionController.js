import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import { awardXP } from '../utils/xpSystem.js';

export const getQuestions = async (req, res) => {
  const { subject, search, sort, filter } = req.query;
  let query = { status: 'active' };

  if (subject) query.subject = subject;
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { body: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } },
    ];
  }

  if (filter === 'unanswered') query.answersCount = 0;
  if (filter === 'solved') query.bestAnswer = { $ne: null };

  let sortOption = { createdAt: -1 };
  if (sort === 'most-viewed') sortOption = { views: -1 };
  if (sort === 'most-answered') sortOption = { answersCount: -1 };

  const questions = await Question.find(query)
    .populate('subject', 'name code')
    .populate('author', 'name avatar')
    .populate('bestAnswer')
    .sort(sortOption);

  res.json(questions);
};

export const getQuestionById = async (req, res) => {
  const question = await Question.findById(req.params.id)
    .populate('subject', 'name code topics')
    .populate('author', 'name avatar bio');

  if (!question || question.status === 'removed') {
    return res.status(404).json({ message: 'Question thread not found' });
  }

  // Increment view count
  question.views += 1;
  await question.save();

  const answers = await Answer.find({ question: question._id })
    .populate('author', 'name avatar totalXP streak')
    .sort({ isBestAnswer: -1, upvotes: -1, createdAt: 1 });

  res.json({ question, answers });
};

export const createQuestion = async (req, res) => {
  const { title, body, subject, topic, tags } = req.body;

  if (!title || !body || !subject) {
    return res.status(400).json({ message: 'Title, body description, and subject are required' });
  }

  const question = await Question.create({
    title,
    body,
    subject,
    topic: topic || 'General',
    tags: tags ? tags.split(',').map((t) => t.trim()) : [],
    author: req.user._id,
  });

  // Award XP for posting question
  await awardXP(req.user._id, 10, 'question_created', `Asked question: ${title}`);

  res.status(201).json(question);
};

export const postAnswer = async (req, res) => {
  const { body } = req.body;
  if (!body) return res.status(400).json({ message: 'Answer content cannot be empty' });

  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: 'Question thread not found' });

  const answer = await Answer.create({
    question: question._id,
    author: req.user._id,
    body,
  });

  question.answersCount += 1;
  await question.save();

  // Award XP to answerer
  await awardXP(req.user._id, 15, 'question_answer', `Answered question: ${question.title}`);

  // Notify question author
  if (question.author.toString() !== req.user._id.toString()) {
    await Notification.create({
      recipient: question.author,
      sender: req.user._id,
      type: 'answer_received',
      title: 'New Answer Received 💡',
      message: `${req.user.name} answered your question "${question.title.substring(0, 30)}..."`,
      link: `/discussions/${question._id}`,
    });
  }

  const populated = await Answer.findById(answer._id).populate('author', 'name avatar totalXP streak');
  res.status(201).json(populated);
};

export const voteQuestion = async (req, res) => {
  const { type } = req.body; // 'upvote' or 'downvote'
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: 'Question not found' });

  const userId = req.user._id;
  const isUpvoted = question.upvotes.includes(userId);
  const isDownvoted = question.downvotes.includes(userId);

  if (type === 'upvote') {
    if (isUpvoted) {
      question.upvotes = question.upvotes.filter((id) => id.toString() !== userId.toString());
    } else {
      question.upvotes.push(userId);
      question.downvotes = question.downvotes.filter((id) => id.toString() !== userId.toString());
    }
  } else if (type === 'downvote') {
    if (isDownvoted) {
      question.downvotes = question.downvotes.filter((id) => id.toString() !== userId.toString());
    } else {
      question.downvotes.push(userId);
      question.upvotes = question.upvotes.filter((id) => id.toString() !== userId.toString());
    }
  }

  await question.save();
  res.json({ upvotesCount: question.upvotes.length, downvotesCount: question.downvotes.length });
};

export const voteAnswer = async (req, res) => {
  const { type } = req.body;
  const answer = await Answer.findById(req.params.answerId);
  if (!answer) return res.status(404).json({ message: 'Answer not found' });

  const userId = req.user._id;
  const isUpvoted = answer.upvotes.includes(userId);
  const isDownvoted = answer.downvotes.includes(userId);

  if (type === 'upvote') {
    if (isUpvoted) {
      answer.upvotes = answer.upvotes.filter((id) => id.toString() !== userId.toString());
    } else {
      answer.upvotes.push(userId);
      answer.downvotes = answer.downvotes.filter((id) => id.toString() !== userId.toString());
    }
  } else if (type === 'downvote') {
    if (isDownvoted) {
      answer.downvotes = answer.downvotes.filter((id) => id.toString() !== userId.toString());
    } else {
      answer.downvotes.push(userId);
      answer.upvotes = answer.upvotes.filter((id) => id.toString() !== userId.toString());
    }
  }

  await answer.save();
  res.json({ upvotesCount: answer.upvotes.length, downvotesCount: answer.downvotes.length });
};

export const markBestAnswer = async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) return res.status(404).json({ message: 'Question thread not found' });

  if (question.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only the question author can mark the best answer' });
  }

  const answer = await Answer.findById(req.params.answerId);
  if (!answer) return res.status(404).json({ message: 'Answer not found' });

  // Reset previous best answer if any
  if (question.bestAnswer) {
    await Answer.findByIdAndUpdate(question.bestAnswer, { isBestAnswer: false });
  }

  answer.isBestAnswer = true;
  await answer.save();

  question.bestAnswer = answer._id;
  await question.save();

  // Award big bonus XP to answer author
  await awardXP(answer.author, 50, 'best_answer', `Received Best Answer mark for: ${question.title}`);

  // Notify answer author
  await Notification.create({
    recipient: answer.author,
    sender: req.user._id,
    type: 'best_answer',
    title: 'Best Answer Selected! 🌟 (+50 XP)',
    message: `Your answer was marked as the Best Answer on "${question.title.substring(0, 30)}..."`,
    link: `/discussions/${question._id}`,
  });

  res.json({ message: 'Marked as best answer successfully', bestAnswerId: answer._id });
};

export const reportQuestion = async (req, res) => {
  const { reason } = req.body;
  if (!reason) return res.status(400).json({ message: 'Please state reason for report' });

  await Report.create({
    reporter: req.user._id,
    contentType: 'Question',
    contentId: req.params.id,
    reason,
  });

  res.json({ message: 'Question reported for admin moderation review.' });
};
