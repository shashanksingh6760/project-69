import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api, { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  /* ── State ──────────────────────────────────────────────────────────────── */
  const [user,        setUser]        = useState(null);
  const [loading,     setLoading]     = useState(true);   // true during bootstrap
  const [authLoading, setAuthLoading] = useState(false);  // true during login/register
  const [error,       setError]       = useState(null);

  /* ── Helpers ────────────────────────────────────────────────────────────── */
  /** Persist token + user to localStorage and update state */
  const persist = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user',  JSON.stringify(userData));
    setUser(userData);
  };

  /** Clear all auth state */
  const clear = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  /* ── Bootstrap — verify stored token on every page refresh ─────────────── */
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    // Hit /auth/me to confirm the token is still valid
    authAPI.me()
      .then(({ data }) => {
        const userData = data.user;
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
      })
      .catch(() => {
        // Token expired or invalid — silently clear
        clear();
      })
      .finally(() => setLoading(false));
  }, [clear]);

  /* ── Auth actions ───────────────────────────────────────────────────────── */
  const register = useCallback(async (formData) => {
    setAuthLoading(true);
    setError(null);
    try {
      const { data } = await authAPI.register(formData);
      persist(data.token, data.user);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const login = useCallback(async (formData) => {
    setAuthLoading(true);
    setError(null);
    try {
      const { data } = await authAPI.login(formData);
      persist(data.token, data.user);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clear();
  }, [clear]);

  /** Re-fetch the current user profile from /auth/me and update state */
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await authAPI.me();
      const updated  = data.user;
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
      return updated;
    } catch {
      logout();
    }
  }, [logout]);

  /** Change password — returns { success, message } */
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    setAuthLoading(true);
    setError(null);
    try {
      const { data } = await authAPI.changePassword({ currentPassword, newPassword });
      // Server returns a fresh token after password change
      if (data.token) persist(data.token, data.user);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Password change failed';
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  /* ── Context value ──────────────────────────────────────────────────────── */
  const value = {
    user,
    loading,         // bootstrap loading — block rendering until resolved
    authLoading,     // action loading — for button spinners
    error,
    register,
    login,
    logout,
    refreshUser,
    changePassword,
    isAdmin: user?.role === 'admin',
  };

  // While bootstrapping, don't render children to avoid flash of wrong route
  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-950">
      <div className="relative">
        <div className="h-12 w-12 rounded-full border-4 border-slate-800" />
        <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-4 border-transparent border-t-indigo-500" />
      </div>
    </div>
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
