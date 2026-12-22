import React from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Dna, Activity, Scan, Box, ShieldCheck, FileBarChart, User, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_MODULES } from '../data/platformData';
import { Card3D } from '../components/Card3D';

const iconMap = {
  Dna,
  Scan,
  Activity,
  Box,
  ShieldCheck,
  FileBarChart,
};

export function DashboardPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', background: '#EAF5F1' }}>
        <div style={{ color: '#075B55', fontWeight: 600 }}>Loading dashboard...</div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const displayName = user?.user_metadata?.full_name || user.email?.split('@')[0] || 'Researcher';
  const role = user?.user_metadata?.role || 'Computational Researcher';

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <main
      style={{
        minHeight: 'calc(100vh - 74px)',
        background: 'linear-gradient(180deg, #075B55 0%, #087F73 220px, #EAF5F1 220px, #EAF5F1 100%)',
        padding: '44px 0 80px',
      }}
    >
      <div className="container">
        {/* Top Welcome Card */}
        <div
          className="glass-dark"
          style={{
            borderRadius: '24px',
            padding: '32px',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px',
            marginBottom: '32px',
          }}
        >
          <div>
            <span className="eyebrow eyebrow-dark">Research Workspace</span>
            <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', marginTop: '12px' }}>
              Welcome, {displayName}
            </h1>
            <p style={{ color: 'rgba(234, 245, 241, 0.85)', marginTop: '6px', fontSize: '0.96rem' }}>
              {role} · {user.email}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/profile" className="btn btn-outline-light">
              <User size={16} />
              My Profile
            </Link>
            <button onClick={handleLogout} className="btn btn-mint">
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>

        {/* Platform Modules Quick Access */}
        <div style={{ marginBottom: '20px' }}>
          <h2 className="font-display" style={{ fontSize: '1.4rem', color: '#173C3A' }}>
            Computational Research Modules
          </h2>
          <p style={{ color: 'rgba(23, 60, 58, 0.72)', fontSize: '0.95rem', marginTop: '4px' }}>
            Launch any analytical environment to inspect sequences, organ tropism, and structural targets.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '20px',
          }}
        >
          {PLATFORM_MODULES.map((mod, idx) => {
            const Icon = iconMap[mod.icon] || Dna;
            return (
              <Card3D
                key={mod.slug}
                delay={idx * 0.06}
                useViewport={false}
                className="card-elevated"
                style={{
                  padding: '26px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px',
                }}
              >
                <div>
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      background: '#EAF5F1',
                      color: '#087F73',
                      display: 'grid',
                      placeItems: 'center',
                      marginBottom: '16px',
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="font-display" style={{ fontSize: '1.16rem', color: '#173C3A', marginBottom: '8px' }}>
                    {mod.title}
                  </h3>
                  <p style={{ color: 'rgba(23, 60, 58, 0.72)', fontSize: '0.92rem', lineHeight: 1.6 }}>
                    {mod.description}
                  </p>
                </div>
                <Link to={`/modules/${mod.slug}`} className="btn btn-outline-dark" style={{ alignSelf: 'flex-start' }}>
                  Explore Module
                  <ArrowRight size={15} />
                </Link>
              </Card3D>
            );
          })}
        </div>
      </div>
    </main>
  );
}
