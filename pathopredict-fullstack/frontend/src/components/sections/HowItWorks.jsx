import React from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, GitCompare, HeartPulse, Eye, ArrowRight } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../../data/platformData';

const iconMap = {
  UploadCloud,
  GitCompare,
  HeartPulse,
  Eye,
};

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section-pad" style={{ background: '#FFFFFF' }}>
      <div className="container">
        <div className="section-header centered">
          <span className="eyebrow">Workflow</span>
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">
            A structured four-step computational workflow from genetic sequence input to interactive
            biological visualisation.
          </p>
        </div>

        <div
          className="how-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '22px',
            position: 'relative',
          }}
        >
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = iconMap[item.icon] || UploadCloud;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                style={{
                  position: 'relative',
                  background: '#EAF5F1',
                  border: '1px solid rgba(8, 127, 115, 0.16)',
                  borderRadius: '22px',
                  padding: '28px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      background: '#FFFFFF',
                      color: '#087F73',
                      display: 'grid',
                      placeItems: 'center',
                      boxShadow: '0 8px 18px rgba(7, 91, 85, 0.08)',
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <span
                    className="mono-tag"
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#075B55',
                      background: '#BDE5DC',
                      padding: '4px 10px',
                      borderRadius: '999px',
                    }}
                  >
                    STEP {item.step}
                  </span>
                </div>

                <h3
                  className="font-display"
                  style={{ fontSize: '1.15rem', color: '#173C3A', fontWeight: 700, marginTop: '4px' }}
                >
                  {item.title}
                </h3>

                <p style={{ fontSize: '0.92rem', color: 'rgba(23, 60, 58, 0.75)', lineHeight: 1.6 }}>
                  {item.description}
                </p>

                {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                  <div
                    className="step-connector"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      right: '-18px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: '#087F73',
                      color: '#FFFFFF',
                      display: 'grid',
                      placeItems: 'center',
                      zIndex: 2,
                      boxShadow: '0 4px 12px rgba(7, 91, 85, 0.28)',
                    }}
                  >
                    <ArrowRight size={14} />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .how-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .step-connector {
            display: none !important;
          }
        }
        @media (max-width: 600px) {
          .how-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </section>
  );
}
