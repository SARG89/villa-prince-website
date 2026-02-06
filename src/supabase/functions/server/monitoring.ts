/**
 * E3.1: REAL-TIME MONITORING & ALERTS SYSTEM
 * 
 * Enterprise-grade system monitoring with:
 * - Health checks & uptime tracking
 * - Performance metrics (API latency, error rates)
 * - Alert configuration & notification
 * - Incident tracking & resolution
 * - Time-series metrics storage
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number; // seconds
  checks: {
    database: CheckResult;
    api: CheckResult;
    storage: CheckResult;
  };
  metrics: {
    responseTime: number; // ms
    errorRate: number; // percentage
    activeConnections: number;
    memoryUsage?: number; // MB
  };
}

export interface CheckResult {
  status: 'pass' | 'fail';
  responseTime?: number;
  error?: string;
  lastChecked: string;
}

export interface MetricSnapshot {
  id: string;
  tenantId: string;
  timestamp: string;
  metricType: 'api_latency' | 'error_rate' | 'db_performance' | 'uptime' | 'memory' | 'cpu';
  value: number;
  unit: string;
  metadata?: Record<string, any>;
}

export interface Alert {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  enabled: boolean;
  metricType: string;
  condition: 'greater_than' | 'less_than' | 'equals';
  threshold: number;
  duration: number; // seconds - how long condition must persist
  channels: ('email' | 'sms' | 'webhook')[];
  webhookUrl?: string;
  createdAt: string;
  lastTriggered?: string;
  triggerCount: number;
}

export interface Incident {
  id: string;
  tenantId: string;
  alertId?: string;
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'open' | 'investigating' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  notes: string[];
  affectedServices: string[];
  metadata?: Record<string, any>;
}

export interface MonitoringStats {
  uptime: number; // percentage
  averageResponseTime: number; // ms
  errorRate: number; // percentage
  totalRequests: number;
  totalErrors: number;
  activeIncidents: number;
  alertsTriggered: number;
  period: {
    start: string;
    end: string;
  };
}

// ================================
// SYSTEM START TIME
// ================================

let systemStartTime = Date.now();

export function initializeMonitoring() {
  systemStartTime = Date.now();
}

export function getUptime(): number {
  return Math.floor((Date.now() - systemStartTime) / 1000); // seconds
}

// ================================
// HEALTH CHECKS
// ================================

/**
 * Perform comprehensive health check
 */
export async function performHealthCheck(tenantId: string): Promise<HealthStatus> {
  const startTime = Date.now();
  
  // Database health check
  const dbCheck = await checkDatabase();
  
  // API health check
  const apiCheck = await checkAPI();
  
  // Storage health check
  const storageCheck = await checkStorage();
  
  // Calculate overall status
  const allPassing = dbCheck.status === 'pass' && apiCheck.status === 'pass' && storageCheck.status === 'pass';
  const anyFailing = dbCheck.status === 'fail' || apiCheck.status === 'fail' || storageCheck.status === 'fail';
  
  const status: 'healthy' | 'degraded' | 'unhealthy' = 
    anyFailing ? 'unhealthy' : 
    allPassing ? 'healthy' : 'degraded';
  
  // Get recent metrics
  const recentMetrics = await getRecentMetrics(tenantId, 5); // last 5 minutes
  const avgResponseTime = recentMetrics
    .filter(m => m.metricType === 'api_latency')
    .reduce((sum, m) => sum + m.value, 0) / Math.max(1, recentMetrics.filter(m => m.metricType === 'api_latency').length);
  
  const errorMetrics = recentMetrics.filter(m => m.metricType === 'error_rate');
  const errorRate = errorMetrics.length > 0 ? errorMetrics[errorMetrics.length - 1].value : 0;
  
  const healthStatus: HealthStatus = {
    status,
    timestamp: new Date().toISOString(),
    uptime: getUptime(),
    checks: {
      database: dbCheck,
      api: apiCheck,
      storage: storageCheck
    },
    metrics: {
      responseTime: Math.round(avgResponseTime) || 0,
      errorRate: Math.round(errorRate * 100) / 100,
      activeConnections: 0 // Placeholder
    }
  };
  
  // Store health snapshot
  await recordMetric(tenantId, {
    metricType: 'uptime',
    value: status === 'healthy' ? 1 : 0,
    unit: 'boolean'
  });
  
  return healthStatus;
}

