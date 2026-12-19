import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { request } from '../api';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const AUTH_KEY = 'strelema.auth.v1';
const readAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } };

export function AppProvider({ children }) {
  const [auth, setAuth] = useState(readAuth);
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [analyticsError, setAnalyticsError] = useState('');
  const [dataVersion, setDataVersion] = useState(0); // bump after any write to refetch dependants
  const [reloadKey, setReloadKey] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [loginOpen, setLoginOpen] = useState(false);

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    setOverviewError('');
    request('/api/constituency', { signal: ctrl.signal }).then(setOverview)
      .catch((e) => e.name !== 'AbortError' && setOverviewError(e.message));
    return () => ctrl.abort();
  }, [reloadKey]);

  useEffect(() => {
    const ctrl = new AbortController();
    setAnalyticsError('');
    request('/api/analytics', { signal: ctrl.signal }).then(setAnalytics)
      .catch((e) => e.name !== 'AbortError' && setAnalyticsError(e.message));
    return () => ctrl.abort();
  }, [dataVersion, reloadKey]);

  const login = useCallback(async (username, password) => {
    const res = await request('/api/auth/login', { method: 'POST', body: { username, password } });
    const next = { token: res.token, user: res.user };
    localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    setAuth(next);
    return res.user;
  }, []);

  const logout = useCallback(() => { localStorage.removeItem(AUTH_KEY); setAuth(null); }, []);
  const bumpData = useCallback(() => setDataVersion((v) => v + 1), []);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const value = useMemo(() => ({
    auth, login, logout, overview, overviewError, analytics, analyticsError, dataVersion, bumpData, reload,
    toasts, notify, loginOpen, setLoginOpen,
  }), [auth, login, logout, overview, overviewError, analytics, analyticsError, dataVersion, bumpData, reload, toasts, notify, loginOpen]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
