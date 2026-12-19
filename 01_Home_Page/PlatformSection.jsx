import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dna, Scan, Activity, Box, ShieldCheck, ArrowRight } from 'lucide-react';
import { PLATFORM_MODULES } from '../../data/platformData';

const iconMap = {
  Dna,
  Scan,
  Activity,
  Box,
  ShieldCheck,
};

export function PlatformSection() {
  return (
    <section
      id="platform"
      className="section-pad bio-grid-bg"
      style={{ backgroundColor: '#EAF5F1' }}
    >
      <div className="container">
        <div className="section-header centered">
          <span className="eyebrow">Platform &amp; Capabilities</span>
          <h2 className="section-title">Five Integrated Research Modules</h2>
          <p className="section-subtitle">
            Each computational module provides dedicated analytical views for sequence inspection,
            receptor tropism, kinetic simulation, and structural protein exploration.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
          }}
        >
          {PLATFORM_MODULES.map((mod, idx) => {
            const Icon = iconMap[mod.icon] || Dna;
            return (
              <motion.article
                key={mod.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="card-elevated"
                style={{
                  padding: '30px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '22px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '20px',
                    }}
                  >
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '16px',
                        background: 'linear-gradient(135deg, #087F73 0%, #075B55 100%)',
                        color: '#FFFFFF',
                        display: 'grid',
                        placeItems: 'center',
                        boxShadow: '0 10px 22px -6px rgba(7, 91, 85, 0.36)',
                      }}
                    >
                      <Icon size={24} />
                    </div>
                    <span
                      className="mono-tag"
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        background: '#EAF5F1',
                        color: '#075B55',
                        border: '1px solid rgba(8, 127, 115, 0.18)',
                        fontWeight: 600,
                      }}
                    >
                      {mod.tag}
                    </span>
                  </div>

                  <h3
                    className="font-display"
                    style={{ fontSize: '1.28rem', color: '#173C3A', marginBottom: '10px', fontWeight: 700 }}
                  >
                    {mod.title}
                  </h3>

                  <p
                    style={{
                      fontSize: '0.95rem',
                      color: 'rgba(23, 60, 58, 0.74)',
                      lineHeight: 1.65,
                      marginBottom: '16px',
                    }}
                  >
                    {mod.description}
                  </p>

                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
                    {mod.capabilities.map((cap) => (
                      <li
                        key={cap}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '0.86rem',
                          color: 'rgba(23, 60, 58, 0.8)',
                        }}
                      >
                        <span
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background: '#087F73',
                            flexShrink: 0,
                          }}
                        />
                        {cap}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/modules/${mod.slug}`}
                  className="btn btn-primary"
                  style={{ alignSelf: 'flex-start', padding: '10px 20px', fontSize: '0.9rem' }}
                >
                  Explore
                  <ArrowRight size={16} />
                </Link>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
