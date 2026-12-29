import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('lumiere_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('lumiere_token'));
  const [customerId, setCustomerId] = useState(null);
  const [beauticianId, setBeauticianId] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('lumiere_token')));

  const persistAuth = useCallback((authData) => {
    setToken(authData.access_token);
    setUser(authData.user);
    setCustomerId(authData.customer_id || null);
    setBeauticianId(authData.beautician_id || null);
    localStorage.setItem('lumiere_token', authData.access_token);
    localStorage.setItem('lumiere_user', JSON.stringify(authData.user));
  }, []);

  const clearAuth = useCallback(() => {
    setToken(null);
    setUser(null);
    setCustomerId(null);
    setBeauticianId(null);
    localStorage.removeItem('lumiere_token');
    localStorage.removeItem('lumiere_user');
  }, []);

  const refreshMe = useCallback(async () => {
    const existingToken = localStorage.getItem('lumiere_token');
    if (!existingToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await apiService.getMe();
      persistAuth(data);
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, [persistAuth, clearAuth]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const { data } = await apiService.login(credentials);
    persistAuth(data);
    return data;
  };

  const register = async (payload) => {
    const { data } = await apiService.register(payload);
    persistAuth(data);
    return data;
  };

  const logout = async () => {
    try {
      if (token) await apiService.logout();
    } catch {
      // Ignore network errors on stateless logout
    } finally {
      clearAuth();
    }
  };

  const updateUserLocal = (partial) => {
    setUser((prev) => {
      const next = { ...prev, ...partial };
      localStorage.setItem('lumiere_user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        customerId,
        beauticianId,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshMe,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
