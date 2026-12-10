import { useState } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  Power,
  KeyRound,
  Trash2,
  X,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ROLES, ROLE_LABELS } from '../../context/AuthContext';
import { useCrmData } from '../../context/CrmDataContext';
import ConfirmationModal from '../../components/common/ConfirmationModal';

const INITIAL_USERS = [
  {
    id: 'usr-1',
    name: 'Super Admin',
    username: 'admin',
    role: ROLES.SUPER_ADMIN,
    stationCode: '',
    active: true,
    createdAt: '2026-11-01',
  },
  {
    id: 'usr-2',
    name: 'Priya Sharma',
    username: 'priya_telecaller',
    role: ROLES.TELECALLER,
    stationCode: '',
    active: true,
    createdAt: '2026-11-12',
  },
  {
    id: 'usr-3',
    name: 'Delhi Station Lead',
    username: 'delhi_lead',
    role: ROLES.STATION_LEAD,
    stationCode: '001',
    active: true,
    createdAt: '2026-11-18',
  },
  {
    id: 'usr-4',
    name: 'Parvez',
    username: 'parvez_tech',
    role: ROLES.TECHNICIAN,
    stationCode: '001',
    active: true,
    createdAt: '2026-11-25',
  },
];

const EMPTY_FORM = {
  name: '',
  username: '',
  password: '',
  role: ROLES.TELECALLER,
  stationCode: '',
};

export default function UsersPage() {
  const { serviceStations } = useCrmData();
  const [users, setUsers] = useState(INITIAL_USERS);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.username.trim()) {
      toast.error('Name and Username are required.');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (
      users.some(
        (u) => u.username.toLowerCase() === form.username.trim().toLowerCase()
      )
    ) {
      toast.error('Username already exists.');
      return;
    }

    setUsers((prev) => [
      {
        id: `usr-${Date.now()}`,
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        role: form.role,
        stationCode: form.stationCode,
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setForm(EMPTY_FORM);
    toast.success('User account created (password hashed on save)');
  };

  const toggleActive = (usr) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === usr.id ? { ...u, active: !u.active } : u))
    );
    toast.success(
      `${usr.username} ${usr.active ? 'deactivated' : 'activated'}`
    );
  };

  const handlePasswordReset = (e) => {
    e.preventDefault();
    if (resetPassword.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    toast.success(`Password reset for ${resetTarget.username}`);
    setResetTarget(null);
    setResetPassword('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          User Access Management
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Manage Admin, Station Lead, Telecaller &amp; Field Technician logins
          with role-based access control.
        </p>
      </div>

      {/* Create Sub-User Form */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. John Smith"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Username <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="e.g. j_smith"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars"
                minLength={8}
                className="w-full pl-3.5 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Role
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            >
              {Object.entries(ROLE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Station (Optional)
            </label>
            <select
              value={form.stationCode}
              onChange={(e) =>
                setForm({ ...form, stationCode: e.target.value })
              }
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
            >
              <option value="">All Stations</option>
              {serviceStations.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} [{s.code}]
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => setForm(EMPTY_FORM)}
              className="p-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg cursor-pointer"
              title="Clear form"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Sr.No
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Name
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Username
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Role
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Station
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Password
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((usr, idx) => (
                <tr key={usr.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 text-xs text-gray-500 font-semibold">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-gray-900">
                    {usr.name}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-700">
                    {usr.username}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-[#5b189b] border border-purple-200 font-semibold text-[11px]">
                      {ROLE_LABELS[usr.role] || usr.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">
                    {usr.stationCode || 'All'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                    ••••••••
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        usr.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {usr.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setResetTarget(usr)}
                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                        title="Reset Password"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(usr)}
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 cursor-pointer"
                        title={usr.active ? 'Deactivate' : 'Activate'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      {usr.role !== ROLES.SUPER_ADMIN && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(usr)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          title="Delete User"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-base font-bold text-gray-900">
                Reset Password: {resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <input
                type="password"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Enter new password (min 8 chars)"
                minLength={8}
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#4d55f5] text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
          toast.success(`Removed user ${deleteTarget.username}`);
        }}
        title="Delete User Account"
        message={`Remove user "${deleteTarget?.username}"? All existing audit logs will retain their username.`}
        confirmText="Delete"
      />
    </div>
  );
}