async function checkDatabase(): Promise<CheckResult> {
  const startTime = Date.now();
  try {
    // Try to read/write to KV store
    const testKey = 'health_check_test';
    const testValue = { timestamp: Date.now() };
    
    await kv.set(testKey, testValue);
    const result = await kv.get(testKey);
    await kv.del(testKey);
    
    const responseTime = Date.now() - startTime;
    
    if (result && typeof result === 'object' && 'timestamp' in result) {
      return {
        status: 'pass',
        responseTime,
        lastChecked: new Date().toISOString()
      };
    }
    
    return {
      status: 'fail',
      error: 'Database read/write test failed',
      lastChecked: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      status: 'fail',
      error: error.message || 'Database check failed',
      lastChecked: new Date().toISOString()
    };
  }
}

async function checkAPI(): Promise<CheckResult> {
  const startTime = Date.now();
  try {
    // Simple API health check - just measure response time of this function
    await new Promise(resolve => setTimeout(resolve, 5)); // Simulate minimal work
    
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'pass',
      responseTime,
      lastChecked: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      status: 'fail',
      error: error.message || 'API check failed',
      lastChecked: new Date().toISOString()
    };
  }
}

async function checkStorage(): Promise<CheckResult> {
  const startTime = Date.now();
  try {
    // Check KV storage availability
    const testResult = await kv.get('_storage_health_check');
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'pass',
      responseTime,
      lastChecked: new Date().toISOString()
    };
  } catch (error: any) {
    return {
      status: 'fail',
      error: error.message || 'Storage check failed',
      lastChecked: new Date().toISOString()
    };
  }
}

// ================================
// METRICS COLLECTION
// ================================

/**
 * Record a metric snapshot
 */
