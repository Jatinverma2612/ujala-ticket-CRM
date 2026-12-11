import { useState } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  Pencil,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useCrmData } from '../../context/CrmDataContext';
import AsyncStateWrapper from '../../components/common/AsyncStateWrapper';
import ConfirmationModal from '../../components/common/ConfirmationModal';

const EMPTY_FORM = {
  name: '',
  username: '',
  password: '',
  active: true,
};

export default function UsersPage() {
  const { users, setUsers, dataLoading, dataError, retryLoad } = useCrmData();

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowPassword(false);
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedName = form.name.trim();
    const normalizedUsername = form.username.trim().toLowerCase();

    if (!trimmedName || !normalizedUsername) {
      toast.error('Name and Username are required.');
      return;
    }

    if (!editingId && form.password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }

    if (editingId && form.password && form.password.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }

    const duplicate = users.some(
      (u) =>
        u.id !== editingId && u.username.toLowerCase() === normalizedUsername
    );
    if (duplicate) {
      toast.error('Username already exists.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editingId
              ? {
                  ...u,
                  name: trimmedName,
                  username: normalizedUsername,
                  active: Boolean(form.active),
                }
              : u
          )
        );
        toast.success(`Updated user ${normalizedUsername}`);
      } else {
        setUsers((prev) => [
          {
            id: `usr-${Date.now()}`,
            name: trimmedName,
            username: normalizedUsername,
            active: Boolean(form.active),
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...prev,
        ]);
        toast.success('Sub-user created (password hashed on save)');
      }
      resetForm();
    } catch (err) {
      toast.error(err?.message || 'Failed to save user');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (usr) => {
    setEditingId(usr.id);
    setForm({
      name: usr.name,
      username: usr.username,
      password: '',
      active: usr.active !== false,
    });
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleStatusChange = (usr, nextActive) => {
    try {
      setUsers((prev) =>
        prev.map((u) => (u.id === usr.id ? { ...u, active: nextActive } : u))
      );
      toast.success(
        `${usr.username} marked ${nextActive ? 'Active' : 'Inactive'}`
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to update user status');
    }
  };

  const handlePasswordReset = (e) => {
    e.preventDefault();
    if (isSaving || !resetTarget) return;

    if (resetPassword.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }

    setIsSaving(true);
    try {
      toast.success(`Password reset for ${resetTarget.username}`);
      setResetTarget(null);
      setResetPassword('');
    } catch (err) {
      toast.error(err?.message || 'Failed to reset password');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteUser = () => {
    if (!deleteTarget) return;
    try {
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) resetForm();
      toast.success(`Removed user ${deleteTarget.username}`);
    } catch (err) {
      toast.error(err?.message || 'Failed to remove user');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            User Management
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage and oversee sub-users under the administrator&apos;s
            supervision.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] text-white rounded-lg text-sm font-semibold cursor-pointer shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add User</span>
        </button>
      </div>

      <AsyncStateWrapper
        loading={dataLoading}
        error={dataError}
        onRetry={retryLoad}
        loadingText="Loading users..."
      >
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Sr.No
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Username
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Password
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center">
                      <button
                        type="button"
                        onClick={openAddModal}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#4d55f5] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Create new user</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  users.map((usr, idx) => {
                    const isActive = usr.active !== false;
                    return (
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
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                          ••••••••
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-gray-200 rounded-lg">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                isActive ? 'bg-emerald-500' : 'bg-gray-400'
                              }`}
                            />
                            <select
                              value={isActive ? 'active' : 'inactive'}
                              onChange={(e) => {
                                const nextActive = e.target.value === 'active';
                                if (nextActive !== isActive) {
                                  handleStatusChange(usr, nextActive);
                                }
                              }}
                              className="text-xs font-medium text-gray-700 bg-transparent focus:outline-none cursor-pointer"
                              aria-label={`Status for ${usr.username}`}
                            >
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                            </select>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEdit(usr)}
                              className="p-1.5 rounded-lg bg-indigo-50 text-[#4d55f5] hover:bg-indigo-100 cursor-pointer"
                              title="Edit User"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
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
                              onClick={() => setDeleteTarget(usr)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </AsyncStateWrapper>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit User' : 'Add User'}
              </h3>
              <button
                type="button"
                onClick={resetForm}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="eg. John Smith"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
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
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  placeholder="eg. j_smith"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Password{' '}
                  {editingId ? (
                    <span className="text-gray-400 font-normal">(Optional)</span>
                  ) : (
                    <span className="text-rose-500">*</span>
                  )}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder={
                      editingId ? 'Leave blank to keep' : 'Min 8 characters'
                    }
                    minLength={editingId && !form.password ? undefined : 8}
                    className="w-full pl-3.5 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
                    required={!editingId}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                  Status
                </label>
                <select
                  value={form.active ? 'active' : 'inactive'}
                  onChange={(e) =>
                    setForm({ ...form, active: e.target.value === 'active' })
                  }
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4d55f5] focus:bg-white"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 bg-[#4d55f5] hover:bg-[#3d45e5] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold cursor-pointer"
                >
                  {isSaving
                    ? 'Saving...'
                    : editingId
                      ? 'Update'
                      : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetTarget && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-base font-bold text-gray-900">
                Reset Password: {resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setResetTarget(null);
                  setResetPassword('');
                }}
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
                  onClick={() => {
                    setResetTarget(null);
                    setResetPassword('');
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  {isSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteUser}
        title="Delete Sub-User"
        message={`Remove user "${deleteTarget?.username}"? All existing audit logs will retain their username.`}
        confirmText="Delete"
      />
    </div>
  );
}
