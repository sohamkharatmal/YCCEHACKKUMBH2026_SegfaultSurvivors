import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async ({ email, password, rememberMe = true }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: {
          message:
            'Authentication backend is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
        },
      };
    }

    // Respect "Remember me" preference for session persistence marker
    if (!rememberMe) {
      sessionStorage.setItem('pathopredict_ephemeral_session', 'true');
    } else {
      sessionStorage.removeItem('pathopredict_ephemeral_session');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    return { data, error };
  };

  const signUp = async ({ fullName, email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: {
          message:
            'Authentication backend is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
        },
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role: 'Computational Researcher',
        },
      },
    });

    return { data, error };
  };

  const signOut = async () => {
    if (!isSupabaseConfigured || !supabase) return { error: null };
    sessionStorage.removeItem('pathopredict_ephemeral_session');
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const resetPassword = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: {
          message:
            'Authentication backend is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.',
        },
      };
    }

    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });

    return { data, error };
  };

  const updateProfile = async ({ fullName, affiliation, role }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: {
          message: 'Authentication backend is not configured.',
        },
      };
    }

    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        affiliation: affiliation?.trim() || '',
        role: role?.trim() || 'Computational Researcher',
      },
    });

    if (!error && data?.user) {
      setUser(data.user);
    }

    return { data, error };
  };

  const value = {
    user,
    session,
    loading,
    isConfigured: isSupabaseConfigured,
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