export async function recordMetric(
  tenantId: string,
  metric: {
    metricType: MetricSnapshot['metricType'];
    value: number;
    unit: string;
    metadata?: Record<string, any>;
  }
): Promise<MetricSnapshot> {
  const snapshot: MetricSnapshot = {
    id: `metric_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    tenantId,
    timestamp: new Date().toISOString(),
    ...metric
  };
  
  const key = `monitoring:${tenantId}:metric:${snapshot.id}`;
  await kv.set(key, snapshot);
  
  // Also store in time-series index for quick retrieval
  const timeKey = `monitoring:${tenantId}:timeseries:${metric.metricType}:${snapshot.timestamp}`;
  await kv.set(timeKey, snapshot.id);
  
  return snapshot;
}

/**
 * Get recent metrics
 */
export async function getRecentMetrics(
  tenantId: string,
  minutes: number = 60,
  metricType?: MetricSnapshot['metricType']
): Promise<MetricSnapshot[]> {
  const prefix = `monitoring:${tenantId}:metric:`;
  const allMetrics = await kv.getByPrefix(prefix);
  
  const cutoffTime = new Date(Date.now() - minutes * 60 * 1000);
  
  return allMetrics
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as MetricSnapshot)
    .filter(m => {
      const metricTime = new Date(m.timestamp);
      const matchesType = !metricType || m.metricType === metricType;
      return metricTime >= cutoffTime && matchesType;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

/**
 * Get monitoring statistics for a period
 */
export async function getMonitoringStats(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<MonitoringStats> {
  const metrics = await getRecentMetrics(tenantId, 10080); // 7 days in minutes
  
  const periodMetrics = metrics.filter(m => {
    const timestamp = new Date(m.timestamp);
    return timestamp >= new Date(startDate) && timestamp <= new Date(endDate);
  });
  
  // Calculate uptime
  const uptimeMetrics = periodMetrics.filter(m => m.metricType === 'uptime');
  const uptime = uptimeMetrics.length > 0
    ? (uptimeMetrics.filter(m => m.value === 1).length / uptimeMetrics.length) * 100
    : 100;
  
  // Calculate average response time
  const latencyMetrics = periodMetrics.filter(m => m.metricType === 'api_latency');
  const averageResponseTime = latencyMetrics.length > 0
    ? latencyMetrics.reduce((sum, m) => sum + m.value, 0) / latencyMetrics.length
    : 0;
  
  // Calculate error rate
  const errorMetrics = periodMetrics.filter(m => m.metricType === 'error_rate');
  const errorRate = errorMetrics.length > 0
    ? errorMetrics[errorMetrics.length - 1].value
    : 0;
  
  // Get incidents
  const incidents = await getIncidents(tenantId, 'open');
  
  // Get alerts triggered
  const alerts = await listAlerts(tenantId);
  const alertsTriggered = alerts.reduce((sum, a) => sum + a.triggerCount, 0);
  
  return {
    uptime: Math.round(uptime * 100) / 100,
    averageResponseTime: Math.round(averageResponseTime * 100) / 100,
    errorRate: Math.round(errorRate * 100) / 100,
    totalRequests: latencyMetrics.length,
    totalErrors: Math.round(latencyMetrics.length * (errorRate / 100)),
    activeIncidents: incidents.length,
    alertsTriggered,
    period: {
      start: startDate,
      end: endDate
    }
  };
}

// ================================
// ALERT MANAGEMENT
// ================================

/**
 * Create an alert
 */
export async function createAlert(
  tenantId: string,
  alert: Omit<Alert, 'id' | 'tenantId' | 'createdAt' | 'triggerCount'>
): Promise<Alert> {
  const newAlert: Alert = {
    id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    tenantId,
    createdAt: new Date().toISOString(),
    triggerCount: 0,
    ...alert
  };
  
  const key = `monitoring:${tenantId}:alert:${newAlert.id}`;
  await kv.set(key, newAlert);
  
  return newAlert;
}

/**
 * List all alerts
 */
export async function listAlerts(tenantId: string): Promise<Alert[]> {
  const prefix = `monitoring:${tenantId}:alert:`;
  const allAlerts = await kv.getByPrefix(prefix);
  
  return allAlerts
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Alert)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Update an alert
 */
export async function updateAlert(
  tenantId: string,
  alertId: string,
  updates: Partial<Alert>
): Promise<Alert | null> {
  const key = `monitoring:${tenantId}:alert:${alertId}`;
  const existing = await kv.get(key) as Alert | null;
  
  if (!existing) return null;
  
  const updated: Alert = {
    ...existing,
    ...updates,
    id: alertId,
    tenantId,
    createdAt: existing.createdAt
  };
  
  await kv.set(key, updated);
  return updated;
}

/**
 * Delete an alert
 */
export async function deleteAlert(tenantId: string, alertId: string): Promise<boolean> {
  const key = `monitoring:${tenantId}:alert:${alertId}`;
  await kv.del(key);
  return true;
}

/**
 * Evaluate alerts against current metrics
 */
export async function evaluateAlerts(tenantId: string): Promise<Alert[]> {
  const alerts = await listAlerts(tenantId);
  const enabledAlerts = alerts.filter(a => a.enabled);
  const triggeredAlerts: Alert[] = [];
  
  for (const alert of enabledAlerts) {
    const recentMetrics = await getRecentMetrics(
      tenantId,
      Math.ceil(alert.duration / 60),
      alert.metricType as any
    );
    
    if (recentMetrics.length === 0) continue;
    
    // Check if condition is met
    const shouldTrigger = recentMetrics.every(metric => {
      switch (alert.condition) {
        case 'greater_than':
          return metric.value > alert.threshold;
        case 'less_than':
          return metric.value < alert.threshold;
        case 'equals':
          return metric.value === alert.threshold;
        default:
          return false;
      }
    });
    
    if (shouldTrigger) {
      // Update alert
      await updateAlert(tenantId, alert.id, {
        lastTriggered: new Date().toISOString(),
        triggerCount: alert.triggerCount + 1
      });
      
      triggeredAlerts.push(alert);
      
      // Create incident if needed
      await createIncident(tenantId, {
        alertId: alert.id,
        title: `Alert: ${alert.name}`,
        description: alert.description,
        severity: 'warning',
        status: 'open',
        affectedServices: [alert.metricType],
        notes: []
      });
    }
  }
  
  return triggeredAlerts;
}

// ================================
// INCIDENT MANAGEMENT
// ================================

/**
 * Create an incident
 */
export async function createIncident(
  tenantId: string,
  incident: Omit<Incident, 'id' | 'tenantId' | 'createdAt'>
): Promise<Incident> {
  const newIncident: Incident = {
    id: `incident_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    tenantId,
    createdAt: new Date().toISOString(),
    ...incident
  };
  
  const key = `monitoring:${tenantId}:incident:${newIncident.id}`;
  await kv.set(key, newIncident);
  
  return newIncident;
}

