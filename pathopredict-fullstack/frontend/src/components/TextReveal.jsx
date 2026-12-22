import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

/**
 * Slow, subtle letter-by-letter reveal that preserves word wrapping.
 */
export function LetterReveal({
  text,
  delay = 0,
  charStagger = 0.026,
  duration = 0.55,
  useViewport = true,
  className = '',
  style = {},
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <span className={className} style={style}>
        {text}
      </span>
    );
  }

  const words = String(text).split(' ');
  let charIndex = 0;

  return (
    <span className={className} style={style} aria-label={text}>
      {words.map((word, wIdx) => {
        const letters = Array.from(word);
        return (
          <span
            key={wIdx}
            aria-hidden="true"
            style={{ display: 'inline-block', whiteSpace: 'nowrap' }}
          >
            {letters.map((ch, cIdx) => {
              const idx = charIndex++;
              const animProps = useViewport
                ? {
                    initial: { opacity: 0, y: 10, filter: 'blur(2px)' },
                    whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
                    viewport: { once: true, amount: 0.25 },
                  }
                : {
                    initial: { opacity: 0, y: 10, filter: 'blur(2px)' },
                    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
                  };
              return (
                <motion.span
                  key={cIdx}
                  {...animProps}
                  transition={{
                    duration,
                    delay: delay + idx * charStagger,
                    ease: EASE,
                  }}
                  style={{ display: 'inline-block' }}
                >
                  {ch}
                </motion.span>
              );
            })}
            {wIdx < words.length - 1 ? '\u00A0' : ''}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Slow, subtle word/line-by-line reveal for subtitles and body copy.
 */
export function LineWordReveal({
  text,
  delay = 0.12,
  wordStagger = 0.038,
  duration = 0.6,
  useViewport = true,
  className = '',
  style = {},
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <span className={className} style={style}>
        {text}
      </span>
    );
  }

  const words = String(text).split(' ');

  return (
    <span className={className} style={style} aria-label={text}>
      {words.map((word, idx) => {
        const animProps = useViewport
          ? {
              initial: { opacity: 0, y: 8 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, amount: 0.25 },
            }
          : {
              initial: { opacity: 0, y: 8 },
              animate: { opacity: 1, y: 0 },
            };
        return (
          <motion.span
            key={idx}
            aria-hidden="true"
            {...animProps}
            transition={{
              duration,
              delay: delay + idx * wordStagger,
              ease: EASE,
            }}
            style={{ display: 'inline-block' }}
          >
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        );
      })}
    </span>
  );
}
