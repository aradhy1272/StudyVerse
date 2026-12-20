import React, { useState, useEffect } from 'react';
import { UserCheck, Search, ShieldAlert, CheckCircle, Ban } from 'lucide-react';
import API from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    try {
      const { data } = await API.get(`/admin/users?search=${search}`);
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search]);

  const handleToggleStatus = async (userId) => {
    try {
      await API.patch(`/admin/users/${userId}/toggle`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Status toggle failed');
    }
  };

  if (loading) return <LoadingSpinner text="Fetching platform users directory..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight flex items-center space-x-3">
          <UserCheck className="w-8 h-8 text-amber-400" />
          <span>User Management</span>
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Review registered accounts, promote roles, and enable/disable platform access.
        </p>
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user by name or email..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 text-sm"
        />
      </div>

      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Total XP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-800/40 text-slate-300">
                  <td className="py-4 px-4 font-bold text-slate-100 flex items-center space-x-3">
                    <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full border border-slate-700" />
                    <div>
                      <p>{u.name}</p>
                      <p className="text-xs text-slate-500 font-normal">{u.email}</p>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold capitalize ${u.role === 'admin' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-4 px-4 font-bold text-amber-400">{u.totalXP} XP</td>
                  <td className="py-4 px-4">
                    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold capitalize ${u.status === 'active' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ● {u.status}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <button
                      onClick={() => handleToggleStatus(u._id)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                        u.status === 'active'
                          ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20'
                          : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    >
                      {u.status === 'active' ? 'Disable Account' : 'Re-enable Account'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;
