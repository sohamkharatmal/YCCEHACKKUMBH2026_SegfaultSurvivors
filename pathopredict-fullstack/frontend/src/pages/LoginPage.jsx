import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle2, ArrowRight, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DnaLogo } from '../components/DnaLogo';

export function LoginPage() {
  const { user, isConfigured, signIn, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotMode, setForgotMode] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const validateEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (forgotMode) {
      setSubmitting(true);
      const { error: resetError } = await resetPassword(email);
      setSubmitting(false);
      if (resetError) {
        setError(resetError.message);
      } else {
        setSuccessMsg('Password reset instructions have been sent to your email address.');
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn({ email, password, rememberMe });
    setSubmitting(false);

    if (signInError) {
      setError(signInError.message || 'Unable to sign in. Please verify your credentials.');
      return;
    }

    navigate('/dashboard');
  };

  return (
    <main
      className="bio-grid-bg"
      style={{
        minHeight: 'calc(100vh - 74px)',
        backgroundColor: '#EAF5F1',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
      }}
    >
      <div
        className="card-elevated"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '40px 36px',
          background: '#FFFFFF',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '14px' }}>
            <DnaLogo size={44} />
          </div>
          <h1 className="font-display" style={{ fontSize: '1.75rem', color: '#173C3A', fontWeight: 700 }}>
            {forgotMode ? 'Reset Password' : 'Welcome Back'}
          </h1>
          <p style={{ color: 'rgba(23, 60, 58, 0.7)', fontSize: '0.94rem', marginTop: '6px' }}>
            {forgotMode
              ? 'Enter your email to receive password reset instructions.'
              : 'Sign in to access your PathoPredict research workspace.'}
          </p>
        </div>

        {!isConfigured && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#EAF5F1',
              border: '1px solid rgba(8, 127, 115, 0.28)',
              color: '#075B55',
              fontSize: '0.84rem',
              marginBottom: '20px',
              lineHeight: 1.5,
            }}
          >
            <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Supabase Auth Setup Required:</strong> Configure{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code>.env</code> to enable live authentication.
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#991B1B',
              fontSize: '0.88rem',
              marginBottom: '20px',
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#EAF5F1',
              border: '1px solid #BDE5DC',
              color: '#075B55',
              fontSize: '0.88rem',
              marginBottom: '20px',
            }}
          >
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '18px' }}>
          <div>
            <label
              htmlFor="login-email"
              style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}
            >
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={17}
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'rgba(23, 60, 58, 0.45)',
                }}
              />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="researcher@institute.org"
                className="input-field"
                style={{ paddingLeft: '42px' }}
                autoComplete="email"
                required
              />
            </div>
          </div>

          {!forgotMode && (
            <div>
              <label
                htmlFor="login-password"
                style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}
              >
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={17}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'rgba(23, 60, 58, 0.45)',
                  }}
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field"
                  style={{ paddingLeft: '42px', paddingRight: '44px' }}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'rgba(23, 60, 58, 0.55)',
                    padding: '4px',
                    display: 'flex',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

          {!forgotMode && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.86rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#173C3A' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: '#087F73', width: '16px', height: '16px' }}
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError('');
                  setSuccessMsg('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#087F73',
                  fontWeight: 600,
                  padding: 0,
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', marginTop: '4px' }}>
            {submitting
              ? forgotMode
                ? 'Sending Reset Link...'
                : 'Signing In...'
              : forgotMode
                ? 'Send Reset Link'
                : 'Login'}
            <ArrowRight size={17} />
          </button>

          {forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
                setSuccessMsg('');
              }}
              className="btn btn-outline-dark"
              style={{ width: '100%' }}
            >
              Back to Login
            </button>
          )}
        </form>

        <div
          style={{
            marginTop: '24px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(8, 127, 115, 0.14)',
            textAlign: 'center',
            fontSize: '0.9rem',
            color: 'rgba(23, 60, 58, 0.72)',
          }}
        >
          Don&apos;t have an account?{' '}
          <Link to="/signup" style={{ color: '#087F73', fontWeight: 600 }}>
            Sign Up
          </Link>
        </div>
      </div>
    </main>
  );
}
