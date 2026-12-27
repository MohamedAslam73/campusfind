import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearStoredAdminToken,
  getStoredAdminToken,
  loginAdmin as loginAdminApi,
  setStoredAdminToken,
  verifyAdminSession,
} from '../api/itemApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function checkSession() {
      const token = getStoredAdminToken();
      if (!token) {
        if (active) setCheckingAuth(false);
        return;
      }
      try {
        const res = await verifyAdminSession({ signal: controller.signal });
        if (active) setAdmin(res.data.admin);
      } catch (err) {
        if (!controller.signal.aborted) {
          // Clear token only on auth rejection; leave intact if server is temporarily offline
          if (err.response?.status === 401 || err.response?.status === 403) {
            clearStoredAdminToken();
          }
          if (active) setAdmin(null);
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    checkSession();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await loginAdminApi({ email, password });
    setStoredAdminToken(res.data.token);
    setAdmin(res.data.admin);
    return res;
  }, []);

  const logout = useCallback(() => {
    clearStoredAdminToken();
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAdmin: Boolean(admin),
        checkingAuth,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
