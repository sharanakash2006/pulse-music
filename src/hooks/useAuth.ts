import { useCallback, useEffect, useState } from 'react';
import type { UserAccount } from '../types/auth';

const TOKEN_KEY = 'pulse_auth_token_v1';
const USER_CACHE_KEY = 'pulse_auth_user_v1';
const STATIC_USERS_KEY = 'pulse_static_users_v1';

interface StaticUserRecord {
  user: UserAccount;
  password: string;
}

const AVATAR_COLORS = ['#1DB954', '#6366f1', '#ec4899', '#f59e0b', '#06b6d4', '#8b5cf6'];

function loadCachedUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as UserAccount) : null;
  } catch {
    return null;
  }
}

function loadToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function loadStaticUsers(): StaticUserRecord[] {
  try {
    const raw = localStorage.getItem(STATIC_USERS_KEY);
    return raw ? (JSON.parse(raw) as StaticUserRecord[]) : [];
  } catch {
    return [];
  }
}

function saveStaticUsers(users: StaticUserRecord[]) {
  try {
    localStorage.setItem(STATIC_USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json');
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(loadToken);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(loadCachedUser);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(() => {
    const t = loadToken();
    return Boolean(t && !t.startsWith('static-'));
  });

  // Verify existing token with server on boot (skip network check for static browser sessions)
  useEffect(() => {
    const savedToken = loadToken();
    if (!savedToken || savedToken.startsWith('static-')) {
      setIsCheckingAuth(false);
      return;
    }

    let cancelled = false;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then(async (res) => {
        if (!isJsonResponse(res)) {
          // Hosted on static pages where /api does not exist
          return;
        }
        if (!res.ok) throw new Error('Session expired');
        const data = (await res.json()) as { user: UserAccount };
        if (!cancelled) {
          setCurrentUser(data.user);
          localStorage.setItem(USER_CACHE_KEY, JSON.stringify(data.user));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          setCurrentUser(null);
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_CACHE_KEY);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingAuth(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const persistAuth = useCallback((nextToken: string, user: UserAccount) => {
    setToken(nextToken);
    setCurrentUser(user);
    try {
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  }, []);

  const login = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        if (isJsonResponse(res)) {
          const data = (await res.json()) as { token?: string; user?: UserAccount; error?: string };
          if (!res.ok || !data.token || !data.user) {
            return { ok: false, error: data.error || 'Invalid email or password.' };
          }
          persistAuth(data.token, data.user);
          return { ok: true };
        }
      } catch {
        // Static hosting fallback below
      }

      const normEmail = email.trim().toLowerCase();
      const users = loadStaticUsers();
      const match = users.find(
        (u) => u.user.email.toLowerCase() === normEmail && u.password === password,
      );
      if (!match) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      persistAuth(`static-${match.user.id}`, match.user);
      return { ok: true };
    },
    [persistAuth],
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanName) return { ok: false, error: 'Please enter your name.' };
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (password.length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters.' };
      }

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
        });
        if (isJsonResponse(res)) {
          const data = (await res.json()) as { token?: string; user?: UserAccount; error?: string };
          if (!res.ok || !data.token || !data.user) {
            return { ok: false, error: data.error || 'Could not create account.' };
          }
          persistAuth(data.token, data.user);
          return { ok: true };
        }
      } catch {
        // Static hosting fallback below
      }

      const users = loadStaticUsers();
      if (users.some((u) => u.user.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const user: UserAccount = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        email: cleanEmail,
        role: 'user',
        plan: 'premium',
        avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
        createdAt: Date.now(),
      };
      saveStaticUsers([...users, { user, password }]);
      persistAuth(`static-${user.id}`, user);
      return { ok: true };
    },
    [persistAuth],
  );

  const logout = useCallback(() => {
    setToken(null);
    setCurrentUser(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_CACHE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    token,
    currentUser,
    isOwner: currentUser?.role === 'owner',
    isCheckingAuth,
    login,
    register,
    logout,
  };
}
