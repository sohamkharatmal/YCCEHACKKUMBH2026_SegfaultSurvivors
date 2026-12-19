import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DnaLogo } from './DnaLogo';
import { NAV_LINKS, PLATFORM_MODULES } from '../data/platformData';

export function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (e, href) => {
    e.preventDefault();
    const [path, hash] = href.split('#');
    if (location.pathname !== (path || '/')) {
      navigate(path || '/');
      setTimeout(() => {
        if (hash) {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
    } else if (hash) {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer
      id="contact"
      style={{
        background: 'linear-gradient(180deg, #075B55 0%, #043C38 100%)',
        color: '#FFFFFF',
        borderTop: '1px solid rgba(189, 229, 220, 0.18)',
        padding: '68px 0 32px',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '40px',
            marginBottom: '48px',
          }}
        >
          {/* Brand Column */}
          <div style={{ maxWidth: '340px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <DnaLogo size={38} light />
              <span className="font-display" style={{ fontWeight: 700, fontSize: '1.22rem' }}>
                PathoPredict
              </span>
            </div>
            <p
              className="font-display"
              style={{
                color: '#BDE5DC',
                fontSize: '1rem',
                fontWeight: 600,
                marginBottom: '12px',
              }}
            >
              “Exploring Pathogens. Understanding Biology.”
            </p>
            <p style={{ color: 'rgba(234, 245, 241, 0.78)', fontSize: '0.92rem', lineHeight: 1.65 }}>
              A computational pathogen research platform uniting sequence analysis, organ tropism
              exploration, and interactive 3D biological visualisation.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h4
              className="font-display"
              style={{ fontSize: '0.98rem', color: '#BDE5DC', marginBottom: '16px', fontWeight: 700 }}
            >
              Navigation
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    style={{
                      color: 'rgba(255, 255, 255, 0.82)',
                      fontSize: '0.92rem',
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Modules */}
          <div>
            <h4
              className="font-display"
              style={{ fontSize: '0.98rem', color: '#BDE5DC', marginBottom: '16px', fontWeight: 700 }}
            >
              Platform Modules
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
              {PLATFORM_MODULES.map((mod) => (
                <li key={mod.slug}>
                  <Link
                    to={`/modules/${mod.slug}`}
                    style={{
                      color: 'rgba(255, 255, 255, 0.82)',
                      fontSize: '0.92rem',
                    }}
                  >
                    {mod.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Research Disclaimer */}
          <div>
            <h4
              className="font-display"
              style={{ fontSize: '0.98rem', color: '#BDE5DC', marginBottom: '16px', fontWeight: 700 }}
            >
              Research Scope
            </h4>
            <p style={{ color: 'rgba(234, 245, 241, 0.76)', fontSize: '0.88rem', lineHeight: 1.65 }}>
              Designed for computational biology exploration and visual research workflows. Outputs
              and simulations are illustrative models and do not constitute clinical or diagnostic
              advice.
            </p>
          </div>
        </div>

        <div
          style={{
            paddingTop: '24px',
            borderTop: '1px solid rgba(189, 229, 220, 0.16)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            fontSize: '0.84rem',
            color: 'rgba(234, 245, 241, 0.72)',
          }}
        >
          <span>&copy; 2026 PathoPredict. All rights reserved.</span>
          <span>Computational Pathogen Research Platform</span>
        </div>
      </div>
    </footer>
  );
}
