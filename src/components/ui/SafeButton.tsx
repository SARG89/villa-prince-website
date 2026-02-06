import React from 'react';

/**
 * FIGMA-SAFE BUTTON FIX
 * 
 * Prevents Figma's implicit navigation wrappers from intercepting button clicks
 * Use this for critical action buttons (booking confirmations, payments, etc.)
 */

interface SafeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export function SafeButton({ 
  onClick, 
  children, 
  className = '', 
  disabled = false,
  ...props 
}: SafeButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // ✅ CRITICAL: Aggressive event stopping for Figma Make
    e.preventDefault();
    e.stopPropagation();
    
    // Stop at the native event level too
    if (e.nativeEvent) {
      e.nativeEvent.stopImmediatePropagation?.();
    }

    // Execute the actual action
    if (!disabled) {
      onClick();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Safe wrapper for forms/modals to prevent Figma navigation leakage
 */
export function SafeContainer({ 
  children, 
  className = '' 
}: { 
  children: React.ReactNode; 
  className?: string;
}) {
  const handleClick = (e: React.MouseEvent) => {
    // Don't let clicks bubble up to Figma's navigation layer
    e.stopPropagation();
  };

  return (
    <div onClick={handleClick} className={className}>
      {children}
    </div>
  );
}
