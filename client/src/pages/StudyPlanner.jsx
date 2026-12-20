import React, { useState, useEffect } from 'react';
import { CalendarCheck, Plus, CheckCircle2, Circle, Trash2, Clock, AlertCircle } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const StudyPlanner = () => {
  const [studyPlan, setStudyPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  // Add Task Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0]
  );
  const [priority, setPriority] = useState('medium');

  const fetchStudyPlan = async () => {
    try {
      const { data } = await API.get('/study-plans');
      setStudyPlan(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudyPlan();
  }, []);

  const handleToggleTask = async (taskId) => {
    try {
      const { data } = await API.patch(`/study-plans/tasks/${taskId}`);
      setStudyPlan(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const { data } = await API.delete(`/study-plans/tasks/${taskId}`);
      setStudyPlan(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post('/study-plans/tasks', {
        title,
        category,
        deadline,
        priority,
      });

      setStudyPlan(data);
      setIsModalOpen(false);
      setTitle('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add task');
    }
  };

  if (loading) return <LoadingSpinner text="Fetching personal study planner..." />;

  const tasks = studyPlan?.tasks || [];
  const completedCount = tasks.filter((t) => t.isCompleted).length;
  const completionPercentage = studyPlan?.completionPercentage || 0;

  const priorityColors = {
    high: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
    medium: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    low: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <CalendarCheck className="w-8 h-8 text-emerald-400" />
            <span>Study Goal Planner</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Organize study schedules, set deadlines, track completion rates, and earn XP.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Study Task</span>
        </button>
      </div>

      {/* Goal Progress Overview */}
      <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-100">{studyPlan?.title || 'Personal Study Plan'}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Completed {completedCount} of {tasks.length} target tasks
            </p>
          </div>
          <span className="text-3xl font-extrabold text-emerald-400">{completionPercentage}%</span>
        </div>

        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
          <div
            className="bg-emerald-500 h-full transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          ></div>
        </div>
      </div>

      {/* Tasks List */}
      {tasks.length > 0 ? (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task._id}
              className={`p-5 rounded-3xl border transition-all flex items-center justify-between gap-4 ${
                task.isCompleted
                  ? 'bg-slate-900/60 border-slate-800/80'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start space-x-4 min-w-0">
                <button
                  onClick={() => handleToggleTask(task._id)}
                  className="mt-1 transition-transform hover:scale-110"
                >
                  {task.isCompleted ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-500 hover:text-slate-300" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <h4
                    className={`font-bold text-base ${
                      task.isCompleted ? 'line-through text-slate-500' : 'text-slate-100'
                    }`}
                  >
                    {task.title}
                  </h4>
                  <div className="flex items-center space-x-3 text-xs text-slate-400">
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-800 text-slate-300 font-semibold">
                      {task.category}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1" /> Due {new Date(task.deadline).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3 shrink-0">
                <span
                  className={`px-3 py-1 rounded-xl text-xs font-bold uppercase border ${
                    priorityColors[task.priority] || priorityColors.medium
                  }`}
                >
                  {task.priority}
                </span>

                <button
                  onClick={() => handleDeleteTask(task._id)}
                  className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No study tasks scheduled"
          description="Create study tasks to keep track of your exams and assignments."
          actionText="Add Study Task"
          onAction={() => setIsModalOpen(true)}
        />
      )}

      {/* Modal for Adding Task */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Study Task">
        <form onSubmit={handleAddTaskSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Task Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete 5 Binary Search Tree practice questions"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Subject Category
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Data Structures, Operating Systems"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Target Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-sm"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30"
            >
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StudyPlanner;
