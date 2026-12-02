interface LyricLensLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Original LyricLens emblem: a minimalist optical aperture framing
 * asymmetric lyrical-wave refraction lines.
 */
export function LyricLensLogo({
  size = 28,
  showWordmark = true,
  className = '',
}: LyricLensLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="1.5" y="1.5" width="29" height="29" rx="7" fill="#121212" stroke="#2B2B2B" strokeWidth="1.25" />
        {/* Outer lens arc */}
        <path
          d="M16 6.2C21.412 6.2 25.8 10.588 25.8 16C25.8 21.412 21.412 25.8 16 25.8C10.588 25.8 6.2 21.412 6.2 16"
          stroke="#1DB954"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Refracted lyrical wave bars inside the aperture */}
        <path
          d="M10.5 14.5C12.2 12.1 14.3 12.1 16 14.5C17.7 16.9 19.8 16.9 21.5 14.5"
          stroke="#F5F5F5"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M11.6 18.6C13.1 16.9 14.8 16.9 16.2 18.6C17.6 20.3 19.4 20.3 20.9 18.6"
          stroke="#1DB954"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        {/* Subtle aperture focal mark */}
        <circle cx="9.2" cy="10.2" r="1.4" fill="#F5F5F5" />
      </svg>
      {showWordmark && (
        <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#F5F5F5] whitespace-nowrap">
          LyricLens
        </span>
      )}
    </span>
  );
}
