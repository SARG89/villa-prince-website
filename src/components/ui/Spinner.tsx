import * as React from "react";

interface SpinnerProps {
  className?: string;
}

/**
 * Bulletproof spinner component - no external icon dependencies
 * Works in all build environments (Figma Make, Vite, Next, etc.)
 */
export function Spinner({ className = "w-5 h-5" }: SpinnerProps) {
  return (
    <svg 
      className={`${className} animate-spin`} 
      viewBox="0 0 24 24" 
      aria-hidden="true"
      fill="none"
    >
      <circle 
        cx="12" 
        cy="12" 
        r="10" 
        stroke="currentColor" 
        strokeOpacity="0.25" 
        strokeWidth="4" 
      />
      <path 
        d="M22 12a10 10 0 0 1-10 10" 
        stroke="currentColor" 
        strokeWidth="4" 
        strokeLinecap="round"
      />
    </svg>
  );
}
