import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, User, LayoutDashboard, LogOut, ChevronDown } from 'lucide-react';
import { DnaLogo } from './DnaLogo';
import { NAV_LINKS } from '../data/platformData';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active section highlighting on homepage
  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = NAV_LINKS.map((l) => l.sectionId);
    const observers = [];

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveSection(id);
            }
          });
        },
        { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 }
      );
      observer.observe(el);
      observers.push(observer);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, [location.pathname]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (e, item) => {
    e.preventDefault();
    setMenuOpen(false);
    const [path, hash] = item.href.split('#');
    if (location.pathname !== (path || '/')) {
      navigate(path || '/');
      setTimeout(() => {
        if (hash) {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
    } else if (hash) {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(item.sectionId);
    }
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMenuOpen(false);
    await signOut();
    navigate('/');
  };

  const fullName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Researcher';
  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        transition: 'all 0.28s ease',
        background: scrolled ? 'rgba(7, 91, 85, 0.92)' : 'rgba(7, 91, 85, 0.8)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderBottom: scrolled
          ? '1px solid rgba(189, 229, 220, 0.25)'
          : '1px solid rgba(189, 229, 220, 0.14)',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '74px',
          gap: '16px',
        }}
      >
        {/* Brand */}
        <Link
          to="/"
          onClick={() => setActiveSection('home')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '11px',
            color: '#FFFFFF',
          }}
        >
          <DnaLogo size={38} light />
          <span
            className="font-display"
            style={{ fontWeight: 700, fontSize: '1.2rem', letterSpacing: '-0.02em' }}
          >
            PathoPredict
          </span>
        </Link>

        {/* Desktop Links */}
        <nav aria-label="Primary navigation" className="nav-desktop">
          {NAV_LINKS.map((item) => {
            const isActive = location.pathname === '/' && activeSection === item.sectionId;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                style={{
                  color: isActive ? '#BDE5DC' : 'rgba(255, 255, 255, 0.86)',
                  fontSize: '0.92rem',
                  fontWeight: isActive ? 600 : 500,
                  padding: '6px 2px',
                  borderBottom: isActive ? '2px solid #BDE5DC' : '2px solid transparent',
                  transition: 'color 0.2s ease, border-color 0.2s ease',
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Auth Controls / Profile Avatar */}
        <div className="nav-actions-desktop">
          {user ? (
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-label="Open user menu"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '5px 12px 5px 5px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(189, 229, 220, 0.32)',
                  color: '#FFFFFF',
                }}
              >
                <span
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: '#BDE5DC',
                    color: '#075B55',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                  }}
                >
                  {initials}
                </span>
                <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{fullName.split(' ')[0]}</span>
                <ChevronDown size={15} />
              </button>

              {dropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 10px)',
                    width: '210px',
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1px solid rgba(8, 127, 115, 0.18)',
                    boxShadow: '0 18px 40px rgba(7, 91, 85, 0.22)',
                    padding: '8px',
                    zIndex: 60,
                  }}
                >
                  <div
                    style={{
                      padding: '8px 12px 10px',
                      borderBottom: '1px solid #EAF5F1',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#173C3A' }}>
                      {fullName}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'rgba(23, 60, 58, 0.65)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.email}
                    </div>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      color: '#173C3A',
                      fontSize: '0.88rem',
                      fontWeight: 500,
                    }}
                  >
                    <User size={16} color="#087F73" />
                    My Profile
                  </Link>

                  <Link
                    to="/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      color: '#173C3A',
                      fontSize: '0.88rem',
                      fontWeight: 500,
                    }}
                  >
                    <LayoutDashboard size={16} color="#087F73" />
                    Dashboard
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      background: 'none',
                      border: 'none',
                      color: '#991B1B',
                      fontSize: '0.88rem',
                      fontWeight: 500,
                      textAlign: 'left',
                    }}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                to="/login"
                className="btn btn-outline-light"
                style={{ padding: '9px 18px', fontSize: '0.88rem' }}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="btn btn-mint"
                style={{ padding: '9px 18px', fontSize: '0.88rem' }}
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="nav-mobile-btn"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          style={{
            background: 'rgba(189, 229, 220, 0.14)',
            border: '1px solid rgba(189, 229, 220, 0.3)',
            color: '#FFFFFF',
            borderRadius: '10px',
            padding: '8px',
            display: 'none',
          }}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div
          style={{
            background: 'rgba(7, 91, 85, 0.98)',
            borderTop: '1px solid rgba(189, 229, 220, 0.18)',
            padding: '18px 24px 26px',
            display: 'grid',
            gap: '12px',
          }}
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => handleNavClick(e, item)}
              style={{
                color: '#FFFFFF',
                padding: '8px 0',
                fontSize: '1rem',
                fontWeight: 500,
                borderBottom: '1px solid rgba(189, 229, 220, 0.12)',
              }}
            >
              {item.label}
            </a>
          ))}

          {user ? (
            <div style={{ display: 'grid', gap: '10px', marginTop: '8px' }}>
              <Link to="/profile" onClick={() => setMenuOpen(false)} className="btn btn-outline-light">
                My Profile
              </Link>
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="btn btn-mint">
                Dashboard
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-outline-light">
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn btn-outline-light" style={{ flex: 1 }}>
                Login
              </Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn btn-mint" style={{ flex: 1 }}>
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        .nav-desktop {
          display: flex;
          align-items: center;
          gap: 26px;
        }
        .nav-actions-desktop {
          display: flex;
          align-items: center;
        }
        @media (max-width: 980px) {
          .nav-desktop,
          .nav-actions-desktop {
            display: none !important;
          }
          .nav-mobile-btn {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  );
}
