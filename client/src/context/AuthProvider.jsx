import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api/axios.js';
import { AuthContext } from './auth-context.js';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

    // Restore session on page load (cookie is sent automatically).
   // A temporary network or server (5xx) error, e.g. while the backend restarts, is retried a few times before giving up.
   useEffect(() => {
    let cancelled = false;
    const restoreSession = async () => {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await api.get('/auth/me');
          if (!cancelled) setUser(res.data.user);
          break;
        } catch (err) {
          const serverProblem = !err.response || err.response.status >= 500;
          if (serverProblem && attempt < 3) {
            await new Promise((resolve) => setTimeout(resolve, 3000));
            if (cancelled) return;
          } else {
            if (!cancelled) setUser(null);
            break;
          }
        }
      }
      if (!cancelled) setLoading(false);
    };
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}