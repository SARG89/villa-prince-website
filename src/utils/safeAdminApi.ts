/**
 * Safe Admin API - Defensive API wrapper with error handling
 * 
 * Provides bulletproof API calls with:
 * - Automatic error handling
 * - Loading states
 * - Toast notifications
 * - Retry logic
 * - Request cancellation
 * 
 * Usage:
 * const { data, error, loading } = await safeAdminFetch('/villa/bookings', {
 *   onSuccess: (data) => console.log('Got data:', data),
 *   onError: (error) => toast.error('Failed', error),
 * });
 */

import { tenantFetch } from './tenantApi';

export interface SafeApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  token?: string; // Admin auth token
  
  // Callbacks
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  onFinally?: () => void;
  
  // Behavior
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  successMessage?: string;
  errorMessage?: string;
  
  // Advanced
  retries?: number; // Number of retry attempts
  timeout?: number; // Request timeout in ms
  signal?: AbortSignal; // For request cancellation
}

export interface SafeApiResult<T = any> {
  data: T | null;
  error: string | null;
  loading: boolean;
  success: boolean;
  status: number | null;
}

/**
 * Safe API fetch with error handling and loading state
 */
export async function safeAdminFetch<T = any>(
  endpoint: string,
  options: SafeApiOptions = {}
): Promise<SafeApiResult<T>> {
  const {
    method = 'GET',
    body,
    headers = {},
    token,
    onSuccess,
    onError,
    onFinally,
    retries = 0,
    timeout = 30000, // 30 seconds default
    signal,
  } = options;

  let attempt = 0;
  let lastError: string | null = null;

  while (attempt <= retries) {
    try {
      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Merge abort signals
      const combinedSignal = signal
        ? mergeAbortSignals(signal, controller.signal)
        : controller.signal;

      // Prepare request options
      const requestOptions: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        signal: combinedSignal,
      };

      // Add auth token if provided
      if (token) {
        requestOptions.headers = {
          ...requestOptions.headers,
          Authorization: `Bearer ${token}`,
        };
      }

      // Add body for non-GET requests
      if (body && method !== 'GET') {
        requestOptions.body = JSON.stringify(body);
      }

      // Make request
      const response = await tenantFetch(endpoint, requestOptions);

      // Clear timeout
      clearTimeout(timeoutId);

      // Check for HTTP errors
      if (!response.ok) {
        let errorMessage = `Request failed with status ${response.status}`;

        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch {
          // If response isn't JSON, use text
          try {
            errorMessage = await response.text();
          } catch {
            // Fallback to status text
            errorMessage = response.statusText || errorMessage;
          }
        }

        throw new Error(errorMessage);
      }

      // Parse response
      let data: T | null = null;
      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        // Non-JSON response (e.g., text, blob)
        data = (await response.text()) as any;
      }

      // Success callback
      if (onSuccess) {
        onSuccess(data);
      }

      return {
        data,
        error: null,
        loading: false,
        success: true,
        status: response.status,
      };

    } catch (error: any) {
      lastError = error.message || 'Unknown error occurred';

      // Check if it's an abort error (user cancelled or timeout)
      if (error.name === 'AbortError') {
        lastError = signal?.aborted ? 'Request cancelled' : 'Request timeout';
      }

      // If we have retries left, try again
      if (attempt < retries) {
        attempt++;
        console.warn(`Retry attempt ${attempt}/${retries} for ${endpoint}`);
        await delay(1000 * attempt); // Exponential backoff
        continue;
      }

      // Error callback
      if (onError) {
        onError(lastError);
      }

      return {
        data: null,
        error: lastError,
        loading: false,
        success: false,
        status: null,
      };
    } finally {
      // Always run finally callback
      if (onFinally && attempt >= retries) {
        onFinally();
      }
    }
  }

  // Should never reach here, but TypeScript requires it
  return {
    data: null,
    error: lastError || 'Unknown error',
    loading: false,
    success: false,
    status: null,
  };
}

/**
 * Typed safe fetch (with generics)
 */
export async function safeGet<T>(endpoint: string, options?: SafeApiOptions) {
  return safeAdminFetch<T>(endpoint, { ...options, method: 'GET' });
}

export async function safePost<T>(endpoint: string, body: any, options?: SafeApiOptions) {
  return safeAdminFetch<T>(endpoint, { ...options, method: 'POST', body });
}

export async function safePut<T>(endpoint: string, body: any, options?: SafeApiOptions) {
  return safeAdminFetch<T>(endpoint, { ...options, method: 'PUT', body });
}

export async function safeDelete<T>(endpoint: string, options?: SafeApiOptions) {
  return safeAdminFetch<T>(endpoint, { ...options, method: 'DELETE' });
}

/**
 * React hook for safe API fetching with loading state
 */
export function useSafeAdminFetch<T = any>(
  endpoint: string,
  options: SafeApiOptions & { immediate?: boolean } = {}
) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const execute = React.useCallback(
    async (overrideOptions?: SafeApiOptions) => {
      setLoading(true);
      setError(null);

      const result = await safeAdminFetch<T>(endpoint, {
        ...options,
        ...overrideOptions,
      });

      setData(result.data);
      setError(result.error);
      setLoading(false);

      return result;
    },
    [endpoint, options]
  );

  // Auto-fetch on mount if immediate=true
  React.useEffect(() => {
    if (options.immediate) {
      execute();
    }
  }, []);

  return {
    data,
    error,
    loading,
    execute,
    refetch: execute,
  };
}

/**
 * Helper: Merge multiple abort signals
 */
function mergeAbortSignals(...signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();

  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort();
      break;
    }
    signal.addEventListener('abort', () => controller.abort());
  }

  return controller.signal;
}

/**
 * Helper: Delay (for retries)
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Defensive null checks for API responses
 */
export function safeApiData<T>(data: T | null | undefined, fallback: T): T {
  return data ?? fallback;
}

export function safeApiArray<T>(data: T[] | null | undefined): T[] {
  return Array.isArray(data) ? data : [];
}

export function safeApiString(data: string | null | undefined, fallback = ''): string {
  return data ?? fallback;
}

export function safeApiNumber(data: number | null | undefined, fallback = 0): number {
  return typeof data === 'number' ? data : fallback;
}
