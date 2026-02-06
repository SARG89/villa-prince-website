import { useEffect } from 'react';

/**
 * Session Refresh Hook
 * Prevents random admin logouts in Figma Make environment
 * 
 * Usage in Admin Panel:
 * useSessionRefresh();
 */
export function useSessionRefresh(intervalMinutes: number = 10) {
  useEffect(() => {
    const refreshSession = async () => {
      try {
        const token = localStorage.getItem('villa-admin-token');
        if (!token) return;

        const tenantId = getTenantId();
        const response = await fetch(
          `https://mhqrcfarxluqflcrekvv.supabase.co/functions/v1/make-server-f4a8a6e8/villa/admin/refresh`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'X-Tenant-ID': tenantId,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.token) {
            localStorage.setItem('villa-admin-token', data.token);
            localStorage.setItem('villa-admin-token-expiry', data.expiresAtMs);
            console.log('✅ Session refreshed successfully');
          }
        } else {
          console.warn('⚠️ Session refresh failed:', response.status);
        }
      } catch (error) {
        console.error('❌ Session refresh error:', error);
      }
    };

    // Refresh immediately on mount
    refreshSession();

    // Then refresh every N minutes
    const interval = setInterval(refreshSession, intervalMinutes * 60 * 1000);

    return () => clearInterval(interval);
  }, [intervalMinutes]);
}

function getTenantId(): string {
  const hostname = window.location.hostname;
  const parts = hostname.split('.');
  return parts.length > 2 ? parts[0] : 'villa';
}
