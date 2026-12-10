import React, { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'vso_auth_user';
const USERS_KEY = 'vso_users';
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';

function normalizeUser(raw) {
  if (!raw) return null;
  return {
    ...raw,
    plan_type: raw.plan_type || 'free',
    videos_used: typeof raw.videos_used === 'number' ? raw.videos_used : 0,
    free_video_limit: typeof raw.free_video_limit === 'number' ? raw.free_video_limit : 5,
    pro_activated_at: raw.pro_activated_at || null,
  };
}

function readUserFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

function readUsersTable() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw).map(normalizeUser) : [];
  } catch {
    return [];
  }
}

function writeUsersTable(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function persistLocalUser(updatedUser) {
  const normalized = normalizeUser(updatedUser);
  const users = readUsersTable();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalized.email.toLowerCase());
  if (idx >= 0) {
    users[idx] = normalized;
  } else {
    users.push(normalized);
  }
  writeUsersTable(users);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const checkAuthRef = useRef(null);

  const checkAuth = useCallback(async () => {
    if (BACKEND_URL) {
      try {
        const res = await fetch(`${BACKEND_URL}/api/v1/auth/me`, { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          const freshUser = normalizeUser(data.user || data);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
          setLoading(false);
          return;
        }
      } catch {
        // Fallback to cached user if backend is unreachable
      }
    }
    const cached = readUserFromStorage();
    if (cached) {
      const users = readUsersTable();
      const latest = users.find((u) => u.email.toLowerCase() === cached.email.toLowerCase());
      setUser(latest || cached);
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  // Store checkAuth in ref for use in other functions
  checkAuthRef.current = checkAuth;

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (BACKEND_URL) {
      const res = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Invalid email or password');
      }
      const data = await res.json();
      const sessionUser = normalizeUser(data.user || data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
      setUser(sessionUser);
      return sessionUser;
    }

    const users = readUsersTable();
    const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const record = persistLocalUser(
      existing || {
        id: `local_${Date.now()}`,
        email: normalizedEmail,
        name: normalizedEmail.split('@')[0] || 'User',
        auth_provider: 'email',
        plan_type: 'free',
        videos_used: 0,
        free_video_limit: 5,
      }
    );
    setUser(record);
    return record;
  };

  const register = async (email, password, name) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (BACKEND_URL) {
      const res = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: normalizedEmail, password, name }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Registration failed');
      }
      const data = await res.json();
      const sessionUser = normalizeUser(data.user || data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
      setUser(sessionUser);
      return sessionUser;
    }

    const users = readUsersTable();
    const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const record = persistLocalUser(
      existing || {
        id: `local_${Date.now()}`,
        email: normalizedEmail,
        name: name?.trim() ? name.trim() : normalizedEmail.split('@')[0] || 'User',
        auth_provider: 'email',
        plan_type: 'free',
        videos_used: 0,
        free_video_limit: 5,
      }
    );
    setUser(record);
    return record;
  };

  const loginWithGoogle = async (googleUser) => {
    const email = (googleUser?.email || 'google.user@gmail.com').trim().toLowerCase();
    const name = googleUser?.name?.trim() || email.split('@')[0] || 'Google User';

    if (BACKEND_URL) {
      const res = await fetch(`${BACKEND_URL}/api/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          name,
          id_token: googleUser?.id_token || null,
        }),
      });
      if (!res.ok) {
        throw new Error('Google authentication failed');
      }
      const data = await res.json();
      const sessionUser = normalizeUser(data.user || data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
      setUser(sessionUser);
      return sessionUser;
    }

    const users = readUsersTable();
    const existing = users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
      setUser(existing);
      return { ...existing, isNewUser: false };
    }

    const newUser = persistLocalUser({
      id: `google_${Date.now()}`,
      email,
      name,
      auth_provider: 'google',
      plan_type: 'free',
      videos_used: 0,
      free_video_limit: 5,
    });
    setUser(newUser);
    return { ...newUser, isNewUser: true };
  };

  const runPipelineWithQuota = async (payload = {}) => {
    if (!user) return { allowed: false, code: 'UNAUTHENTICATED' };

    // Always use backend for quota enforcement to avoid race conditions
    if (BACKEND_URL) {
      const formData = new FormData();
      if (payload.file) formData.append('file', payload.file);
      if (payload.video_id) formData.append('video_id', String(payload.video_id));
      formData.append('algorithm', payload.algorithm || 'kalman');
      formData.append('strength', String(payload.strength ?? 0.8));
      formData.append('confidence_threshold', String(payload.confidence_threshold ?? 0.7));
      formData.append('iou_threshold', String(payload.iou_threshold ?? 0.5));

      const res = await fetch(`${BACKEND_URL}/api/v1/pipeline/process`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (res.status === 402 || res.status === 403) {
        const err = await res.json().catch(() => ({}));
        const detail = err.detail || err;
        return {
          allowed: false,
          code: detail.code || 'FREE_LIMIT_REACHED',
          message: detail.message || 'Free trial limit of 5 videos reached.',
        };
      }
      if (!res.ok) {
        throw new Error('Pipeline request failed');
      }
      const data = await res.json();
      if (data.user) {
        const updated = normalizeUser(data.user);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        setUser(updated);
        return { allowed: true, user: updated };
      }
      return { allowed: true, user };
    }

    // Local fallback - only when no backend configured
    // Note: This has a race condition in concurrent scenarios
    if (user.plan_type === 'pro') {
      return { allowed: true, user };
    }

    const limit = user.free_video_limit || 5;
    if ((user.videos_used || 0) >= limit) {
      return {
        allowed: false,
        code: 'FREE_LIMIT_REACHED',
        message: `You have used all ${limit} free trial videos. Upgrade to Pro for unlimited processing.`,
      };
    }

    const updated = persistLocalUser({
      ...user,
      videos_used: (user.videos_used || 0) + 1,
    });
    setUser(updated);
    return { allowed: true, user: updated };
  };

  const upgradeToPro = async () => {
    if (!user) return null;

    if (BACKEND_URL) {
      const res = await fetch(`${BACKEND_URL}/api/v1/billing/upgrade-pro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error('Upgrade failed');
      }
      const data = await res.json();
      const updated = normalizeUser(data.user || data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setUser(updated);
      return updated;
    }

    const updated = persistLocalUser({
      ...user,
      plan_type: 'pro',
      pro_activated_at: new Date().toISOString(),
    });
    setUser(updated);
    return updated;
  };

  const logout = async () => {
    if (BACKEND_URL) {
      await fetch(`${BACKEND_URL}/api/v1/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        runPipelineWithQuota,
        upgradeToPro,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
