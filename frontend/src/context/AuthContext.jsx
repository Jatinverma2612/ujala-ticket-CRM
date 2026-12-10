import { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  STATION_LEAD: 'station_lead',
  TELECALLER: 'telecaller',
  TECHNICIAN: 'technician',
};

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.STATION_LEAD]: 'Station Lead',
  [ROLES.TELECALLER]: 'Telecaller',
  [ROLES.TECHNICIAN]: 'Field Technician',
};

const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'complaints:close',
    'assignments:manage',
    'customers:view',
    'customers:edit',
    'management:view',
    'management:edit',
    'users:manage',
    'status_logs:view',
    'reports:view',
    'reports:export',
  ],
  [ROLES.STATION_LEAD]: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'complaints:close',
    'assignments:manage',
    'customers:view',
    'management:view',
    'status_logs:view',
    'reports:view',
    'reports:export',
  ],
  [ROLES.TELECALLER]: [
    'dashboard:view',
    'complaints:view',
    'complaints:create',
    'complaints:edit',
    'customers:view',
    'customers:edit',
  ],
  [ROLES.TECHNICIAN]: [
    'complaints:view',
    'complaints:close',
  ],
};

const MOCK_USERS = {
  admin: {
    id: 'usr-admin-1',
    name: 'Admin',
    username: 'admin',
    role: ROLES.SUPER_ADMIN,
    serviceStation: null,
  },
  lead: {
    id: 'usr-lead-1',
    name: 'Delhi Station Lead',
    username: 'lead',
    role: ROLES.STATION_LEAD,
    serviceStation: { code: '001', name: 'DELHI - NCR' },
  },
  telecaller: {
    id: 'usr-tele-1',
    name: 'Priya Sharma',
    username: 'telecaller',
    role: ROLES.TELECALLER,
    serviceStation: null,
  },
  tech: {
    id: 'usr-tech-1',
    name: 'Parvez',
    username: 'tech',
    role: ROLES.TECHNICIAN,
    serviceStation: { code: '001', name: 'DELHI - NCR' },
  },
};

const USE_MOCK = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const hasPermission = (permission) => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes(permission);
  };

  const login = async ({ username, password, role }) => {
    setLoading(true);
    try {
      if (USE_MOCK) {
        const normalized = username.trim().toLowerCase();
        const matched =
          Object.values(MOCK_USERS).find(
            (u) => u.username === normalized && (!role || u.role === role)
          ) ||
          (normalized && password.length >= 4
            ? {
                id: 'usr-demo',
                name: username.trim(),
                username: normalized,
                role: role || ROLES.SUPER_ADMIN,
                serviceStation:
                  role === ROLES.STATION_LEAD || role === ROLES.TECHNICIAN
                    ? { code: '001', name: 'DELHI - NCR' }
                    : null,
              }
            : null);

        if (!matched || !password) {
          throw new Error('Invalid username or password.');
        }

        setUser(matched);
        return matched;
      }

      const response = await axiosClient.post('/auth/login', {
        username,
        password,
        role,
      });
      setUser(response.data.user);
      return response.data.user;
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async ({ oldPassword, newPassword }) => {
    if (USE_MOCK) {
      if (!oldPassword || newPassword.length < 8) {
        throw new Error('New password must be at least 8 characters long.');
      }
      return { success: true };
    }
    const response = await axiosClient.post('/auth/change-password', {
      oldPassword,
      newPassword,
    });
    return response.data;
  };

  const logout = async () => {
    if (!USE_MOCK) {
      try {
        await axiosClient.post('/auth/logout');
      } catch {
        // Proceed with client state reset even if session already expired
      }
    }
    setUser(null);
    window.location.href = '/login';
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isSuperAdmin: user?.role === ROLES.SUPER_ADMIN,
    hasPermission,
    login,
    changePassword,
    logout,
    useMock: USE_MOCK,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };
