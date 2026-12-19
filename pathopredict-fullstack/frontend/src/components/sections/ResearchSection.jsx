import React from 'react';
import { motion } from 'framer-motion';
import { GitBranch, Network, Shield } from 'lucide-react';
import { RESEARCH_AREAS } from '../../data/platformData';

const iconMap = {
  GitBranch,
  Network,
  Shield,
};

export function ResearchSection() {
  return (
    <section
      id="research"
      className="section-pad"
      style={{
        background: 'linear-gradient(180deg, #EAF5F1 0%, #FFFFFF 100%)',
      }}
    >
      <div className="container">
        <div className="section-header centered">
          <span className="eyebrow">Research &amp; Innovation</span>
          <h2 className="section-title">Scientific Domains of Exploration</h2>
          <p className="section-subtitle">
            PathoPredict supports exploratory computational research across three foundational
            pillars of pathogen biology without making clinical or diagnostic claims.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
          }}
        >
          {RESEARCH_AREAS.map((area, idx) => {
            const Icon = iconMap[area.icon] || GitBranch;
            return (
              <motion.article
                key={area.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="card-elevated"
                style={{
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '20px',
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
                        width: '50px',
                        height: '50px',
                        borderRadius: '14px',
                        background: '#EAF5F1',
                        color: '#087F73',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Icon size={23} />
                    </div>
                    <span
                      className="mono-tag"
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: '#EAF5F1',
                        color: '#075B55',
                        fontWeight: 600,
                      }}
                    >
                      {area.tag}
                    </span>
                  </div>

                  <h3
                    className="font-display"
                    style={{ fontSize: '1.24rem', color: '#173C3A', marginBottom: '12px', fontWeight: 700 }}
                  >
                    {area.title}
                  </h3>

                  <p style={{ fontSize: '0.95rem', color: 'rgba(23, 60, 58, 0.74)', lineHeight: 1.68 }}>
                    {area.description}
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: '14px',
                    borderTop: '1px solid rgba(8, 127, 115, 0.14)',
                    fontSize: '0.84rem',
                    color: '#087F73',
                    fontWeight: 600,
                  }}
                >
                  Focus: {area.focus}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
