import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Reusable 3D popping card wrapper with entrance animation and subtle cursor-tracking 3D tilt.
 */
export function Card3D({
  children,
  className = 'card-elevated',
  style = {},
  delay = 0,
  tilt = true,
  maxTilt = 6,
  as = 'div',
  useViewport = true,
  ...rest
}) {
  const cardRef = useRef(null);
  const [tiltStyle, setTiltStyle] = useState(null);

  const handleMouseMove = (e) => {
    if (!tilt || !cardRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rotateY = x * maxTilt * 2;
    const rotateX = -y * maxTilt * 2;
    setTiltStyle({
      transform: `perspective(1100px) translate3d(0, -10px, 28px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.018)`,
      transition: 'transform 0.12s ease-out, box-shadow 0.25s ease, border-color 0.25s ease',
    });
  };

  const handleMouseLeave = () => {
    if (!tilt) return;
    setTiltStyle(null);
  };

  const MotionTag = motion[as] || motion.div;
  const motionProps = useViewport
    ? {
        initial: { opacity: 0, y: 26, scale: 0.95, rotateX: 6 },
        whileInView: { opacity: 1, y: 0, scale: 1, rotateX: 0 },
        viewport: { once: true, amount: 0.12 },
      }
    : {
        initial: { opacity: 0, y: 22, scale: 0.95, rotateX: 5 },
        animate: { opacity: 1, y: 0, scale: 1, rotateX: 0 },
      };

  return (
    <MotionTag
      ref={cardRef}
      {...motionProps}
      transition={{ duration: 0.48, delay, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{
        ...style,
        ...(tiltStyle || {}),
      }}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}