/**
 * Get incidents
 */
export async function getIncidents(
  tenantId: string,
  status?: Incident['status']
): Promise<Incident[]> {
  const prefix = `monitoring:${tenantId}:incident:`;
  const allIncidents = await kv.getByPrefix(prefix);
  
  return allIncidents
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Incident)
    .filter(i => !status || i.status === status)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Update incident
 */
export async function updateIncident(
  tenantId: string,
  incidentId: string,
  updates: Partial<Incident>
): Promise<Incident | null> {
  const key = `monitoring:${tenantId}:incident:${incidentId}`;
  const existing = await kv.get(key) as Incident | null;
  
  if (!existing) return null;
  
  const updated: Incident = {
    ...existing,
    ...updates,
    id: incidentId,
    tenantId,
    createdAt: existing.createdAt
  };
  
  await kv.set(key, updated);
  return updated;
}

/**
 * Resolve incident
 */
export async function resolveIncident(
  tenantId: string,
  incidentId: string,
  resolvedBy: string,
  note?: string
): Promise<Incident | null> {
  const key = `monitoring:${tenantId}:incident:${incidentId}`;
  const existing = await kv.get(key) as Incident | null;
  
  if (!existing) return null;
  
  const notes = [...existing.notes];
  if (note) {
    notes.push(`[${new Date().toISOString()}] Resolved by ${resolvedBy}: ${note}`);
  }
  
  const updated: Incident = {
    ...existing,
    status: 'resolved',
    resolvedAt: new Date().toISOString(),
    resolvedBy,
    notes
  };
  
  await kv.set(key, updated);
  return updated;
}

// ================================
// REQUEST TRACKING (for metrics)
// ================================

export interface RequestLog {
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTime: number;
  error?: string;
}

/**
 * Log API request for monitoring
 */
export async function logRequest(
  tenantId: string,
  log: RequestLog
): Promise<void> {
  // Record latency metric
  await recordMetric(tenantId, {
    metricType: 'api_latency',
    value: log.responseTime,
    unit: 'ms',
    metadata: {
      method: log.method,
      path: log.path,
      statusCode: log.statusCode
    }
  });
  
  // Record error if applicable
  if (log.statusCode >= 400) {
    const recentErrors = await getRecentMetrics(tenantId, 5, 'error_rate');
    const recentRequests = await getRecentMetrics(tenantId, 5, 'api_latency');
    
    const errorRate = recentRequests.length > 0
      ? (recentErrors.length / recentRequests.length) * 100
      : 0;
    
    await recordMetric(tenantId, {
      metricType: 'error_rate',
      value: errorRate,
      unit: 'percentage'
    });
  }
}

// ================================
// CLEANUP
// ================================

/**
 * Clean up old metrics (keep last 30 days)
 */
export async function cleanupOldMetrics(tenantId: string, retentionDays: number = 30): Promise<number> {
  const prefix = `monitoring:${tenantId}:metric:`;
  const allMetrics = await kv.getByPrefix(prefix);
  
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
  
  let deletedCount = 0;
  
  for (const item of allMetrics) {
    if (item && typeof item === 'object' && 'id' in item && 'timestamp' in item) {
      const metric = item as MetricSnapshot;
      const metricDate = new Date(metric.timestamp);
      
      if (metricDate < cutoffDate) {
        const key = `monitoring:${tenantId}:metric:${metric.id}`;
        await kv.del(key);
        deletedCount++;
      }
    }
  }
  
  return deletedCount;
}
