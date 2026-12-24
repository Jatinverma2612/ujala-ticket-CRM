import { createContext, useContext, useEffect, useState } from 'react';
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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        await axiosClient.get('/auth/csrf-token').catch(() => {});
        const response = await axiosClient.get('/auth/me');
        if (active && response.data?.user) {
          setUser(response.data.user);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const hasPermission = (permission) => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes(permission);
  };

  const login = async ({ username, password, role }) => {
    setLoading(true);
    try {
      await axiosClient.get('/auth/csrf-token');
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
    const response = await axiosClient.post('/auth/change-password', {
      oldPassword,
      newPassword,
    });
    return response.data;
  };

  const logout = async () => {
    try {
      await axiosClient.post('/auth/logout');
    } catch {
      // Proceed with client state reset even if session already expired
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
