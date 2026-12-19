import React from 'react';

export function DnaLogo({ size = 38, light = false }) {
  const strandPrimary = light ? '#BDE5DC' : '#087F73';
  const strandSecondary = light ? '#5EEAD4' : '#075B55';
  const nodeColor = light ? '#FFFFFF' : '#087F73';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 42 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="38"
        height="38"
        rx="12"
        fill={light ? 'rgba(189, 229, 220, 0.14)' : '#EAF5F1'}
        stroke={light ? 'rgba(189, 229, 220, 0.36)' : 'rgba(8, 127, 115, 0.28)'}
        strokeWidth="1.2"
      />
      {/* DNA Double Helix */}
      <path
        d="M14 9C14 14.5 28 15.5 28 21C28 26.5 14 27.5 14 33"
        stroke={strandPrimary}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M28 9C28 14.5 14 15.5 14 21C14 26.5 28 27.5 28 33"
        stroke={strandSecondary}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <line x1="15.5" y1="12.5" x2="26.5" y2="12.5" stroke={nodeColor} strokeWidth="1.4" strokeLinecap="round" />
      <line x1="17" y1="16.8" x2="25" y2="16.8" stroke={nodeColor} strokeWidth="1.4" strokeLinecap="round" />
      <line x1="17" y1="25.2" x2="25" y2="25.2" stroke={nodeColor} strokeWidth="1.4" strokeLinecap="round" />
      <line x1="15.5" y1="29.5" x2="26.5" y2="29.5" stroke={nodeColor} strokeWidth="1.4" strokeLinecap="round" />

      {/* Molecular Orbital Nodes */}
      <circle cx="21" cy="21" r="2.5" fill={nodeColor} />
      <circle cx="32.5" cy="11.5" r="2" fill={strandPrimary} />
      <circle cx="9.5" cy="30.5" r="2" fill={strandSecondary} />
    </svg>
  );
}
