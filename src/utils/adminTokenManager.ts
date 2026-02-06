/**
 * Admin Token Manager
 * Handles automatic token refresh and session management
 */

interface TokenData {
  token: string;
  expiresAtMs: number;
  expiresAt: string;
}

class AdminTokenManager {
  private refreshTimer: number | null = null;
  private isRefreshing = false;
  private readonly STORAGE_KEY = 'villa-admin-token';
  private readonly EXPIRY_KEY = 'villa-admin-token-expiry';
  private readonly REFRESH_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours
  private readonly CHECK_INTERVAL_MS = 5 * 60 * 1000; // Check every 5 minutes

  constructor() {
    // Don't start monitoring on initialization - only start when token is set
    // This prevents unnecessary API calls when user is not logged in as admin
  }

  /**
   * Store token and its expiry information
   */
  setToken(token: string, expiresAtMs: number): void {
    localStorage.setItem(this.STORAGE_KEY, token);
    localStorage.setItem(this.EXPIRY_KEY, expiresAtMs.toString());
    this.startAutoRefresh();
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return localStorage.getItem(this.STORAGE_KEY);
  }

  /**
   * Get token expiry timestamp
   */
  getExpiry(): number | null {
    const expiry = localStorage.getItem(this.EXPIRY_KEY);
    return expiry ? parseInt(expiry, 10) : null;
  }

  /**
   * Clear token and stop refresh timer
   */
  clearToken(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.EXPIRY_KEY);
    this.stopAutoRefresh();
  }

  /**
   * Check if token exists
   */
  hasToken(): boolean {
    return !!this.getToken();
  }

  /**
   * Check if token is expired
   */
  isExpired(): boolean {
    const expiry = this.getExpiry();
    if (!expiry) return true;
    return Date.now() >= expiry;
  }

  /**
   * Check if token is in refresh window (last 6 hours)
   */
  shouldRefresh(): boolean {
    const expiry = this.getExpiry();
    if (!expiry) return false;
    
    const timeUntilExpiry = expiry - Date.now();
    return timeUntilExpiry > 0 && timeUntilExpiry < this.REFRESH_WINDOW_MS;
  }

  /**
   * Manually refresh the token
   */
  async refreshToken(): Promise<boolean> {
    if (this.isRefreshing) {
      console.log('[TokenManager] Refresh already in progress');
      return false;
    }

    const token = this.getToken();
    if (!token) {
      console.log('[TokenManager] No token to refresh');
      return false;
    }

    this.isRefreshing = true;

    try {
      const tenantId = this.getTenantId();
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

      if (!response.ok) {
        console.error('[TokenManager] Refresh failed:', response.status);
        
        // If 401, token is invalid - clear it
        if (response.status === 401) {
          this.clearToken();
          window.dispatchEvent(new CustomEvent('admin-session-expired'));
        }
        
        return false;
      }

      const data = await response.json();
      
      if (data.success && data.refreshed) {
        console.log('[TokenManager] Token refreshed successfully');
        this.setToken(data.token, data.expiresAtMs);
        window.dispatchEvent(new CustomEvent('admin-token-refreshed', { detail: data }));
        return true;
      } else {
        console.log('[TokenManager] Token still valid, no refresh needed');
        return false;
      }
    } catch (error) {
      console.error('[TokenManager] Refresh error:', error);
      return false;
    } finally {
      this.isRefreshing = false;
    }
  }

  /**
   * Start automatic token refresh monitoring
   */
  private startAutoRefresh(): void {
    // Clear any existing timer
    this.stopAutoRefresh();

    // Check immediately
    this.checkAndRefresh();

    // Set up periodic checks
    this.refreshTimer = window.setInterval(() => {
      this.checkAndRefresh();
    }, this.CHECK_INTERVAL_MS);

    console.log('[TokenManager] Auto-refresh started');
  }

  /**
   * Stop automatic token refresh
   */
  private stopAutoRefresh(): void {
    if (this.refreshTimer !== null) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
      console.log('[TokenManager] Auto-refresh stopped');
    }
  }

  /**
   * Check if refresh is needed and perform it
   */
  private async checkAndRefresh(): Promise<void> {
    if (!this.hasToken()) {
      this.stopAutoRefresh();
      return;
    }

    if (this.isExpired()) {
      console.log('[TokenManager] Token expired');
      this.clearToken();
      window.dispatchEvent(new CustomEvent('admin-session-expired'));
      return;
    }

    if (this.shouldRefresh()) {
      console.log('[TokenManager] Token in refresh window, refreshing...');
      await this.refreshToken();
    }
  }

  /**
   * Get tenant ID from subdomain
   */
  private getTenantId(): string {
    const hostname = window.location.hostname;
    const parts = hostname.split('.');
    return parts.length > 2 ? parts[0] : 'villa';
  }
}

// Export singleton instance
export const adminTokenManager = new AdminTokenManager();

// Export helper function for adding Authorization header
export function getAdminAuthHeaders(): Record<string, string> {
  const token = adminTokenManager.getToken();
  if (!token) return {};
  
  return {
    'Authorization': `Bearer ${token}`,
  };
}