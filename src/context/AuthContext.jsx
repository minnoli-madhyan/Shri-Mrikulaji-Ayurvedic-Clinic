// src/context/AuthContext.jsx
// CHANGES from original:
//  - Added sendPasswordReset(email) – calls supabase.auth.resetPasswordForEmail()
//  - After login: patients → /, doctors → /doctor-dashboard, admins → /admin-dashboard
//  - signOut always → /

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

// Supabase keeps the session in localStorage under sb-<project>-auth-token. A sign-in link or
// redirect still carrying its token/code in the URL counts too, as Supabase is about to store it.
const hasStoredSession = () => {
  try {
    if (/access_token=|[?&]code=/.test(window.location.hash + window.location.search)) return true;
    return Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
  } catch {
    return true; // storage blocked: keep the safe default and wait for Supabase
  }
};

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [profile, setProfile] = useState(null);
  // No saved Supabase session in this browser means a guest: start as "not loading" so guests see
  // the final page at once (and it matches the prerendered HTML). Signed-in visitors still wait.
  const [loading, setLoading] = useState(hasStoredSession);
  const navigate = useNavigate();

  const fetchProfile = async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (!error) setProfile(data);
    return data;
  };

  /* ── Redirect based on role ─────────────────────────────────────────────
       Patients  → stay on the current page
       Doctors   → /doctor-dashboard
       Admins    → /admin-dashboard
  */
  const redirectByRole = (role) => {
    if (role === 'admin')  { navigate('/admin-dashboard',  { replace: true }); return; }
    if (role === 'doctor') { navigate('/doctor-dashboard', { replace: true }); return; }
    // Patients stay where they are, so a login started from the cart or the
    // booking page continues there instead of jumping to the homepage.
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async ({ email, password, name, phone }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name, phone } },   // role is assigned server-side
    });
    if (error || !data?.session) return { data, error };

    const prof = await fetchProfile(data.user.id);
    setUser(data.user);
    redirectByRole(prof?.role ?? 'patient');

    return { data, error: null };
  };

  const signIn = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.session) return { data, error };

    const prof = await fetchProfile(data.user.id);
    setUser(data.user);
    redirectByRole(prof?.role ?? 'patient');

    return { data, error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    navigate('/', { replace: true });
  };

  /**
   * sendPasswordReset
   * Triggers Supabase's built-in "reset password for email" flow.
   * Supabase sends an email with a magic link that redirects to
   * SITE_URL/reset-password  (configure in Supabase Dashboard).
   *
   * @param {string} email
   * @returns {{ error: Error|null }}
   */
  const sendPasswordReset = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const isAdmin   = profile?.role === 'admin';
  const isDoctor  = profile?.role === 'doctor';
  const isPatient = profile?.role === 'patient';

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      signUp, signIn, signOut,
      sendPasswordReset,
      isAdmin, isDoctor, isPatient,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
