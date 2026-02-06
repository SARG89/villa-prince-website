/**
 * E1.1: AUDIT LOGS - GOVERNANCE & COMPLIANCE LAYER
 * 
 * Provides immutable audit trail for:
 * - Settings changes (who changed notification settings?)
 * - Manual actions (who sent this SMS?)
 * - Template changes (who modified the email template?)
 * - SLA events (when did ticket breach SLA?)
 * - Admin operations (who cancelled this booking?)
 * 
 * Compliance: GDPR Article 30 (Record of Processing Activities)
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPES & INTERFACES
// ================================

export type AuditAction = 
  // Settings
  | 'settings.notification.update'
  | 'settings.pricing.update'
  | 'settings.tenant.update'
  | 'settings.ical.create'
  | 'settings.ical.update'
  | 'settings.ical.delete'
  
  // Notifications
  | 'notification.send.manual'
  | 'notification.send.auto'
  | 'notification.template.update'
  
  // Bookings
  | 'booking.create'
  | 'booking.modify'
  | 'booking.cancel'
  | 'booking.checkin'
  | 'booking.checkout'
  | 'booking.price.override' // ✅ ENTERPRISE: Price override tracking
  | 'booking.manual.edit' // ✅ ENTERPRISE: Manual booking edits
  
  // Availability
  | 'availability.block'
  | 'availability.unblock'
  
  // Tickets
  | 'ticket.create'
  | 'ticket.update'
  | 'ticket.assign'
  | 'ticket.resolve'
  | 'ticket.reopen'
  | 'ticket.sla.breach'
  | 'ticket.status.change' // ✅ ENTERPRISE: Status change tracking
  
  // Messages
  | 'message.send'
  | 'message.read'
  
  // Admin
  | 'admin.login'
  | 'admin.logout'
  | 'admin.role.change'
  | 'admin.user.create'
  | 'admin.user.delete'
  | 'admin.password.reset' // ✅ ENTERPRISE: Password reset tracking
  | 'admin.2fa.enable' // ✅ ENTERPRISE: 2FA tracking
  | 'admin.2fa.disable'
  
  // Payments
  | 'payment.initiate'
  | 'payment.success'
  | 'payment.failed'
  | 'payment.refund' // ✅ ENTERPRISE: Refund tracking
  | 'payment.chargeback' // ✅ ENTERPRISE: Chargeback tracking
  | 'payment.adjustment' // ✅ ENTERPRISE: Manual adjustments
  
  // System
  | 'system.error'
  | 'system.backup'
  | 'system.restore'
  | 'system.rate_limit' // ✅ ENTERPRISE: Rate limit violations
  | 'system.security_alert'; // ✅ ENTERPRISE: Security incidents

export type AuditSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface AuditLogEntry {
  id: string; // audit_<timestamp>_<random>
  tenantId: string;
  
  // WHO
  actor: {
    userId?: string;
    userEmail?: string;
    userName?: string;
    userRole?: string;
    isSystem?: boolean; // true for automated actions
  };
  
  // WHAT
  action: AuditAction;
  entity: {
    type: string; // 'booking', 'notification', 'ticket', etc.
    id?: string; // Entity ID (bookingId, notificationId, etc.)
    name?: string; // Human-readable name
  };
  changes?: {
    before?: Record<string, any>;
    after?: Record<string, any>;
    diff?: Array<{ field: string; old: any; new: any }>;
  };
  
  // WHEN
  timestamp: string; // ISO 8601
  
  // WHERE
  context: {
    ip?: string;
    userAgent?: string;
    location?: string; // Derived from IP
  };
  
  // WHY
  metadata?: {
    reason?: string; // Admin-provided reason
    triggeredBy?: string; // What triggered this action?
    relatedId?: string; // Related entity ID (e.g., bookingId for a payment)
    externalEventId?: string; // External system reference
    [key: string]: any;
  };
  
  // SEVERITY
  severity: AuditSeverity;
  
  // RESULT
  success: boolean;
  error?: string;
}

// ================================
// CORE AUDIT LOG FUNCTION
// ================================

export async function logAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<string> {
  const auditId = `audit_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const timestamp = new Date().toISOString();
  
  const fullEntry: AuditLogEntry = {
    id: auditId,
    timestamp,
    ...entry
  };
  
  // Store in KV with composite key for efficient queries
  const key = `audit_log:${entry.tenantId}:${timestamp}:${auditId}`;
  await kv.set(key, fullEntry);
  
  // Also store in action-specific index for fast filtering
  const actionKey = `audit_index:${entry.tenantId}:action:${entry.action}:${timestamp}`;
  await kv.set(actionKey, { auditId, timestamp });
  
  // Store in entity-specific index
  if (entry.entity.id) {
    const entityKey = `audit_index:${entry.tenantId}:entity:${entry.entity.type}:${entry.entity.id}:${timestamp}`;
    await kv.set(entityKey, { auditId, timestamp });
  }
  
  // Store in user-specific index
  if (entry.actor.userId) {
    const userKey = `audit_index:${entry.tenantId}:user:${entry.actor.userId}:${timestamp}`;
    await kv.set(userKey, { auditId, timestamp });
  }
  
  // Log to console for real-time monitoring
  console.log(`[Audit:${auditId}] ${entry.action} by ${entry.actor.userName || entry.actor.userId || 'system'} - ${entry.success ? '✅' : '❌'}`);
  
  return auditId;
}

// ================================
// HELPER: CALCULATE DIFF
// ================================

export function calculateDiff(
  before: Record<string, any>,
  after: Record<string, any>
): Array<{ field: string; old: any; new: any }> {
  const diff: Array<{ field: string; old: any; new: any }> = [];
  
  // Get all unique keys
  const allKeys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  
  for (const key of allKeys) {
    const oldValue = before?.[key];
    const newValue = after?.[key];
    
    // Skip if values are the same
    if (JSON.stringify(oldValue) === JSON.stringify(newValue)) {
      continue;
    }
    
    diff.push({
      field: key,
      old: oldValue,
      new: newValue
    });
  }
  
  return diff;
}

// ================================
// QUERY AUDIT LOGS
// ================================

export interface AuditLogQuery {
  tenantId: string;
  startDate?: string; // ISO 8601
  endDate?: string;   // ISO 8601
  action?: AuditAction;
  entityType?: string;
  entityId?: string;
  userId?: string;
  severity?: AuditSeverity;
  success?: boolean;
  limit?: number;
  offset?: number;
}

export async function queryAuditLogs(query: AuditLogQuery): Promise<{ logs: AuditLogEntry[]; total: number }> {
  const { tenantId, startDate, endDate, action, entityType, entityId, userId, severity, success, limit = 100, offset = 0 } = query;
  
  let logs: AuditLogEntry[] = [];
  
  // Use most specific index if available
  if (action) {
    // Query by action
    const actionPrefix = `audit_index:${tenantId}:action:${action}`;
    const actionIndices = await kv.getByPrefix(actionPrefix);
    
    for (const index of actionIndices) {
      const { auditId, timestamp } = index as any;
      if (startDate && timestamp < startDate) continue;
      if (endDate && timestamp > endDate) continue;
      
      const logKey = `audit_log:${tenantId}:${timestamp}:${auditId}`;
      const log = await kv.get(logKey);
      if (log) logs.push(log as AuditLogEntry);
    }
  } else if (entityType && entityId) {
    // Query by entity
    const entityPrefix = `audit_index:${tenantId}:entity:${entityType}:${entityId}`;
    const entityIndices = await kv.getByPrefix(entityPrefix);
    
    for (const index of entityIndices) {
      const { auditId, timestamp } = index as any;
      if (startDate && timestamp < startDate) continue;
      if (endDate && timestamp > endDate) continue;
      
      const logKey = `audit_log:${tenantId}:${timestamp}:${auditId}`;
      const log = await kv.get(logKey);
      if (log) logs.push(log as AuditLogEntry);
    }
  } else if (userId) {
    // Query by user
    const userPrefix = `audit_index:${tenantId}:user:${userId}`;
    const userIndices = await kv.getByPrefix(userPrefix);
    
    for (const index of userIndices) {
      const { auditId, timestamp } = index as any;
      if (startDate && timestamp < startDate) continue;
      if (endDate && timestamp > endDate) continue;
      
      const logKey = `audit_log:${tenantId}:${timestamp}:${auditId}`;
      const log = await kv.get(logKey);
      if (log) logs.push(log as AuditLogEntry);
    }
  } else {
    // Full scan (slow, but works)
    const prefix = `audit_log:${tenantId}`;
    const allLogs = await kv.getByPrefix(prefix);
    logs = allLogs as AuditLogEntry[];
    
    // Filter by date range
    if (startDate || endDate) {
      logs = logs.filter(log => {
        if (startDate && log.timestamp < startDate) return false;
        if (endDate && log.timestamp > endDate) return false;
        return true;
      });
    }
  }
  
  // Apply additional filters
  if (severity) {
    logs = logs.filter(log => log.severity === severity);
  }
  if (success !== undefined) {
    logs = logs.filter(log => log.success === success);
  }
  if (entityType && !entityId) {
    logs = logs.filter(log => log.entity.type === entityType);
  }
  
  // Sort by timestamp (newest first)
  logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  
  const total = logs.length;
  
  // Apply pagination
  logs = logs.slice(offset, offset + limit);
  
  return { logs, total };
}

// ================================
// CONVENIENCE FUNCTIONS
// ================================

export async function logSettingsChange(
  tenantId: string,
  actor: AuditLogEntry['actor'],
  settingType: string,
  before: Record<string, any>,
  after: Record<string, any>,
  reason?: string
): Promise<string> {
  return logAudit({
    tenantId,
    actor,
    action: `settings.${settingType}.update` as AuditAction,
    entity: {
      type: 'settings',
      id: settingType,
      name: `${settingType} settings`
    },
    changes: {
      before,
      after,
      diff: calculateDiff(before, after)
    },
    metadata: { reason },
    severity: 'info',
    success: true,
    context: {}
  });
}

export async function logBookingOperation(
  tenantId: string,
  actor: AuditLogEntry['actor'],
  operation: 'create' | 'modify' | 'cancel',
  bookingId: string,
  bookingData: Record<string, any>,
  reason?: string
): Promise<string> {
  return logAudit({
    tenantId,
    actor,
    action: `booking.${operation}` as AuditAction,
    entity: {
      type: 'booking',
      id: bookingId,
      name: `Booking ${bookingData.bookingRef || bookingId}`
    },
    metadata: {
      reason,
      bookingRef: bookingData.bookingRef,
      guestName: bookingData.guestName,
      checkIn: bookingData.checkIn,
      checkOut: bookingData.checkOut
    },
    severity: operation === 'cancel' ? 'warning' : 'info',
    success: true,
    context: {}
  });
}

export async function logNotificationSend(
  tenantId: string,
  actor: AuditLogEntry['actor'],
  notificationId: string,
  template: string,
  recipient: string,
  channels: string[],
  isManual: boolean,
  success: boolean,
  error?: string
): Promise<string> {
  return logAudit({
    tenantId,
    actor,
    action: isManual ? 'notification.send.manual' : 'notification.send.auto',
    entity: {
      type: 'notification',
      id: notificationId,
      name: `${template} to ${recipient}`
    },
    metadata: {
      template,
      recipient,
      channels: channels.join(', '),
      isManual
    },
    severity: success ? 'info' : 'error',
    success,
    error,
    context: {}
  });
}

export async function logTicketOperation(
  tenantId: string,
  actor: AuditLogEntry['actor'],
  operation: 'create' | 'update' | 'assign' | 'resolve' | 'reopen',
  ticketId: string,
  ticketData: Record<string, any>,
  changes?: { before?: Record<string, any>; after?: Record<string, any> }
): Promise<string> {
  return logAudit({
    tenantId,
    actor,
    action: `ticket.${operation}` as AuditAction,
    entity: {
      type: 'ticket',
      id: ticketId,
      name: `Ticket #${ticketData.ticketNumber || ticketId}`
    },
    changes: changes ? {
      ...changes,
      diff: changes.before && changes.after ? calculateDiff(changes.before, changes.after) : undefined
    } : undefined,
    metadata: {
      ticketNumber: ticketData.ticketNumber,
      subject: ticketData.subject,
      priority: ticketData.priority,
      status: ticketData.status
    },
    severity: operation === 'resolve' ? 'info' : operation === 'reopen' ? 'warning' : 'info',
    success: true,
    context: {}
  });
}

export async function logSLABreach(
  tenantId: string,
  ticketId: string,
  ticketNumber: string,
  slaType: 'response' | 'resolution',
  targetMinutes: number,
  actualMinutes: number
): Promise<string> {
  return logAudit({
    tenantId,
    actor: {
      isSystem: true
    },
    action: 'ticket.sla.breach',
    entity: {
      type: 'ticket',
      id: ticketId,
      name: `Ticket #${ticketNumber}`
    },
    metadata: {
      slaType,
      targetMinutes,
      actualMinutes,
      breachAmount: actualMinutes - targetMinutes
    },
    severity: 'critical',
    success: true,
    context: {}
  });
}

export async function logAdminAction(
  tenantId: string,
  actor: AuditLogEntry['actor'],
  action: 'login' | 'logout' | 'role.change',
  context: { ip?: string; userAgent?: string },
  metadata?: Record<string, any>
): Promise<string> {
  return logAudit({
    tenantId,
    actor,
    action: `admin.${action}` as AuditAction,
    entity: {
      type: 'admin',
      id: actor.userId,
      name: actor.userName
    },
    metadata,
    severity: action === 'role.change' ? 'warning' : 'info',
    success: true,
    context
  });
}

// ================================
// EXPORT AUDIT LOGS
// ================================

export async function exportAuditLogs(
  query: AuditLogQuery,
  format: 'json' | 'csv'
): Promise<string> {
  const { logs } = await queryAuditLogs({ ...query, limit: 10000 });
  
  if (format === 'json') {
    return JSON.stringify(logs, null, 2);
  }
  
  // CSV format
  const headers = [
    'Timestamp',
    'Action',
    'Actor',
    'Entity Type',
    'Entity ID',
    'Success',
    'Severity',
    'Changes',
    'Reason'
  ];
  
  const rows = logs.map(log => [
    log.timestamp,
    log.action,
    log.actor.userName || log.actor.userEmail || log.actor.userId || 'System',
    log.entity.type,
    log.entity.id || '',
    log.success ? 'Yes' : 'No',
    log.severity,
    log.changes?.diff ? log.changes.diff.map(d => `${d.field}: ${d.old} → ${d.new}`).join('; ') : '',
    log.metadata?.reason || ''
  ]);
  
  const csvLines = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ];
  
  return csvLines.join('\n');
}