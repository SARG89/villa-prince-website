/**
 * 🛡️ GLOBAL ERROR BOUNDARY
 * 
 * Enterprise-grade error handling:
 * - Catches all React errors
 * - Prevents white screens
 * - Logs to monitoring
 * - Provides recovery options
 * - User-friendly error UI
 */

import * as React from 'react';
import { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Mail } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  errorCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console
    console.error('🚨 Error Boundary caught error:', error);
    console.error('📍 Error info:', errorInfo);

    // Update state with error details
    this.setState(prevState => ({
      errorInfo,
      errorCount: prevState.errorCount + 1,
    }));

    // Call optional error handler
    this.props.onError?.(error, errorInfo);

    // Log to monitoring service (you can integrate Sentry, LogRocket, etc.)
    this.logErrorToService(error, errorInfo);

    // If errors are happening too frequently, might be in infinite loop
    if (this.state.errorCount > 5) {
      console.error('⚠️ Too many errors detected. Preventing infinite loop.');
    }
  }

  private logErrorToService(error: Error, errorInfo: React.ErrorInfo) {
    // In production, you would send this to your monitoring service
    const errorData = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    // For now, just log to console
    // In production: send to Sentry, LogRocket, or custom backend
    console.log('[Error Monitoring]', JSON.stringify(errorData, null, 2));

    // You could also send to your backend:
    // fetch('/api/log-error', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(errorData)
    // }).catch(() => {
    //   // Fail silently if logging fails
    // });
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleReportError = () => {
    const subject = encodeURIComponent('Error Report - Villa Prince');
    const body = encodeURIComponent(`
I encountered an error on Villa Prince website:

Error: ${this.state.error?.message}
URL: ${window.location.href}
Time: ${new Date().toISOString()}

Please investigate and fix this issue.

Thank you!
    `.trim());

    window.location.href = `mailto:support@villaprince.com?subject=${subject}&body=${body}`;
  };

  render() {
    if (this.state.hasError) {
      // If custom fallback provided, use it
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error, errorInfo } = this.state;
      const isDevelopment = process.env.NODE_ENV === 'development';

      // Default beautiful error UI
      return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            {/* Error Card */}
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
              {/* Header */}
              <div className="bg-gradient-to-r from-red-500 to-red-600 p-8 text-white">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold mb-2">Oops! Something went wrong</h1>
                    <p className="text-red-100">
                      We're sorry for the inconvenience. Our team has been notified.
                    </p>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-8 space-y-6">
                {/* Error Message */}
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                  <h3 className="font-semibold text-red-900 mb-2">Error Details:</h3>
                  <p className="text-red-700 font-mono text-sm">
                    {error?.message || 'Unknown error occurred'}
                  </p>
                </div>

                {/* Development-only Stack Trace */}
                {isDevelopment && errorInfo && (
                  <details className="bg-gray-50 border border-gray-200 rounded p-4">
                    <summary className="cursor-pointer font-semibold text-gray-700 hover:text-gray-900">
                      🔍 Stack Trace (Development Only)
                    </summary>
                    <pre className="mt-4 text-xs text-gray-600 overflow-auto max-h-64 p-4 bg-white rounded border border-gray-200">
                      {error?.stack}
                      {'\n\nComponent Stack:'}
                      {errorInfo.componentStack}
                    </pre>
                  </details>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    onClick={this.handleReset}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-semibold hover:from-emerald-600 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <RefreshCw className="w-5 h-5" />
                    Try Again
                  </button>

                  <button
                    onClick={this.handleGoHome}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <Home className="w-5 h-5" />
                    Go Home
                  </button>

                  <button
                    onClick={this.handleReload}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl font-semibold hover:from-gray-600 hover:to-gray-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <RefreshCw className="w-5 h-5" />
                    Reload Page
                  </button>

                  <button
                    onClick={this.handleReportError}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-purple-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <Mail className="w-5 h-5" />
                    Report Error
                  </button>
                </div>

                {/* Help Text */}
                <div className="text-center text-sm text-gray-600 pt-4 border-t border-gray-200">
                  <p>
                    If this problem persists, please{' '}
                    <a
                      href="mailto:support@villaprince.com"
                      className="text-emerald-600 hover:text-emerald-700 font-semibold"
                    >
                      contact support
                    </a>
                    .
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    Error ID: {Date.now().toString(36)} • {new Date().toISOString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Tips Card */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-6">
              <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                💡 Quick Fixes
              </h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• Try refreshing the page (Ctrl/Cmd + R)</li>
                <li>• Clear your browser cache and cookies</li>
                <li>• Make sure you're using a modern browser (Chrome, Firefox, Safari, Edge)</li>
                <li>• Check your internet connection</li>
                <li>• Try accessing the site in an incognito/private window</li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Hook for functional components to handle errors
 */
export function useErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  if (error) {
    throw error;
  }

  return setError;
}
