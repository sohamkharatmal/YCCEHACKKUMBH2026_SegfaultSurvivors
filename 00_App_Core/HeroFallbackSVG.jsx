import React from 'react';

export function HeroFallbackSVG() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
      aria-label="Anatomical pathogen interaction illustration"
    >
      <svg
        viewBox="0 0 420 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '100%', maxWidth: '420px', height: 'auto' }}
      >
        <defs>
          <radialGradient id="bodyGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#119B89" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#064E46" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="shellGrad" x1="210" y1="40" x2="210" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8DDD2" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#087F73" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        <circle cx="210" cy="250" r="195" fill="url(#bodyGlow)" />

        {/* Stylized Human Silhouette */}
        <circle cx="210" cy="78" r="36" fill="url(#shellGrad)" stroke="#B8DDD2" strokeOpacity="0.45" strokeWidth="1.5" />
        <path
          d="M150 138C150 124 176 116 210 116C244 116 270 124 270 138L284 268C285 282 274 294 260 294H252V452C252 464 242 472 230 472C219 472 212 464 210 452C208 464 201 472 190 472C178 472 168 464 168 452V294H160C146 294 135 282 136 268L150 138Z"
          fill="url(#shellGrad)"
          stroke="#B8DDD2"
          strokeOpacity="0.4"
          strokeWidth="1.5"
        />

        {/* Brain */}
        <ellipse cx="210" cy="73" rx="22" ry="16" fill="#B8DDD2" fillOpacity="0.72" />

        {/* Lungs */}
        <ellipse cx="185" cy="182" rx="21" ry="34" fill="#119B89" fillOpacity="0.82" />
        <ellipse cx="235" cy="182" rx="21" ry="34" fill="#119B89" fillOpacity="0.82" />

        {/* Liver */}
        <path d="M174 226C190 218 228 220 232 236C234 246 205 256 176 246C169 242 168 230 174 226Z" fill="#34D399" fillOpacity="0.76" />

        {/* Gut */}
        <rect x="180" y="260" width="60" height="44" rx="18" fill="#5EEAD4" fillOpacity="0.62" />

        {/* Orbiting Pathogen Glyphs */}
        <circle cx="88" cy="156" r="14" stroke="#B8DDD2" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="88" cy="156" r="6" fill="#119B89" />
        <circle cx="332" cy="196" r="18" stroke="#B8DDD2" strokeWidth="1.5" strokeDasharray="4 3" />
        <circle cx="332" cy="196" r="7" fill="#5EEAD4" />
        <circle cx="106" cy="342" r="11" stroke="#B8DDD2" strokeWidth="1.4" />
        <circle cx="318" cy="336" r="12" stroke="#119B89" strokeWidth="1.6" />
      </svg>
    </div>
  );
}
