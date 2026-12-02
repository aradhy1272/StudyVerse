import React, { useState, useEffect } from 'react';
import { Users, Search, Filter, UserMinus, TrendingUp, Calendar, School } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TeacherStudents = () => {
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    fetchStudentsData();
  }, []);

  const fetchStudentsData = async () => {
    try {
      setLoading(true);
      const [studRes, classRes] = await Promise.all([
        API.get('/teacher/students').catch(() => ({ data: [] })),
        API.get('/teacher/classes').catch(() => ({ data: [] })),
      ]);

      setStudents(studRes.data || []);
      setClassrooms(classRes.data || []);
    } catch (err) {
      console.error('Error fetching students data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStudent = async (classroomId, studentId, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName} from this classroom?`)) return;

    try {
      setRemovingId(`${classroomId}_${studentId}`);
      await API.delete(`/classes/${classroomId}/students/${studentId}`);
      fetchStudentsData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove student');
    } finally {
      setRemovingId(null);
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.className.toLowerCase().includes(search.toLowerCase());

    const matchesClass = !classFilter || String(s.classroomId) === String(classFilter);

    return matchesSearch && matchesClass;
  });

  if (loading) {
    return <LoadingSpinner text="Loading enrolled student roster..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
            <Users className="w-8 h-8 text-indigo-400" />
            <span>Students Roster</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            View all enrolled students across your classrooms, join dates, and quiz averages.
          </p>
        </div>

        <div className="rounded-full bg-slate-900 border border-slate-800 px-4 py-2 text-xs font-bold text-slate-300">
          Total Students: <span className="text-indigo-400 font-extrabold">{students.length}</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold focus:outline-none focus:border-indigo-500 w-full md:w-auto"
          >
            <option value="">All Classrooms</option>
            {classrooms.map((cls) => (
              <option key={cls._id} value={cls._id}>
                {cls.title} (Sec {cls.section})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      {filteredStudents.length > 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-extrabold tracking-wider text-slate-400">
                <tr>
                  <th className="py-4 px-6">Student</th>
                  <th className="py-4 px-6">Classroom</th>
                  <th className="py-4 px-6">Joined Date</th>
                  <th className="py-4 px-6">Quiz Average</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredStudents.map((st, i) => {
                  const removeKey = `${st.classroomId}_${st.studentId}`;
                  const isRemoving = removingId === removeKey;

                  return (
                    <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                      {/* Name & Email */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <img
                            src={st.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Student'}
                            alt="Avatar"
                            className="w-9 h-9 rounded-full border border-indigo-500/30 bg-slate-800"
                          />
                          <div>
                            <p className="font-bold text-white">{st.name}</p>
                            <p className="text-xs text-slate-400 font-mono">{st.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Classroom Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <School className="w-4 h-4 text-indigo-400" />
                          <span className="font-bold text-slate-200">{st.className}</span>
                        </div>
                      </td>

                      {/* Join Date */}
                      <td className="py-4 px-6 text-xs text-slate-400">
                        {new Date(st.joinDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Quiz Average % */}
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-xl">
                          <TrendingUp className="h-3.5 w-3.5" />
                          {st.quizAverage}%
                        </span>
                      </td>

                      {/* Action: Remove Student */}
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleRemoveStudent(st.classroomId, st.studentId, st.name)}
                          disabled={isRemoving}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          <span>{isRemoving ? 'Removing...' : 'Remove'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-3">
          <Users className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No students found.</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {classFilter
              ? 'No students have joined this specific classroom yet.'
              : 'No students have joined your classrooms yet. Share your class codes with students to enroll them.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default TeacherStudents;
