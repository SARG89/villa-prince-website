/**
 * Admin API Utility with Automatic Token Refresh
 * Handles 401 errors by refreshing the token and retrying the request
 */

import { adminTokenManager, getAdminAuthHeaders } from './adminTokenManager';
import { tenantFetchJson } from './tenantApi';

interface FetchOptions extends RequestInit {
  skipRetry?: boolean;
}

/**
 * Fetch wrapper with automatic token refresh on 401
 */
export async function adminFetch<T = any>(
  url: string,
  options: FetchOptions = {}
): Promise<T> {
  const { skipRetry, ...fetchOptions } = options;

  try {
    // Add admin auth headers
    const headers = {
      ...getAdminAuthHeaders(),
      ...(fetchOptions.headers || {}),
    };

    // Make the request using tenantFetchJson
    const data = await tenantFetchJson<T>(url, {
      ...fetchOptions,
      headers,
    });

    return data;
  } catch (error: any) {
    // Check if it's a 401 error
    if (error?.message?.includes('401') && !skipRetry) {
      console.log('[AdminAPI] Got 401, attempting token refresh...');

      // Try to refresh the token
      const refreshed = await adminTokenManager.refreshToken();

      if (refreshed) {
        console.log('[AdminAPI] Token refreshed, retrying request...');
        
        // Retry the request with the new token (skip retry to avoid infinite loop)
        return adminFetch<T>(url, { ...options, skipRetry: true });
      } else {
        // Refresh failed, throw error
        console.error('[AdminAPI] Token refresh failed');
        throw new Error('Admin session expired. Please log in again.');
      }
    }

    // Re-throw other errors
    throw error;
  }
}

/**
 * Helper for GET requests
 */
export async function adminGet<T = any>(url: string): Promise<T> {
  return adminFetch<T>(url, { method: 'GET' });
}

/**
 * Helper for POST requests
 */
export async function adminPost<T = any>(
  url: string,
  body?: any
): Promise<T> {
  return adminFetch<T>(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper for PUT requests
 */
export async function adminPut<T = any>(
  url: string,
  body?: any
): Promise<T> {
  return adminFetch<T>(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Helper for DELETE requests
 */
export async function adminDelete<T = any>(url: string): Promise<T> {
  return adminFetch<T>(url, { method: 'DELETE' });
}
