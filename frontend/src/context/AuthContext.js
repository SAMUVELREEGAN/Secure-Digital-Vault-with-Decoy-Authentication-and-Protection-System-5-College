import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  authAPI,
  userAPI,
  adminAPI,
  saveUserSession,
  clearUserSession,
  saveAdminSession,
  clearAdminSession,
  getStoredUserSession,
  getStoredAdminSession,
} from '../api/services';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [vaultMode, setVaultMode] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [userLoading, setUserLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(true);
  const userValidated = useRef(false);
  const adminValidated = useRef(false);

  // Hydrate from storage once — separate for user and admin
  useEffect(() => {
    let cancelled = false;

    async function initUser() {
      const stored = getStoredUserSession();
      if (!stored) {
        if (!cancelled) {
          setUser(null);
          setVaultMode(null);
          setUserLoading(false);
        }
        return;
      }

      // Optimistic hydrate to prevent flicker
      if (!cancelled) {
        setUser(stored.user);
        setVaultMode(stored.vaultMode);
      }

      try {
        const res = await userAPI.me();
        if (!cancelled && res.data.success) {
          setUser(res.data.user);
          setVaultMode(res.data.vaultMode);
          saveUserSession({
            token: stored.token,
            user: res.data.user,
            vaultMode: res.data.vaultMode,
          });
        }
      } catch {
        if (!cancelled) {
          clearUserSession();
          setUser(null);
          setVaultMode(null);
        }
      } finally {
        if (!cancelled) {
          setUserLoading(false);
          userValidated.current = true;
        }
      }
    }

    async function initAdmin() {
      const stored = getStoredAdminSession();
      if (!stored) {
        if (!cancelled) {
          setAdmin(null);
          setAdminLoading(false);
        }
        return;
      }

      if (!cancelled) {
        setAdmin(stored.admin);
      }

      try {
        const res = await adminAPI.me();
        if (!cancelled && res.data.success) {
          setAdmin(res.data.admin);
          saveAdminSession({ token: stored.token, admin: res.data.admin });
        }
      } catch {
        if (!cancelled) {
          clearAdminSession();
          setAdmin(null);
        }
      } finally {
        if (!cancelled) {
          setAdminLoading(false);
          adminValidated.current = true;
        }
      }
    }

    initUser();
    initAdmin();

    return () => {
      cancelled = true;
    };
  }, []);

  // Cross-tab sync: only update matching role, never clear the other
  useEffect(() => {
    function onStorage(e) {
      if (!e.key) return;

      if (
        e.key === 'sdv_user_token' ||
        e.key === 'sdv_user_data' ||
        e.key === 'sdv_user_vault_mode'
      ) {
        const stored = getStoredUserSession();
        if (stored) {
          setUser(stored.user);
          setVaultMode(stored.vaultMode);
        } else {
          setUser(null);
          setVaultMode(null);
        }
      }

      if (e.key === 'sdv_admin_token' || e.key === 'sdv_admin_data') {
        const stored = getStoredAdminSession();
        if (stored) {
          setAdmin(stored.admin);
        } else {
          setAdmin(null);
        }
      }
    }

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const loginUser = useCallback(async (email, password) => {
    const res = await authAPI.userLogin({ email, password });
    if (res.data.success) {
      saveUserSession({
        token: res.data.token,
        user: res.data.user,
        vaultMode: res.data.vaultMode,
      });
      setUser(res.data.user);
      setVaultMode(res.data.vaultMode);
      setUserLoading(false);
    }
    return res.data;
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const res = await authAPI.adminLogin({ email, password });
    if (res.data.success) {
      saveAdminSession({
        token: res.data.token,
        admin: res.data.admin,
      });
      setAdmin(res.data.admin);
      setAdminLoading(false);
    }
    return res.data;
  }, []);

  const registerUser = useCallback(async (data) => {
    const res = await authAPI.register(data);
    return res.data;
  }, []);

  const logoutUser = useCallback(async () => {
    try {
      await userAPI.logout();
    } catch {
      /* ignore */
    }
    clearUserSession();
    setUser(null);
    setVaultMode(null);
  }, []);

  const logoutAdmin = useCallback(async () => {
    try {
      await adminAPI.logout();
    } catch {
      /* ignore */
    }
    clearAdminSession();
    setAdmin(null);
  }, []);

  const updateUserLocal = useCallback((nextUser) => {
    setUser(nextUser);
    const token = localStorage.getItem('sdv_user_token');
    if (token && nextUser) {
      saveUserSession({ token, user: nextUser, vaultMode });
    }
  }, [vaultMode]);

  const value = {
    user,
    vaultMode,
    admin,
    userLoading,
    adminLoading,
    isUserAuthenticated: Boolean(user),
    isAdminAuthenticated: Boolean(admin),
    loginUser,
    loginAdmin,
    registerUser,
    logoutUser,
    logoutAdmin,
    updateUserLocal,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
