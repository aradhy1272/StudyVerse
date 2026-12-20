import StudyPlan from '../models/StudyPlan.js';
import { awardXP } from '../utils/xpSystem.js';

export const getStudyPlans = async (req, res) => {
  let plan = await StudyPlan.findOne({ user: req.user._id });

  if (!plan) {
    plan = await StudyPlan.create({
      user: req.user._id,
      title: 'Personal Learning Roadmap',
      tasks: [
        {
          title: 'Review Data Structures Binary Search Trees',
          category: 'Data Structures',
          deadline: new Date(Date.now() + 86400000 * 2),
          priority: 'high',
          isCompleted: false,
        },
        {
          title: 'Attempt Operating Systems Memory Management Quiz',
          category: 'Operating Systems',
          deadline: new Date(Date.now() + 86400000 * 4),
          priority: 'medium',
          isCompleted: false,
        },
      ],
      completionPercentage: 0,
    });
  }

  // Recalculate completion percentage
  if (plan.tasks.length > 0) {
    const completed = plan.tasks.filter((t) => t.isCompleted).length;
    plan.completionPercentage = Math.round((completed / plan.tasks.length) * 100);
    await plan.save();
  }

  res.json(plan);
};

export const addTask = async (req, res) => {
  const { title, category, deadline, priority } = req.body;
  if (!title || !deadline) {
    return res.status(400).json({ message: 'Task title and target deadline are required' });
  }

  let plan = await StudyPlan.findOne({ user: req.user._id });
  if (!plan) {
    plan = await StudyPlan.create({ user: req.user._id, title: 'Personal Learning Roadmap', tasks: [] });
  }

  plan.tasks.push({
    title,
    category: category || 'General',
    deadline: new Date(deadline),
    priority: priority || 'medium',
    isCompleted: false,
  });

  const completed = plan.tasks.filter((t) => t.isCompleted).length;
  plan.completionPercentage = Math.round((completed / plan.tasks.length) * 100);
  await plan.save();

  res.status(201).json(plan);
};

export const toggleTask = async (req, res) => {
  const { taskId } = req.params;
  const plan = await StudyPlan.findOne({ user: req.user._id });

  if (!plan) return res.status(404).json({ message: 'Study plan not found' });

  const task = plan.tasks.id(taskId);
  if (!task) return res.status(404).json({ message: 'Task not found in study plan' });

  task.isCompleted = !task.isCompleted;

  if (task.isCompleted) {
    await awardXP(req.user._id, 10, 'study_task', `Completed study task: ${task.title}`);
  }

  const completed = plan.tasks.filter((t) => t.isCompleted).length;
  plan.completionPercentage = Math.round((completed / plan.tasks.length) * 100);
  await plan.save();

  res.json(plan);
};

export const deleteTask = async (req, res) => {
  const { taskId } = req.params;
  const plan = await StudyPlan.findOne({ user: req.user._id });

  if (!plan) return res.status(404).json({ message: 'Study plan not found' });

  plan.tasks = plan.tasks.filter((t) => t._id.toString() !== taskId);

  if (plan.tasks.length > 0) {
    const completed = plan.tasks.filter((t) => t.isCompleted).length;
    plan.completionPercentage = Math.round((completed / plan.tasks.length) * 100);
  } else {
    plan.completionPercentage = 0;
  }

  await plan.save();
  res.json(plan);
};
