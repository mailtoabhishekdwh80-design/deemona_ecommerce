import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Auth } from '../api/index.js';

const AuthCtx = createContext(null);

// Decode JWT payload without verification
const decodeJWT = token => {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/')));
  } catch { return {}; }
};



export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // Boot: restore session from localStorage
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      (() => {
          const decoded = decodeJWT(token);
          const isAdminToken = decoded.role && ['admin','super_admin','manager','support'].includes(decoded.role);
          const meCall = isAdminToken ? Auth.adminMe() : Auth.me();
          return meCall.then(d => {
            const userData = d.data.admin || d.data.customer || d.data || {};
            if (!userData.role) userData.role = decoded.role;
            if (decoded.scope === '2fa_setup') userData.setupOnly = true;
            if (!userData.email) userData.email = decoded.email;
            if (!userData.FirstName) userData.FirstName = decoded.email?.split('@')[0] || 'Admin';
            setUser(userData);
          });
        })()
        .catch(() => { localStorage.removeItem('access_token'); localStorage.removeItem('refresh_token'); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Stores the session the server returned and sets the signed-in user.
  const finishLogin = (d) => {
    if (d.data?.requires2FA) return { requires2FA: true };
    localStorage.setItem('access_token',  d.data.accessToken);
    if (d.data.refreshToken) localStorage.setItem('refresh_token', d.data.refreshToken); else localStorage.removeItem('refresh_token');
    let userData = d.data.customer || d.data.admin || {};
    const decoded = d.data.accessToken ? decodeJWT(d.data.accessToken) : {};
    if (!userData.email && d.data.accessToken) {
      userData = { ...userData, ...decoded, id: decoded.id, email: decoded.email, role: decoded.role, FirstName: decoded.email?.split('@')[0] || 'Admin' };
    }
    if (decoded.scope === '2fa_setup') userData = { ...userData, role: decoded.role || userData.role, setupOnly: true };
    setUser(userData);
    return d.data;
  };

  const login = useCallback(async (email, password, totpCode) => {
    let d;
    try {
      d = await Auth.adminLogin({ email, password, ...(totpCode && { totpCode }) });
    } catch (err) {
      // Only "not an admin account" falls through to the customer sign-in. A wrong 2FA code, a locked account
      // or an inactive admin must show its own message instead of being retried as a customer.
      const notAdmin = err?.error === 'Invalid credentials';
      if (!notAdmin && err?.error) throw err;
      d = await Auth.login({ email, password, ...(totpCode && { totpCode }) });
    }
    return finishLogin(d);
  }, []);

  // Customer-only sign-in (used by the Deemona AI chat card): never tries the admin login.
  const loginCustomer = useCallback(async (email, password, totpCode) => {
    const d = await Auth.login({ email, password, ...(totpCode && { totpCode }) });
    return finishLogin(d);
  }, []);

  const register = useCallback(async body => {
    const d = await Auth.register(body);
    localStorage.setItem('access_token',  d.data.accessToken);
    localStorage.setItem('refresh_token', d.data.refreshToken);
    setUser(d.data.customer);
    return d.data;
  }, []);

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('refresh_token');
    try { await Auth.logout({ refreshToken: refresh }); } catch {}
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  }, []);

  const updateUser = useCallback(data => setUser(prev => ({ ...prev, ...data })), []);
  // After two-factor setup: swap the setup-only session for the full one the server returned.
  const adoptSession = useCallback(({ accessToken, refreshToken }) => {
    if (!accessToken) return;
    localStorage.setItem('access_token', accessToken);
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
    setUser(prev => ({ ...prev, setupOnly: false }));
  }, []);

  const isAdmin  = user?.role && ['admin','super_admin','manager','support'].includes(user.role);
  const isAuthed = !!user;

  return (
    <AuthCtx.Provider value={{ user, loading, isAuthed, isAdmin, login, loginCustomer, register, logout, updateUser, adoptSession }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
