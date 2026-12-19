import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'pathopredict_auth_token';

function getApiBase() {
  const custom = import.meta.env.VITE_API_BASE_URL?.trim();
  if (custom) return custom.replace(/\/+$/, '');
  return '';
}

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function storeToken(token, rememberMe = true) {
  try {
    if (rememberMe) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

function clearToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = readStoredToken();
    if (!token) {
      setLoading(false);
      return undefined;
    }

    fetch(`${getApiBase()}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!mounted) return;
        if (!res.ok) {
          clearToken();
          setUser(null);
          setSession(null);
          return;
        }
        const data = await res.json();
        setUser(data.user);
        setSession({ access_token: token });
      })
      .catch(() => {
        if (!mounted) return;
        // Keep loading complete cleanly if backend temporarily offline
        setUser(null);
        setSession(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async ({ email, password, rememberMe = true }) => {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          remember_me: Boolean(rememberMe),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: { message: data?.detail || 'Unable to sign in. Please check your credentials.' } };
      }

      storeToken(data.token, rememberMe);
      setSession({ access_token: data.token, expires_at: data.expires_at });
      setUser(data.user);
      return { data, error: null };
    } catch {
      return { error: { message: 'Could not reach the authentication server. Please try again.' } };
    }
  }, []);

  /**
   * Creates a new account in SQLite without auto-logging in, so the user
   * returns to /login and signs in with their registered credentials.
   */
  const signUp = useCallback(async ({ fullName, email, password }) => {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { data: null, error: { message: data?.detail || 'Unable to create account.' } };
      }
      return { data: { user: data.user, session: null, message: data.message }, error: null };
    } catch {
      return { data: null, error: { message: 'Could not reach the authentication server. Please try again.' } };
    }
  }, []);

  const signOut = useCallback(async () => {
    const token = readStoredToken();
    clearToken();
    setUser(null);
    setSession(null);
    if (token) {
      fetch(`${getApiBase()}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    return { error: null };
  }, []);

  const resetPassword = useCallback(async () => {
    return {
      error: {
        message:
          'Self-service email reset links are not configured on this server. Please sign in with your registered password or update it from your Profile once logged in.',
      },
    };
  }, []);

  const updateProfile = useCallback(async ({ fullName, affiliation, role }) => {
    const token = readStoredToken();
    if (!token) {
      return { error: { message: 'Please log in again to update your profile.' } };
    }
    try {
      const res = await fetch(`${getApiBase()}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: fullName.trim(),
          affiliation: affiliation?.trim() || '',
          role: role?.trim() || 'Computational Researcher',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: { message: data?.detail || 'Could not update profile.' } };
      }
      setUser(data.user);
      return { data, error: null };
    } catch {
      return { error: { message: 'Network error while updating profile.' } };
    }
  }, []);

  const value = {
    user,
    session,
    loading,
    isConfigured: true,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
