/**
 * ToastManager - Global toast notification system for admin actions
 * 
 * Provides consistent, beautiful toast notifications for all admin actions.
 * Supports success, error, warning, and info types with auto-dismiss.
 * 
 * Usage:
 * import { useToast } from '@/components/admin/ToastManager';
 * 
 * function MyComponent() {
 *   const toast = useToast();
 *   
 *   const handleAction = async () => {
 *     try {
 *       await doSomething();
 *       toast.success('Action completed!');
 *     } catch (error) {
 *       toast.error('Action failed', error.message);
 *     }
 *   };
 * }
 */

import * as React from 'react';
const { createContext, useContext, useState, useCallback } = React;
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number; // ms, default 3000
}

interface ToastContextValue {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  success: (title: string, message?: string, duration?: number) => void;
  error: (title: string, message?: string, duration?: number) => void;
  warning: (title: string, message?: string, duration?: number) => void;
  info: (title: string, message?: string, duration?: number) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substring(7);
    const newToast: Toast = { ...toast, id };

    setToasts((prev) => [...prev, newToast]);

    // Auto-dismiss
    const duration = toast.duration || 3000;
    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((title: string, message?: string, duration?: number) => {
    addToast({ type: 'success', title, message, duration });
  }, [addToast]);

  const error = useCallback((title: string, message?: string, duration?: number) => {
    addToast({ type: 'error', title, message, duration: duration || 5000 }); // Errors show longer
  }, [addToast]);

  const warning = useCallback((title: string, message?: string, duration?: number) => {
    addToast({ type: 'warning', title, message, duration });
  }, [addToast]);

  const info = useCallback((title: string, message?: string, duration?: number) => {
    addToast({ type: 'info', title, message, duration });
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, warning, info }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

function ToastContainer({ 
  toasts, 
  onRemove 
}: { 
  toasts: Toast[]; 
  onRemove: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-6 right-6 z-[200] space-y-3 max-w-md">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
      ))}
    </div>
  );
}

function ToastItem({ 
  toast, 
  onRemove 
}: { 
  toast: Toast; 
  onRemove: (id: string) => void;
}) {
  const config = getToastConfig(toast.type);

  return (
    <div
      className={`
        rounded-2xl px-6 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.18)]
        border backdrop-blur-xl bg-white/90
        ${config.borderColor}
        animate-in slide-in-from-right fade-in duration-300
      `}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`h-9 w-9 rounded-2xl flex items-center justify-center ${config.iconBg}`}>
          {config.icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="text-[#102a26] font-semibold text-sm">
            {toast.title}
          </div>
          {toast.message && (
            <div className="text-[#102a26]/70 text-sm mt-1">
              {toast.message}
            </div>
          )}
        </div>

        {/* Close Button */}
        <button
          onClick={() => onRemove(toast.id)}
          className="ml-2 p-1 hover:bg-black/5 rounded-lg transition flex-shrink-0"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4 text-[#102a26]/70" />
        </button>
      </div>
    </div>
  );
}

function getToastConfig(type: ToastType) {
  switch (type) {
    case 'success':
      return {
        borderColor: 'border-emerald-200',
        iconBg: 'bg-emerald-100',
        icon: <CheckCircle className="w-5 h-5 text-emerald-700" strokeWidth={2.5} />,
      };
    case 'error':
      return {
        borderColor: 'border-red-200',
        iconBg: 'bg-red-100',
        icon: <XCircle className="w-5 h-5 text-red-700" strokeWidth={2.5} />,
      };
    case 'warning':
      return {
        borderColor: 'border-amber-200',
        iconBg: 'bg-amber-100',
        icon: <AlertTriangle className="w-5 h-5 text-amber-700" strokeWidth={2.5} />,
      };
    case 'info':
      return {
        borderColor: 'border-blue-200',
        iconBg: 'bg-blue-100',
        icon: <Info className="w-5 h-5 text-blue-700" strokeWidth={2.5} />,
      };
  }
}

/**
 * Confirmation Toast with Action Buttons
 * 
 * Example:
 * toast.confirm('Delete booking?', 'This cannot be undone', {
 *   onConfirm: () => deleteBooking(),
 *   onCancel: () => console.log('Cancelled')
 * });
 */
export function ConfirmToast({
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
}: {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}) {
  return (
    <div className="rounded-2xl px-6 py-4 shadow-2xl border border-gray-300 bg-white">
      <div className="flex items-start gap-3 mb-4">
        <div className="h-9 w-9 rounded-2xl flex items-center justify-center bg-amber-100">
          <AlertTriangle className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1">
          <div className="text-[#102a26] font-semibold text-sm">{title}</div>
          <div className="text-[#102a26]/70 text-sm mt-1">{message}</div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onConfirm}
          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
        >
          {confirmText}
        </button>
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
        >
          {cancelText}
        </button>
      </div>
    </div>
  );
}
