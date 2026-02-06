/**
 * 🏥 ENTERPRISE HEALTH CHECKS
 * 
 * Multi-tier health monitoring:
 * - Basic health (/health)
 * - Database health (/health/db)
 * - KV store health (/health/kv)
 * - External dependencies (/health/deps)
 * - Full system check (/health/full)
 */

import * as kv from './kv_store.tsx';
import { createClient } from 'jsr:@supabase/supabase-js@2';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  checks: {
    [key: string]: {
      status: 'pass' | 'fail' | 'warn';
      message?: string;
      responseTime?: number;
      details?: any;
    };
  };
}

const startTime = Date.now();

/**
 * Basic health check - just returns OK
 */
export async function basicHealth(): Promise<HealthStatus> {
  return {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Date.now() - startTime,
    checks: {
      server: {
        status: 'pass',
        message: 'Server is running',
      },
    },
  };
}

/**
 * Database health check
 */
export async function databaseHealth(): Promise<HealthStatus> {
  const checks: HealthStatus['checks'] = {};
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

  // Check database connection
  const dbStart = Date.now();
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    // Simple query to check connection
    const { error } = await supabase.from('kv_store_f4a8a6e8').select('key').limit(1);

    const responseTime = Date.now() - dbStart;

    if (error) {
      checks.database = {
        status: 'fail',
        message: `Database error: ${error.message}`,
        responseTime,
      };
      overallStatus = 'unhealthy';
    } else {
      checks.database = {
        status: responseTime > 1000 ? 'warn' : 'pass',
        message: responseTime > 1000 ? 'Slow response' : 'Connected',
        responseTime,
      };
      if (responseTime > 1000) overallStatus = 'degraded';
    }
  } catch (error: any) {
    checks.database = {
      status: 'fail',
      message: `Connection failed: ${error.message}`,
      responseTime: Date.now() - dbStart,
    };
    overallStatus = 'unhealthy';
  }

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: Date.now() - startTime,
    checks,
  };
}

/**
 * KV store health check
 */
export async function kvHealth(): Promise<HealthStatus> {
  const checks: HealthStatus['checks'] = {};
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

  // Test write
  const writeStart = Date.now();
  try {
    await kv.set('health_check_test', { timestamp: Date.now() }, 60);
    const writeTime = Date.now() - writeStart;

    checks.kv_write = {
      status: writeTime > 500 ? 'warn' : 'pass',
      message: writeTime > 500 ? 'Slow write' : 'Write successful',
      responseTime: writeTime,
    };
    if (writeTime > 500) overallStatus = 'degraded';
  } catch (error: any) {
    checks.kv_write = {
      status: 'fail',
      message: `Write failed: ${error.message}`,
      responseTime: Date.now() - writeStart,
    };
    overallStatus = 'unhealthy';
  }

  // Test read
  const readStart = Date.now();
  try {
    await kv.get('health_check_test');
    const readTime = Date.now() - readStart;

    checks.kv_read = {
      status: readTime > 500 ? 'warn' : 'pass',
      message: readTime > 500 ? 'Slow read' : 'Read successful',
      responseTime: readTime,
    };
    if (readTime > 500) overallStatus = 'degraded';
  } catch (error: any) {
    checks.kv_read = {
      status: 'fail',
      message: `Read failed: ${error.message}`,
      responseTime: Date.now() - readStart,
    };
    overallStatus = 'unhealthy';
  }

  // Test delete
  const deleteStart = Date.now();
  try {
    await kv.del('health_check_test');
    const deleteTime = Date.now() - deleteStart;

    checks.kv_delete = {
      status: deleteTime > 500 ? 'warn' : 'pass',
      message: deleteTime > 500 ? 'Slow delete' : 'Delete successful',
      responseTime: deleteTime,
    };
    if (deleteTime > 500) overallStatus = 'degraded';
  } catch (error: any) {
    checks.kv_delete = {
      status: 'fail',
      message: `Delete failed: ${error.message}`,
      responseTime: Date.now() - deleteStart,
    };
    overallStatus = 'unhealthy';
  }

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: Date.now() - startTime,
    checks,
  };
}

