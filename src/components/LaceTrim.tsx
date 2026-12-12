import React from 'react';

interface LaceTrimProps {
  className?: string;
  opacity?: number;
}

/**
 * Delicate repeating New England eyelet lace border applied sparingly
 * along structural edges so it complements the glossy glass aesthetic.
 */
export const LaceTrim: React.FC<LaceTrimProps> = ({ className = '', opacity = 0.72 }) => {
  const patternId = React.useId();

  return (
    <svg
      aria-hidden="true"
      className={className}
      width="100%"
      height="10"
      preserveAspectRatio="none"
      style={{ display: 'block', opacity }}
    >
      <defs>
        <pattern
          id={patternId}
          width="24"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          {/* Scalloped upper arch */}
          <path
            d="M0 1 C4 8, 8 8, 12 1 C16 8, 20 8, 24 1"
            fill="none"
            stroke="rgba(255, 255, 255, 0.96)"
            strokeWidth="1.25"
          />
          <path
            d="M0 1.6 C4 8.6, 8 8.6, 12 1.6 C16 8.6, 20 8.6, 24 1.6"
            fill="none"
            stroke="rgba(34, 49, 58, 0.12)"
            strokeWidth="0.65"
          />
          {/* Tiny eyelet pearls */}
          <circle cx="6" cy="3.5" r="1.05" fill="rgba(255, 255, 255, 0.92)" />
          <circle cx="18" cy="3.5" r="1.05" fill="rgba(255, 255, 255, 0.92)" />
          <circle cx="12" cy="6.2" r="0.7" fill="rgba(255, 255, 255, 0.82)" />
        </pattern>
      </defs>
      <rect width="100%" height="10" fill={`url(#${patternId})`} />
    </svg>
  );
};
