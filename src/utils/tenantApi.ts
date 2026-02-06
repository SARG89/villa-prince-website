import { projectId, publicAnonKey } from "./supabase/info";

/**
 * ✅ GET TENANT ID FROM SUBDOMAIN
 * 
 * Examples:
 * - villaprince.lovable.app → "villaprince"
 * - acme.lovable.app → "acme"
 * - localhost → "villaprince" (default)
 */
export function getTenantIdFromSubdomain(): string {
  if (typeof window === "undefined") return "villaprince";
  
  const hostname = window.location.hostname;
  
  // Local development
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "villaprince";
  }
  
  // Extract subdomain (first part before first dot)
  const parts = hostname.split(".");
  if (parts.length > 0) {
    return parts[0];
  }
  
  return "villaprince";
}

/**
 * ✅ GET API BASE URL
 */
export function getApiBaseUrl(): string {
  return `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8`;
}

/**
 * ✅ TENANT-AWARE FETCH WRAPPER
 * 
 * Automatically injects:
 * - x-tenant-id header (from subdomain)
 * - Authorization header (MUST be provided by caller)
 * 
 * ⚠️ CRITICAL: Authorization is REQUIRED for all requests.
 * This prevents accidental auth downgrades (admin → anon).
 * 
 * Usage:
 *   const token = isAdmin ? adminTokenManager.getToken() : guestToken;
 *   const data = await tenantFetch('/villa/bookings/guest', {
 *     headers: { Authorization: `Bearer ${token}` }
 *   });
 */
export async function tenantFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const tenantId = getTenantIdFromSubdomain();
  const baseUrl = getApiBaseUrl();
  
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  
  // Merge headers: inject x-tenant-id + validate Authorization
  const headers = new Headers(init?.headers || {});
  
  // Always inject tenant ID
  headers.set('x-tenant-id', tenantId);
  
  // ✅ HARDENED: NEVER auto-inject anon auth — force callers to be explicit
  // This prevents auth footguns where admin requests accidentally become anonymous
  if (!headers.has('Authorization')) {
    console.error('❌ tenantFetch called without Authorization header:', path);
    throw new Error(
      `tenantFetch requires explicit Authorization header. Path: ${path}\n` +
      `Use: headers: { Authorization: \`Bearer \${token}\` }`
    );
  }
  
  return fetch(url, {
    ...init,
    headers,
  });
}

/**
 * ✅ TENANT-AWARE FETCH WITH JSON RESPONSE
 * 
 * Convenience wrapper that:
 * - Calls tenantFetch
 * - Automatically parses JSON response
 * - Throws on non-OK responses
 * 
 * Usage:
 *   const data = await tenantFetchJson<{ bookings: Booking[] }>(
 *     '/villa/admin/bookings',
 *     { headers: { Authorization: `Bearer ${token}` } }
 *   );
 */
export async function tenantFetchJson<T = any>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await tenantFetch(path, init);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed: ${response.status}`);
  }
  
  return response.json();
}

/**
 * ✅ FETCH POLICY TYPE
 * 
 * Centralized error handling for consistent UX
 */
export type FetchPolicy = {
  /** Called on 401 Unauthorized */
  onUnauthorized?: () => void;
  /** Called on 429 Rate Limited with retry-after seconds */
  onRetryAfter?: (seconds: number) => void;
  /** Default error message if none provided by server */
  defaultError?: string;
};

/**
 * ✅ TENANT-AWARE FETCH WITH POLICY
 * 
 * Enterprise-grade fetch wrapper with:
 * - Automatic tenant ID injection
 * - Centralized error handling
 * - 429 rate limiting support
 * - 401 unauthorized handling
 * - JSON parsing
 * 
 * Usage:
 *   const data = await tenantFetchWithPolicy<{ bookings: Booking[] }>(
 *     '/villa/bookings/guest',
 *     { headers: { Authorization: `Bearer ${token}` } },
 *     {
 *       onUnauthorized: () => clearSession(),
 *       onRetryAfter: (sec) => showCountdown(sec),
 *       defaultError: 'Failed to load bookings'
 *     }
 *   );
 */
export async function tenantFetchWithPolicy<T = any>(
  path: string,
  init?: RequestInit,
  policy?: FetchPolicy
): Promise<T> {
  const tenantId = getTenantIdFromSubdomain();
  const baseUrl = getApiBaseUrl();
  
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  
  // Merge headers: inject x-tenant-id
  const headers = new Headers(init?.headers || {});
  headers.set('x-tenant-id', tenantId);
  
  // Make request
  const response = await fetch(url, {
    ...init,
    headers,
  });
  
  // Handle 401 Unauthorized
  if (response.status === 401) {
    policy?.onUnauthorized?.();
    throw new Error('Unauthorized');
  }
  
  // Handle 429 Rate Limited
  if (response.status === 429) {
    const retryAfter = parseInt(response.headers.get('retry-after') || '60', 10);
    policy?.onRetryAfter?.(retryAfter);
    
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Too many requests');
  }
  
  // Handle other errors
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || policy?.defaultError || `Request failed: ${response.status}`);
  }
  
  return response.json();
}

/**
 * ✅ PUBLIC FETCH (No Auth Required)
 * 
 * For truly public endpoints like /villa/public/config
 * Still injects tenant ID but doesn't require Authorization
 */
export async function tenantFetchPublic(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const tenantId = getTenantIdFromSubdomain();
  const baseUrl = getApiBaseUrl();
  
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  
  const headers = new Headers(init?.headers || {});
  headers.set('x-tenant-id', tenantId);
  
  // Default to anon key for public endpoints
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${publicAnonKey}`);
  }
  
  return fetch(url, {
    ...init,
    headers,
  });
}

/**
 * Public JSON fetch - for public endpoints that don't require authentication
 * Same as tenantFetchJson but uses tenantFetchPublic under the hood
 */
export async function tenantFetchJsonPublic<T = any>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await tenantFetchPublic(path, init);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[tenantFetchJsonPublic] Error (${response.status}):`, errorText);
    throw new Error(`Request failed: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}