/**
 * External dependencies health check
 */
export async function dependenciesHealth(): Promise<HealthStatus> {
  const checks: HealthStatus['checks'] = {};
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

  // Check Resend API (email)
  const resendStart = Date.now();
  try {
    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (resendKey) {
      // Just check if key exists, don't actually send
      checks.resend = {
        status: 'pass',
        message: 'API key configured',
        responseTime: Date.now() - resendStart,
      };
    } else {
      checks.resend = {
        status: 'warn',
        message: 'API key not configured',
      };
      overallStatus = 'degraded';
    }
  } catch (error: any) {
    checks.resend = {
      status: 'fail',
      message: `Check failed: ${error.message}`,
    };
    overallStatus = 'unhealthy';
  }

  // Check Africas Talking API (SMS/WhatsApp)
  const atStart = Date.now();
  try {
    const atKey = Deno.env.get('AFRICAS_TALKING_API_KEY');
    const atUsername = Deno.env.get('AFRICAS_TALKING_USERNAME');
    if (atKey && atUsername) {
      checks.africas_talking = {
        status: 'pass',
        message: 'API configured',
        responseTime: Date.now() - atStart,
      };
    } else {
      checks.africas_talking = {
        status: 'warn',
        message: 'API not fully configured',
      };
      overallStatus = 'degraded';
    }
  } catch (error: any) {
    checks.africas_talking = {
      status: 'fail',
      message: `Check failed: ${error.message}`,
    };
    overallStatus = 'unhealthy';
  }

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: Date.now() - startTime,
    checks,
  };
}

/**
 * Full system health check (all components)
 */
export async function fullHealth(): Promise<HealthStatus> {
  const [basic, db, kvStore, deps] = await Promise.all([
    basicHealth(),
    databaseHealth(),
    kvHealth(),
    dependenciesHealth(),
  ]);

  const allChecks = {
    ...basic.checks,
    ...db.checks,
    ...kvStore.checks,
    ...deps.checks,
  };

  // Determine overall status
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

  for (const check of Object.values(allChecks)) {
    if (check.status === 'fail') {
      overallStatus = 'unhealthy';
      break;
    } else if (check.status === 'warn' && overallStatus === 'healthy') {
      overallStatus = 'degraded';
    }
  }

  // Calculate average response time
  const responseTimes = Object.values(allChecks)
    .map(c => c.responseTime)
    .filter(t => t !== undefined) as number[];

  const avgResponseTime = responseTimes.length > 0
    ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
    : 0;

  return {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: Date.now() - startTime,
    checks: {
      ...allChecks,
      performance: {
        status: avgResponseTime > 1000 ? 'warn' : 'pass',
        message: `Average response time: ${avgResponseTime.toFixed(0)}ms`,
        responseTime: avgResponseTime,
        details: {
          avgResponseTime,
          totalChecks: Object.keys(allChecks).length,
          passedChecks: Object.values(allChecks).filter(c => c.status === 'pass').length,
          failedChecks: Object.values(allChecks).filter(c => c.status === 'fail').length,
          warnChecks: Object.values(allChecks).filter(c => c.status === 'warn').length,
        },
      },
    },
  };
}

/**
 * Get metrics for monitoring dashboard
 */
export async function getHealthMetrics() {
  const health = await fullHealth();

  return {
    uptime: health.uptime,
    status: health.status,
    checksTotal: Object.keys(health.checks).length,
    checksPassed: Object.values(health.checks).filter(c => c.status === 'pass').length,
    checksFailed: Object.values(health.checks).filter(c => c.status === 'fail').length,
    checksWarning: Object.values(health.checks).filter(c => c.status === 'warn').length,
    avgResponseTime: health.checks.performance?.responseTime || 0,
    timestamp: health.timestamp,
  };
}
