/**
 * LoadingSkeleton - Beautiful loading states for admin sections
 * 
 * Provides skeleton screens that match the layout of actual content,
 * preventing jarring layout shifts and showing immediate feedback.
 * 
 * Usage:
 * {loading ? <LoadingSkeleton variant="table" /> : <ActualContent />}
 */

import * as React from 'react';

interface LoadingSkeletonProps {
  variant?: 'table' | 'cards' | 'stats' | 'chart' | 'list' | 'form';
  rows?: number; // For table/list variants
  columns?: number; // For cards variant
  className?: string;
}

export function LoadingSkeleton({ 
  variant = 'table', 
  rows = 5,
  columns = 3,
  className = '' 
}: LoadingSkeletonProps) {
  
  // Base skeleton class with shimmer animation
  const skeletonClass = "bg-gray-200 rounded animate-pulse";

  switch (variant) {
    case 'table':
      return (
        <div className={`space-y-3 ${className}`}>
          {/* Table Header */}
          <div className="grid grid-cols-5 gap-4 pb-3 border-b border-gray-200">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`h-4 ${skeletonClass}`} />
            ))}
          </div>

          {/* Table Rows */}
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div key={rowIndex} className="grid grid-cols-5 gap-4 py-3 border-b border-gray-100">
              {Array.from({ length: 5 }).map((_, colIndex) => (
                <div key={colIndex} className={`h-4 ${skeletonClass}`} />
              ))}
            </div>
          ))}
        </div>
      );

    case 'cards':
      return (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns} gap-4 ${className}`}>
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="p-6 border border-gray-200 rounded-2xl space-y-3">
              <div className={`h-6 w-3/4 ${skeletonClass}`} />
              <div className={`h-4 w-full ${skeletonClass}`} />
              <div className={`h-4 w-5/6 ${skeletonClass}`} />
              <div className="flex gap-2 mt-4">
                <div className={`h-8 w-20 rounded-lg ${skeletonClass}`} />
                <div className={`h-8 w-24 rounded-lg ${skeletonClass}`} />
              </div>
            </div>
          ))}
        </div>
      );

    case 'stats':
      return (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-6 border border-gray-200 rounded-2xl space-y-3">
              <div className={`h-4 w-1/2 ${skeletonClass}`} />
              <div className={`h-8 w-3/4 ${skeletonClass}`} />
              <div className={`h-3 w-1/3 ${skeletonClass}`} />
            </div>
          ))}
        </div>
      );

    case 'chart':
      return (
        <div className={`space-y-4 ${className}`}>
          {/* Chart Title */}
          <div className={`h-6 w-1/3 ${skeletonClass}`} />
          
          {/* Chart Area */}
          <div className="h-64 border border-gray-200 rounded-2xl p-6 space-y-4">
            {/* Y-axis labels */}
            <div className="flex items-end justify-between h-full">
              {Array.from({ length: 7 }).map((_, i) => (
                <div 
                  key={i} 
                  className={`w-12 ${skeletonClass}`}
                  style={{ height: `${Math.random() * 60 + 40}%` }}
                />
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className={`h-3 w-3 rounded-full ${skeletonClass}`} />
                <div className={`h-3 w-16 ${skeletonClass}`} />
              </div>
            ))}
          </div>
        </div>
      );

    case 'list':
      return (
        <div className={`space-y-3 ${className}`}>
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl">
              {/* Avatar/Icon */}
              <div className={`h-10 w-10 rounded-full ${skeletonClass}`} />
              
              {/* Content */}
              <div className="flex-1 space-y-2">
                <div className={`h-4 w-1/3 ${skeletonClass}`} />
                <div className={`h-3 w-1/2 ${skeletonClass}`} />
              </div>

              {/* Action */}
              <div className={`h-8 w-20 rounded-lg ${skeletonClass}`} />
            </div>
          ))}
        </div>
      );

    case 'form':
      return (
        <div className={`space-y-6 ${className}`}>
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className={`h-4 w-1/4 ${skeletonClass}`} />
              <div className={`h-10 w-full rounded-lg ${skeletonClass}`} />
            </div>
          ))}

          <div className="flex gap-3 mt-8">
            <div className={`h-10 w-24 rounded-lg ${skeletonClass}`} />
            <div className={`h-10 w-20 rounded-lg ${skeletonClass}`} />
          </div>
        </div>
      );

    default:
      return (
        <div className={className}>
          <div className={`h-40 ${skeletonClass}`} />
        </div>
      );
  }
}

/**
 * Inline text skeleton for small loading states
 */
export function SkeletonText({ 
  width = '100%', 
  className = '' 
}: { 
  width?: string; 
  className?: string;
}) {
  return (
    <div 
      className={`h-4 bg-gray-200 rounded animate-pulse ${className}`}
      style={{ width }}
    />
  );
}

/**
 * Circular skeleton (for avatars, icons)
 */
export function SkeletonCircle({ 
  size = 40,
  className = '' 
}: { 
  size?: number;
  className?: string;
}) {
  return (
    <div 
      className={`bg-gray-200 rounded-full animate-pulse ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/**
 * Button skeleton
 */
export function SkeletonButton({ 
  width = 100,
  className = '' 
}: { 
  width?: number;
  className?: string;
}) {
  return (
    <div 
      className={`h-10 bg-gray-200 rounded-lg animate-pulse ${className}`}
      style={{ width }}
    />
  );
}

/**
 * Full-page loading overlay
 */
export function AdminLoadingOverlay({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="text-center">
        {/* Spinner */}
        <div className="w-12 h-12 mx-auto mb-4 border-4 border-gray-200 border-t-[#C9A45C] rounded-full animate-spin" />
        
        {/* Message */}
        <p className="text-lg font-medium text-[#0E2F2B]">{message}</p>
        <p className="text-sm text-gray-500 mt-1">Please wait...</p>
      </div>
    </div>
  );
}
