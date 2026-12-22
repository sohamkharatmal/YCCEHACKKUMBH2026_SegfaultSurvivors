import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { User, Mail, Building2, Briefcase, LogOut, Save, CheckCircle2, AlertCircle, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card3D } from '../components/Card3D';

export function ProfilePage() {
  const { user, loading, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const initialName = user?.user_metadata?.full_name || '';
  const initialAffiliation = user?.user_metadata?.affiliation || '';
  const initialRole = user?.user_metadata?.role || 'Computational Researcher';

  const [fullName, setFullName] = useState(initialName);
  const [affiliation, setAffiliation] = useState(initialAffiliation);
  const [role, setRole] = useState(initialRole);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  if (loading) {
    return (
      <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', background: '#EAF5F1' }}>
        <div style={{ color: '#075B55', fontWeight: 600 }}>Loading profile...</div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const initials = (fullName || user.email || 'PP')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    const { error: updateError } = await updateProfile({ fullName, affiliation, role });
    setSaving(false);

    if (updateError) {
      setError(updateError.message || 'Could not update profile.');
    } else {
      setStatusMsg('Profile updated successfully.');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <main
      className="bio-grid-bg"
      style={{
        minHeight: 'calc(100vh - 74px)',
        backgroundColor: '#EAF5F1',
        padding: '48px 20px 80px',
      }}
    >
      <div className="container" style={{ maxWidth: '820px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span className="eyebrow">Researcher Profile</span>
            <h1 className="font-display" style={{ fontSize: '2rem', color: '#173C3A', marginTop: '10px' }}>
              My Profile
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Link to="/dashboard" className="btn btn-outline-dark">
              <LayoutDashboard size={16} />
              Dashboard
            </Link>
            <button onClick={handleLogout} className="btn btn-primary">
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>

        <Card3D useViewport={false} tilt={false} className="card-elevated" style={{ padding: '36px', background: '#FFFFFF' }}>
          {/* Identity Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '20px',
              paddingBottom: '28px',
              marginBottom: '28px',
              borderBottom: '1px solid rgba(8, 127, 115, 0.14)',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #087F73 0%, #075B55 100%)',
                color: '#FFFFFF',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '1.45rem',
              }}
            >
              {initials}
            </div>
            <div>
              <h2 className="font-display" style={{ fontSize: '1.35rem', color: '#173C3A' }}>
                {fullName || 'PathoPredict Researcher'}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'rgba(23, 60, 58, 0.72)', fontSize: '0.92rem', marginTop: '4px' }}>
                <Mail size={15} />
                <span>{user.email}</span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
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
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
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
              <CheckCircle2 size={18} />
              <span>{statusMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'grid', gap: '20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
              <div>
                <label htmlFor="profile-name" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}>
                  Full Name
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(23, 60, 58, 0.45)' }} />
                  <input
                    id="profile-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-email" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(23, 60, 58, 0.45)' }} />
                  <input
                    id="profile-email"
                    type="email"
                    value={user.email || ''}
                    disabled
                    className="input-field"
                    style={{ paddingLeft: '40px', background: '#EAF5F1', color: 'rgba(23, 60, 58, 0.7)' }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
              <div>
                <label htmlFor="profile-role" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}>
                  Research Role
                </label>
                <div style={{ position: 'relative' }}>
                  <Briefcase size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(23, 60, 58, 0.45)' }} />
                  <input
                    id="profile-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Computational Biologist"
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-affiliation" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 600, color: '#173C3A', marginBottom: '6px' }}>
                  Institution / Laboratory
                </label>
                <div style={{ position: 'relative' }}>
                  <Building2 size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(23, 60, 58, 0.45)' }} />
                  <input
                    id="profile-affiliation"
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="Optional institution name"
                    className="input-field"
                    style={{ paddingLeft: '40px' }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </Card3D>
      </div>
    </main>
  );
}
