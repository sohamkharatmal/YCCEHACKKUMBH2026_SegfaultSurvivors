import React from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, GitCompare, HeartPulse, Eye, ArrowRight } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../../data/platformData';
import { Card3D } from '../Card3D';
import { LineWordReveal } from '../TextReveal';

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
        <motion.div
          className="section-header centered"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="eyebrow">Workflow</span>
          <h2 className="section-title">
            <LineWordReveal
              text="How It Works"
              delay={0.05}
              wordStagger={0.11}
              duration={0.65}
            />
          </h2>
          <p className="section-subtitle">
            <LineWordReveal
              text="Upload a FASTA sequence, inspect detected variants and domain shifts, map predicted affinity across host organs, and explore 3D structures and infection trajectories in four steps."
              delay={0.2}
              wordStagger={0.038}
            />
          </p>
        </motion.div>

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
              <Card3D
                key={item.step}
                delay={idx * 0.08}
                className="card-elevated"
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
              </Card3D>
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
