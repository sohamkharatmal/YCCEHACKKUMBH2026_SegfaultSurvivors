import React from 'react';
import { motion } from 'framer-motion';
import { Dna, Scan, Microscope, CheckCircle2 } from 'lucide-react';
import { ABOUT_HIGHLIGHTS } from '../../data/platformData';
import { Canvas3DWrapper } from '../three/Canvas3DWrapper';
import { AboutMolecularScene } from '../three/AboutMolecularScene';
import { Card3D } from '../Card3D';
import { LineWordReveal } from '../TextReveal';

const iconMap = {
  Dna,
  Scan,
  Microscope,
};

function AboutMolecularFallback() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', opacity: 0.25 }}
      >
        <path
          d="M180 620C280 510 220 390 330 280C440 170 380 80 490 -20"
          stroke="#087F73"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M240 660C160 540 310 420 270 300C230 180 410 110 420 -10"
          stroke="#14B8A6"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="290" cy="340" r="10" fill="#075B55" />
        <circle cx="345" cy="240" r="8" fill="#14B8A6" />
        <circle cx="520" cy="540" r="5" fill="#087F73" />
      </svg>
    </div>
  );
}

export function AboutSection() {
  return (
    <section
      id="about"
      className="section-pad"
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F4FBF8 52%, #FFFFFF 100%)',
      }}
    >
      {/* Subtle Ambient Mint/Teal Depth Glows */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '12%',
          left: '4%',
          width: '460px',
          height: '460px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(189, 229, 220, 0.35) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Full-Section Immersive 3D DNA & RNA Molecular Environment */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
        }}
      >
        <Canvas3DWrapper
          camera={{ position: [0, 0, 7.2], fov: 44 }}
          fallback={<AboutMolecularFallback />}
          style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
        >
          <AboutMolecularScene />
        </Canvas3DWrapper>
      </div>

      {/* Subtle Readability Backdrop Behind Right Content */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 56% 78% at 74% 50%, rgba(255, 255, 255, 0.86) 0%, rgba(255, 255, 255, 0.55) 58%, transparent 100%)',
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div
          className="about-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)',
            gap: '56px',
            alignItems: 'center',
          }}
        >
          {/* Left: Open Breathing Space for Full-Bleed 3D DNA/RNA Environment */}
          <div className="about-visual-space" aria-hidden="true" style={{ minHeight: '440px' }} />

          {/* Right: Description & 3 Highlights */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
          >
            <span className="eyebrow">About PathoPredict</span>
            <h2 className="section-title">
              <LineWordReveal
                text="Integrated Computational Biology for Pathogen Research"
                delay={0.05}
                wordStagger={0.08}
                duration={0.65}
              />
            </h2>
            <p
              style={{
                fontSize: '1.06rem',
                color: 'rgba(23, 60, 58, 0.82)',
                lineHeight: 1.75,
                marginBottom: '30px',
              }}
            >
              <LineWordReveal
                text="PathoPredict brings together FASTA sequence parsing, multi-organ tropism mapping, and interactive 3D molecular visualisation so you can inspect variants, receptor pathways, and structural targets in one unified workspace."
                delay={0.2}
                wordStagger={0.038}
              />
            </p>

            <div style={{ display: 'grid', gap: '16px' }}>
              {ABOUT_HIGHLIGHTS.map((item, idx) => {
                const Icon = iconMap[item.icon] || Dna;
                return (
                  <Card3D
                    key={item.id}
                    delay={idx * 0.08}
                    maxTilt={4}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '16px',
                      padding: '18px 20px',
                      borderRadius: '18px',
                      background: 'rgba(234, 245, 241, 0.88)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      border: '1px solid rgba(8, 127, 115, 0.16)',
                      boxShadow: '0 10px 28px -14px rgba(7, 91, 85, 0.14)',
                    }}
                  >
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        background: '#FFFFFF',
                        color: '#087F73',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                        boxShadow: '0 6px 16px rgba(7, 91, 85, 0.08)',
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <div
                        className="font-display"
                        style={{
                          fontWeight: 700,
                          fontSize: '1.05rem',
                          color: '#173C3A',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        {item.title}
                        <CheckCircle2 size={16} color="#087F73" />
                      </div>
                      <p
                        style={{
                          fontSize: '0.92rem',
                          color: 'rgba(23, 60, 58, 0.76)',
                          marginTop: '4px',
                          lineHeight: 1.55,
                        }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </Card3D>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .about-grid {
            grid-template-columns: 1fr !important;
            gap: 28px !important;
          }
          .about-visual-space {
            min-height: 220px !important;
          }
        }
      `}</style>
    </section>
  );
}
