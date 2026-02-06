import { useEffect } from 'react';

/**
 * Keyboard Shortcuts Hook
 * Enterprise-grade UX - invisible but powerful
 * 
 * Usage:
 * useKeyboardShortcuts({
 *   'b': () => navigate('/admin/bookings'),
 *   'm': () => navigate('/admin/messages'),
 *   't': () => navigate('/admin/tickets'),
 *   '/': () => openGlobalSearch(),
 * });
 */
export function useKeyboardShortcuts(
  shortcuts: Record<string, () => void>
) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore shortcuts when user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      
      if (shortcuts[key]) {
        e.preventDefault();
        shortcuts[key]();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [shortcuts]);
}
