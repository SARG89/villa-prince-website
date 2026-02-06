/**
 * AdminErrorBoundary - Production-grade error handling for admin sections
 * 
 * Catches React errors and displays a graceful fallback UI instead of
 * blank screens or app crashes. Critical for production reliability.
 * 
 * Usage:
 * <AdminErrorBoundary section="Bookings Management">
 *   <BookingsManagement />
 * </AdminErrorBoundary>
 */

import * as React from 'react';
const { Component } = React;
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
  section?: string; // Name of the admin section (for error reporting)
  fallback?: React.ReactNode; // Optional custom fallback UI
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class AdminErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console (in production, send to error tracking service)
    console.error('❌ Admin Error Boundary Caught:', {
      section: this.props.section || 'Unknown Section',
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });

    // Update state with error details
    this.setState({
      error,
      errorInfo,
    });

    // ✅ PRODUCTION: Send to error tracking endpoint
    if (typeof window !== 'undefined') {
      try {
        // Log to backend for monitoring
        fetch('/api/log-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'react_error',
            section: this.props.section || 'Unknown Section',
            error: error.message,
            stack: error.stack,
            componentStack: errorInfo.componentStack,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href,
          }),
        }).catch(err => {
          // Silently fail if logging endpoint doesn't exist yet
          console.warn('Error logging failed:', err);
        });
      } catch (e) {
        // Prevent logging errors from crashing the app
        console.warn('Error logging setup failed:', e);
      }
    }

    // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
    // Example:
    // if (typeof window !== 'undefined' && window.Sentry) {
    //   window.Sentry.captureException(error, {
    //     tags: { section: this.props.section },
    //     extra: { errorInfo },
    //   });
    // }
  }

  handleReset = () => {
    // Reset error boundary state
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default fallback UI
      return (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8">
          <div className="flex items-start gap-4">
            {/* Error Icon */}
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>

            <div className="flex-1">
              {/* Error Title */}
              <h3 className="text-lg font-semibold text-red-900 mb-2">
                {this.props.section || 'This section'} encountered an error
              </h3>

              {/* Error Description */}
              <p className="text-sm text-red-700 mb-4">
                Something went wrong while loading this section. This has been logged and
                we're working to fix it.
              </p>

              {/* Error Details (Development Only) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="mb-4">
                  <summary className="text-xs font-mono text-red-600 cursor-pointer hover:text-red-800">
                    Show error details (dev only)
                  </summary>
                  <pre className="mt-2 p-3 bg-red-100 rounded-lg text-xs overflow-auto max-h-40 text-red-900">
                    {this.state.error.message}
                    {'\n\n'}
                    {this.state.error.stack}
                  </pre>
                </details>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={this.handleReset}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>

                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-white border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors text-sm font-medium"
                >
                  Reload Page
                </button>
              </div>

              {/* Help Text */}
              <p className="mt-4 text-xs text-red-600">
                If this persists, contact support with error code:{' '}
                <code className="bg-red-100 px-1.5 py-0.5 rounded font-mono">
                  {this.state.error?.name || 'UNKNOWN'}-{Date.now().toString(36)}
                </code>
              </p>
            </div>
          </div>
        </div>
      );
    }

    // No error, render children normally
    return this.props.children;
  }
}

/**
 * Functional wrapper for easier use
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  section: string
) {
  return function WithErrorBoundary(props: P) {
    return (
      <AdminErrorBoundary section={section}>
        <Component {...props} />
      </AdminErrorBoundary>
    );
  };
}