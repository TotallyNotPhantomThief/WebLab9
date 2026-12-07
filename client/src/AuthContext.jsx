import { createContext, useContext, useEffect, useState } from 'react';
import * as authApi from './api/auth.js';
import { setAuthToken, setUnauthorizedHandler } from './api/request.js';
const STORAGE_KEY = 'readinglist-session';
const AuthContext = createContext(null);
function readSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.token === 'string' && saved.user) {
      return { token: saved.token, user: saved.user };
    }
  } catch {
  }
  return null;
}
function saveSession(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
  }
}
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const saved = readSession();
    setAuthToken(saved ? saved.token : null);
    return saved;
  });
  const [notice, setNotice] = useState('');
  function logout() {
    saveSession(null);
    setAuthToken(null);
    setSession(null);
  }
  useEffect(() => {
    setUnauthorizedHandler(() => {
      saveSession(null);
      setAuthToken(null);
      setSession(null);
      setNotice('Your session has expired. Please log in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  async function login(email, password) {
    const { token, user } = await authApi.login(email, password);
    const next = { token, user };
    saveSession(next);
    setAuthToken(token);
    setSession(next);
    setNotice('');
  }
  async function register(email, password) {
    await authApi.register(email, password);
    await login(email, password); 
  }
  const value = {
    user: session ? session.user : null,
    token: session ? session.token : null,
    notice,
    clearNotice: () => setNotice(''),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}