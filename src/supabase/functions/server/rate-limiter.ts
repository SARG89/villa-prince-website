/**
 * 🛡️ ENTERPRISE-GRADE RATE LIMITING
 * 
 * Multi-tier rate limiting:
 * - Per-tenant limits
 * - Per-IP limits
 * - Per-endpoint limits
 * - Sliding window algorithm
 */

import * as kv from './kv_store.tsx';

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  identifier: string;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

/**
 * Rate limit presets for different endpoint types
 */
export const RateLimits = {
  // Authentication endpoints (very strict)
  AUTH: { maxRequests: 5, windowMs: 60000 }, // 5/min
  
  // Messaging endpoints (moderate)
  MESSAGING: { maxRequests: 30, windowMs: 60000 }, // 30/min
  
  // Booking creation (strict)
  BOOKING_CREATE: { maxRequests: 10, windowMs: 60000 }, // 10/min
  
  // General API (lenient)
  GENERAL_API: { maxRequests: 100, windowMs: 60000 }, // 100/min
  
  // Admin operations (moderate)
  ADMIN: { maxRequests: 50, windowMs: 60000 }, // 50/min
  
  // Public read operations (very lenient)
  PUBLIC_READ: { maxRequests: 200, windowMs: 60000 }, // 200/min
};

/**
 * Check rate limit using sliding window algorithm
 */
export async function checkRateLimit(
  tenantId: string,
  identifier: string, // IP or userId
  config: { maxRequests: number; windowMs: number }
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  
  const key = `ratelimit:${tenantId}:${identifier}`;
  
  try {
    // Get current request log
    const stored = await kv.get(key);
    let requests: number[] = stored ? JSON.parse(stored) : [];
    
    // Remove old requests outside the window
    requests = requests.filter(timestamp => timestamp > windowStart);
    
    // Check if limit exceeded
    if (requests.length >= config.maxRequests) {
      const oldestRequest = Math.min(...requests);
      const resetAt = oldestRequest + config.windowMs;
      
      return {
        allowed: false,
        remaining: 0,
        resetAt,
      };
    }
    
    // Add current request
    requests.push(now);
    
    // Store updated log (expire after window duration)
    await kv.set(key, JSON.stringify(requests), Math.ceil(config.windowMs / 1000));
    
    return {
      allowed: true,
      remaining: config.maxRequests - requests.length,
      resetAt: now + config.windowMs,
    };
  } catch (error) {
    console.error('[RATE_LIMIT] Error checking rate limit:', error);
    // Fail open (allow request) to prevent rate limiter from breaking the API
    return {
      allowed: true,
      remaining: config.maxRequests,
      resetAt: now + config.windowMs,
    };
  }
}

/**
 * Middleware: Rate limit by IP + tenant
 */
export async function rateLimitMiddleware(
  c: any,
  config: { maxRequests: number; windowMs: number }
) {
  const tenantId = c.get('tenantId') as string || 'default';
  const ip = c.req.header('x-forwarded-for') || c.req.header('cf-connecting-ip') || 'unknown';
  
  const result = await checkRateLimit(tenantId, `ip:${ip}`, config);
  
  // Add rate limit headers
  c.header('X-RateLimit-Limit', String(config.maxRequests));
  c.header('X-RateLimit-Remaining', String(result.remaining));
  c.header('X-RateLimit-Reset', String(result.resetAt));
  
  if (!result.allowed) {
    const retryAfter = Math.ceil((result.resetAt - Date.now()) / 1000);
    c.header('Retry-After', String(retryAfter));
    
    return c.json({
      error: 'Rate limit exceeded',
      retryAfter,
      resetAt: new Date(result.resetAt).toISOString(),
    }, 429);
  }
  
  return null; // Allow request
}

/**
 * Middleware: Rate limit by user + tenant
 */
export async function rateLimitByUser(
  c: any,
  userId: string,
  config: { maxRequests: number; windowMs: number }
) {
  const tenantId = c.get('tenantId') as string || 'default';
  
  const result = await checkRateLimit(tenantId, `user:${userId}`, config);
  
  if (!result.allowed) {
    const retryAfter = Math.ceil((result.resetAt - Date.now()) / 1000);
    
    return c.json({
      error: 'Rate limit exceeded',
      retryAfter,
      resetAt: new Date(result.resetAt).toISOString(),
    }, 429);
  }
  
  return null;
}

/**
 * Combined rate limiter: Check both IP and user
 */
export async function rateLimitCombined(
  c: any,
  userId: string | null,
  config: { maxRequests: number; windowMs: number }
) {
  // Check IP limit
  const ipLimit = await rateLimitMiddleware(c, config);
  if (ipLimit) return ipLimit;
  
  // Check user limit if authenticated
  if (userId) {
    const userLimit = await rateLimitByUser(c, userId, config);
    if (userLimit) return userLimit;
  }
  
  return null;
}

/**
 * Reset rate limit for a specific identifier (admin override)
 */
export async function resetRateLimit(
  tenantId: string,
  identifier: string
): Promise<void> {
  const key = `ratelimit:${tenantId}:${identifier}`;
  await kv.del(key);
}

/**
 * Get current rate limit status (for monitoring)
 */
export async function getRateLimitStatus(
  tenantId: string,
  identifier: string,
  config: { maxRequests: number; windowMs: number }
): Promise<{ current: number; max: number; remaining: number }> {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  
  const key = `ratelimit:${tenantId}:${identifier}`;
  const stored = await kv.get(key);
  let requests: number[] = stored ? JSON.parse(stored) : [];
  
  requests = requests.filter(timestamp => timestamp > windowStart);
  
  return {
    current: requests.length,
    max: config.maxRequests,
    remaining: Math.max(0, config.maxRequests - requests.length),
  };
}
