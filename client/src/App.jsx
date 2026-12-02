import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

import ProtectedLayout from './components/common/ProtectedLayout';
import TeacherLayout from './components/common/TeacherLayout';
import RoleRoute from './components/common/RoleRoute';

// Student & Common Pages
import Dashboard from './pages/Dashboard';
import ClassDetails from './pages/ClassDetails';
import Profile from './pages/Profile';
import Subjects from './pages/Subjects';
import SubjectDetails from './pages/SubjectDetails';
import Resources from './pages/Resources';
import ResourceDetails from './pages/ResourceDetails';
import Discussions from './pages/Discussions';
import QuestionDetails from './pages/QuestionDetails';
import QuizList from './pages/QuizList';
import AttemptQuiz from './pages/AttemptQuiz';
import QuizResult from './pages/QuizResult';
import QuizAnalytics from './pages/QuizAnalytics';
import Flashcards from './pages/Flashcards';
import StudyPlanner from './pages/StudyPlanner';
import Progress from './pages/Progress';
import Leaderboard from './pages/Leaderboard';
import Bookmarks from './pages/Bookmarks';
import Notifications from './pages/Notifications';

// Dedicated Teacher Pages
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherClasses from './pages/TeacherClasses';
import TeacherQuizzes from './pages/TeacherQuizzes';
import TeacherStudents from './pages/TeacherStudents';
import CreateQuiz from './pages/CreateQuiz';
import TeacherAnnouncements from './pages/TeacherAnnouncements';
import TeacherAnalytics from './pages/TeacherAnalytics';
import TeacherNotifications from './pages/TeacherNotifications';
import TeacherProfile from './pages/TeacherProfile';

// Admin Pages
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminReports from './pages/AdminReports';

function App() {
  const DashboardByRole = () => {
    const { user } = useAuth();
    return user?.role === 'teacher' ? <Navigate to="/teacher" replace /> : <Dashboard />;
  };

  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Student Workspace Routes */}
            <Route element={<ProtectedLayout />}>
              <Route path="/dashboard" element={<DashboardByRole />} />
              <Route path="/student" element={<DashboardByRole />} />
              <Route element={<RoleRoute roles={['student', 'admin']} />}>
                <Route path="/profile" element={<Profile />} />
                <Route path="/student/classes" element={<Subjects />} />
                <Route path="/student/classes/:id" element={<ClassDetails />} />
                <Route path="/classes/:id" element={<ClassDetails />} />
                <Route path="/student/classes/:classId/quizzes/:id/attempt" element={<AttemptQuiz />} />
                <Route path="/quizzes/:id/attempt" element={<AttemptQuiz />} />
                <Route path="/student/classes/:classId/quizzes/:id/result" element={<QuizResult />} />
                <Route path="/quizzes/result" element={<QuizResult />} />
                <Route path="/quizzes/:id/result" element={<QuizResult />} />
                <Route path="/quizzes/:id/analytics" element={<QuizAnalytics />} />
                <Route path="/planner" element={<StudyPlanner />} />
                <Route path="/student/planner" element={<StudyPlanner />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/student/progress" element={<Progress />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/student/leaderboard" element={<Leaderboard />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/student/bookmarks" element={<Bookmarks />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/student/notifications" element={<Notifications />} />

                {/* Redirect legacy global routes to /student/classes */}
                <Route path="/subjects" element={<Navigate to="/student/classes" replace />} />
                <Route path="/resources" element={<Navigate to="/student/classes" replace />} />
                <Route path="/resources/:id" element={<Navigate to="/student/classes" replace />} />
                <Route path="/discussions" element={<Navigate to="/student/classes" replace />} />
                <Route path="/discussions/:id" element={<Navigate to="/student/classes" replace />} />
                <Route path="/quizzes" element={<Navigate to="/student/classes" replace />} />
                <Route path="/flashcards" element={<Navigate to="/student/classes" replace />} />
              </Route>

              {/* Admin Routes */}
              <Route element={<RoleRoute roles={['admin']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/subjects" element={<Subjects />} />
                <Route path="/admin/reports" element={<AdminReports />} />
              </Route>
            </Route>

            {/* Protected Class-Scoped Dedicated Teacher Workspace Routes */}
            <Route element={<RoleRoute roles={['teacher', 'admin']} />}>
              <Route element={<TeacherLayout />}>
                <Route path="/teacher" element={<TeacherDashboard />} />
                <Route path="/teacher/classes" element={<TeacherClasses />} />
                <Route path="/teacher/classes/:id" element={<ClassDetails />} />
                <Route path="/teacher/quizzes" element={<TeacherQuizzes />} />
                <Route path="/teacher/quizzes/create" element={<CreateQuiz />} />
                <Route path="/teacher/quizzes/:id" element={<QuizAnalytics />} />
                <Route path="/teacher/quizzes/:id/analytics" element={<QuizAnalytics />} />
                <Route path="/teacher/students" element={<TeacherStudents />} />
                <Route path="/teacher/announcements" element={<TeacherAnnouncements />} />
                <Route path="/teacher/analytics" element={<TeacherAnalytics />} />
                <Route path="/teacher/notifications" element={<TeacherNotifications />} />
                <Route path="/teacher/profile" element={<TeacherProfile />} />

                {/* Redirect legacy global resource routes to My Classes */}
                <Route path="/teacher/resources" element={<Navigate to="/teacher/classes" replace />} />
              </Route>
            </Route>

            {/* Catch-all Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
