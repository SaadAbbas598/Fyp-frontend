import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { TOKEN_KEY } from '../config';

const USER_KEY = 'edd_user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw && sessionStorage.getItem(TOKEN_KEY) ? JSON.parse(raw) : null;
  });

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Re-validate a restored session once (the account may have been deactivated).
  useEffect(() => {
    if (!user) return;
    api.me().then(setUser).catch((e) => e.status === 401 && logout());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username, password) => {
    const { token, user: u } = await api.login(username, password);
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return u;
  };

  const hasRole = (...roles) => !!user && roles.includes(user.role);

  return <AuthContext.Provider value={{ user, login, logout, hasRole }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
