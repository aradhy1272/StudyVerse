import QuizResult from '../models/QuizResult.js';
import UserXP from '../models/UserXP.js';
import StudyPlan from '../models/StudyPlan.js';
import FlashcardDeck from '../models/FlashcardDeck.js';
import Resource from '../models/Resource.js';
import Question from '../models/Question.js';
import User from '../models/User.js';

export const getProgressStats = async (req, res) => {
  const userId = req.user._id;

  const user = await User.findById(userId).populate('badges');

  // Quiz Results Trend
  const quizResults = await QuizResult.find({ student: userId })
    .populate('quiz', 'title')
    .sort({ createdAt: 1 })
    .limit(10);

  const quizTrendChart = quizResults.map((r) => ({
    quizTitle: r.quiz ? r.quiz.title.substring(0, 15) : 'Quiz',
    percentage: r.percentage,
    date: new Date(r.createdAt).toLocaleDateString(),
  }));

  // XP History
  const xpRecords = await UserXP.find({ user: userId }).sort({ createdAt: 1 }).limit(15);
  let runningXP = 0;
  const xpChart = xpRecords.map((x) => {
    runningXP += x.amount;
    return {
      date: new Date(x.createdAt).toLocaleDateString(),
      xp: runningXP,
      source: x.source,
    };
  });

  // Study Plan Completion
  const studyPlan = await StudyPlan.findOne({ user: userId });
  const tasksCompleted = studyPlan ? studyPlan.tasks.filter((t) => t.isCompleted).length : 0;
  const totalTasks = studyPlan ? studyPlan.tasks.length : 0;

  // Flashcards Mastered Count across decks
  const decks = await FlashcardDeck.find({});
  let totalCardsMastered = 0;
  let totalCardsAvailable = 0;
  decks.forEach((d) => {
    totalCardsAvailable += d.cards.length;
    totalCardsMastered += d.masteredCardIds ? d.masteredCardIds.length : 0;
  });

  // Resources Shared
  const resourcesUploaded = await Resource.countDocuments({ uploader: userId, status: 'active' });
  const questionsAsked = await Question.countDocuments({ author: userId, status: 'active' });

  res.json({
    user: {
      name: user.name,
      totalXP: user.totalXP,
      streak: user.streak,
      badges: user.badges,
    },
    metrics: {
      quizzesTaken: quizResults.length,
      averageQuizScore:
        quizResults.length > 0
          ? Math.round(
              quizResults.reduce((acc, curr) => acc + curr.percentage, 0) / quizResults.length
            )
          : 0,
      tasksCompleted,
      totalTasks,
      taskCompletionRate: totalTasks > 0 ? Math.round((tasksCompleted / totalTasks) * 100) : 0,
      totalCardsMastered,
      totalCardsAvailable,
      resourcesUploaded,
      questionsAsked,
    },
    charts: {
      quizTrendChart,
      xpChart,
    },
  });
};
