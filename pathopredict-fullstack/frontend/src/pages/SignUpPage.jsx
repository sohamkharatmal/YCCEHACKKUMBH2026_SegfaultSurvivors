import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DnaLogo } from '../components/DnaLogo';
import { Card3D } from '../components/Card3D';

export function SignUpPage() {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { data, error: signUpError } = await signUp({ fullName, email, password });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message || 'Unable to create account.');
      return;
    }

    // Redirect back to Login page so the user must sign in with their registered account
    setSuccessMsg(
      data?.message || 'Account created! Redirecting you to the login page...'
    );
    navigate('/login', {
      replace: true,
      state: {
        registeredEmail: email.trim().toLowerCase(),
        registeredName: fullName.trim(),
        signupSuccess: true,
      },
    });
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
      <Card3D
        useViewport={false}
        tilt={false}
        className="card-elevated"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '40px 36px',
          background: '#FFFFFF',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '14px' }}>
            <DnaLogo size={44} />
          </div>
          <h1 className="font-display" style={{ fontSize: '1.75rem', color: '#173C3A', fontWeight: 700 }}>
            Create Your Account
          </h1>
          <p style={{ color: 'rgba(23, 60, 58, 0.7)', fontSize: '0.94rem', marginTop: '6px' }}>
            Join PathoPredict to save sequence analyses and explore computational modules.
          </p>
        </div>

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

        <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label
              htmlFor="signup-name"
              style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}
            >
              Full Name
            </label>
            <div style={{ position: 'relative' }}>
              <User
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
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Maya Lin"
                className="input-field"
                style={{ paddingLeft: '42px' }}
                autoComplete="name"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-email"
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
                id="signup-email"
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

          <div>
            <label
              htmlFor="signup-password"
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
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="input-field"
                style={{ paddingLeft: '42px', paddingRight: '44px' }}
                autoComplete="new-password"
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

          <div>
            <label
              htmlFor="signup-confirm"
              style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}
            >
              Confirm Password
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
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="input-field"
                style={{ paddingLeft: '42px' }}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', marginTop: '6px' }}>
            {submitting ? 'Creating Account...' : 'Create Account'}
            <ArrowRight size={17} />
          </button>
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
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#087F73', fontWeight: 600 }}>
            Login
          </Link>
        </div>
      </Card3D>
    </main>
  );
}
