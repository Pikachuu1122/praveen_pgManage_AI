import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { offlineApiService, TOKEN_KEY } from '../services/api';

const IS_NATIVE = Capacitor.isNativePlatform();
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const res = await offlineApiService.getCurrentUser();
    if (res && res.data) {
      setUser(res.data);
      return res.data;
    }
    return null;
  }, []);

  useEffect(() => {
    // Check for token in URL (from Google Auth redirect) - web only
    if (!IS_NATIVE) {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        localStorage.setItem(TOKEN_KEY, urlToken);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }

    // Check stored token
    const hasToken = IS_NATIVE
      ? (async () => {
          const { Preferences } = await import('@capacitor/preferences');
          const { value } = await Preferences.get({ key: 'auth_token' });
          return !!value;
        })()
      : !!localStorage.getItem(TOKEN_KEY);

    if (IS_NATIVE) {
      hasToken.then(tokenExists => {
        if (!tokenExists) {
          setLoading(false);
          return;
        }
        refreshUser().catch(() => setUser(null)).finally(() => setLoading(false));
      });
    } else {
      if (!localStorage.getItem(TOKEN_KEY)) {
        setLoading(false);
        return;
      }
      refreshUser().catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      }).finally(() => setLoading(false));
    }
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await offlineApiService.logout();
    if (IS_NATIVE) {
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.remove({ key: 'auth_token' });
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    localStorage.removeItem('pg_chat_session');
    setUser(null);
  }, []);

  // Any 401 from the API (expired token) signs the user out cleanly.
  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('pg:unauthorized', onUnauthorized);
    return () => window.removeEventListener('pg:unauthorized', onUnauthorized);
  }, [logout]);

  const startSession = async (token) => {
    if (IS_NATIVE) {
      const { Preferences } = await import('@capacitor/preferences');
      await Preferences.set({ key: 'auth_token', value: token });
    } else {
      localStorage.setItem(TOKEN_KEY, token);
    }
    return refreshUser();
  };

  const login = async (email, password) => {
    const res = await offlineApiService.login(email, password);
    if (res.success && res.data) {
      await startSession(res.data._id);
    }
    return res;
  };

  const register = async (userData) => {
    const res = await offlineApiService.register(userData);
    if (res.success && res.data) {
      await startSession(res.data._id);
    }
    return res;
  };

  return (
    <AuthContext.Provider value={{ user, setUser, refreshUser, login, register, logout, loading, isOwner: user?.role === 'owner' }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}