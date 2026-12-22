import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { Canvas3DWrapper } from '../three/Canvas3DWrapper';
import { HeroAnatomyScene } from '../three/HeroAnatomyScene';
import { LineWordReveal } from '../TextReveal';

function HeroPathogenFallback() {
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
        style={{ width: '100%', height: '100%', opacity: 0.45 }}
      >
        <circle cx="1080" cy="340" r="110" fill="#0D9488" fillOpacity="0.35" stroke="#BDE5DC" strokeOpacity="0.4" strokeWidth="2" />
        <circle cx="1080" cy="340" r="145" stroke="#BDE5DC" strokeOpacity="0.25" strokeDasharray="6 10" strokeWidth="2" />
        <circle cx="840" cy="540" r="68" fill="#14B8A6" fillOpacity="0.28" stroke="#5EEAD4" strokeOpacity="0.4" strokeWidth="1.5" />
        <circle cx="1260" cy="180" r="54" fill="#087F73" fillOpacity="0.32" stroke="#BDE5DC" strokeOpacity="0.35" strokeWidth="1.5" />
        <ellipse cx="910" cy="170" rx="56" ry="20" transform="rotate(-24 910 170)" fill="#14B8A6" fillOpacity="0.3" stroke="#BDE5DC" strokeOpacity="0.35" />
        <circle cx="260" cy="180" r="4" fill="#BDE5DC" fillOpacity="0.5" />
        <circle cx="520" cy="610" r="5" fill="#5EEAD4" fillOpacity="0.45" />
        <circle cx="710" cy="140" r="3" fill="#EAF5F1" fillOpacity="0.5" />
      </svg>
    </div>
  );
}

export function HeroSection() {
  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      style={{
        position: 'relative',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 75% 40%, rgba(8, 127, 115, 0.48) 0%, #075B55 62%, #05443F 100%)',
        color: '#FFFFFF',
        padding: '84px 0 112px',
        minHeight: 'calc(100vh - 74px)',
        display: 'flex',
        alignItems: 'center',
        borderBottomLeftRadius: '44px',
        borderBottomRightRadius: '44px',
      }}
    >
      {/* Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-130px',
          left: '-110px',
          width: '440px',
          height: '440px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(189, 229, 220, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-160px',
          right: '6%',
          width: '520px',
          height: '520px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(94, 234, 212, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Full-Section Immersive 3D Pathogen Environment */}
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
          fallback={<HeroPathogenFallback />}
          style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
        >
          <HeroAnatomyScene />
        </Canvas3DWrapper>
      </div>

      {/* Subtle Readability Scrim Behind Left Copy */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 58% 72% at 24% 52%, rgba(5, 68, 63, 0.62) 0%, rgba(5, 68, 63, 0.28) 55%, transparent 100%)',
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ maxWidth: '610px' }}>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="eyebrow eyebrow-dark subtle-text-drift">
              <Sparkles size={14} />
              Computational Pathogen Research
            </span>
          </motion.div>

          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(2.35rem, 4.5vw, 3.7rem)',
              lineHeight: 1.08,
              fontWeight: 800,
              marginTop: '20px',
              marginBottom: '22px',
              color: '#FFFFFF',
              textShadow: '0 4px 24px rgba(4, 34, 30, 0.35)',
            }}
          >
            <LineWordReveal
              text="Understanding Pathogens."
              useViewport={false}
              delay={0.08}
              wordStagger={0.12}
              duration={0.65}
            />{' '}
            <motion.span
              className="hero-text-shimmer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              Exploring What&apos;s Within.
            </motion.span>
          </h1>

          <p
            style={{
              fontSize: 'clamp(1.02rem, 1.3vw, 1.14rem)',
              color: 'rgba(234, 245, 241, 0.92)',
              lineHeight: 1.72,
              maxWidth: '560px',
              marginBottom: '34px',
              textShadow: '0 2px 14px rgba(4, 34, 30, 0.35)',
            }}
          >
            <LineWordReveal
              text="Explore pathogen mutations, host organ susceptibility, 3D protein structure, and within-host infection dynamics from a single FASTA sequence in one interactive workspace."
              useViewport={false}
              delay={0.65}
              wordStagger={0.05}
              duration={0.6}
            />
          </p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}
          >
            <Link to="/platform" className="btn btn-mint">
              Explore Platform
              <ArrowRight size={17} />
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('platform')}
              className="btn btn-outline-light"
            >
              <Compass size={17} />
              Explore Capabilities
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
