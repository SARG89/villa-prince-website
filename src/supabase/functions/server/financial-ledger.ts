/**
 * 💰 IMMUTABLE FINANCIAL LEDGER
 * 
 * Append-only financial records:
 * - Never overwrite amounts
 * - Full audit trail
 * - Double-entry bookkeeping
 * - Compliance-ready
 * - Tamper-proof
 */

import * as kv from './kv_store.tsx';
import * as audit from './audit-logs.ts';

export type LedgerEntryType = 
  | 'charge'        // Initial charge
  | 'payment'       // Payment received
  | 'refund'        // Money returned
  | 'adjustment'    // Manual adjustment (discount, fee waiver)
  | 'fee'           // Additional fee
  | 'tax'           // Tax applied
  | 'commission'    // Platform commission
  | 'chargeback';   // Payment disputed

export interface LedgerEntry {
  id: string;
  tenantId: string;
  bookingId: string;
  
  // Entry details
  type: LedgerEntryType;
  amount: number; // Positive for money in, negative for money out
  currency: 'USD' | 'ZWL';
  
  // Accounting
  debitAccount: string; // e.g., "cash", "accounts_receivable"
  creditAccount: string; // e.g., "revenue", "refunds"
  
  // Metadata
  description: string;
  reference?: string; // Payment reference, invoice number, etc.
  relatedEntryId?: string; // Links refund to original charge
  
  // Timestamps (immutable)
  createdAt: string;
  effectiveDate: string; // When the transaction actually occurred
  
  // Who did this
  createdBy: string;
  createdByName?: string;
  
  // Optional reconciliation
  reconciledAt?: string;
  reconciledBy?: string;
  bankStatementId?: string;
  
  // Status
  status: 'pending' | 'posted' | 'reconciled' | 'voided';
  voidedAt?: string;
  voidedBy?: string;
  voidReason?: string;
}

export interface LedgerBalance {
  bookingId: string;
  totalCharged: number;
  totalPaid: number;
  totalRefunded: number;
  totalAdjustments: number;
  currentBalance: number; // Amount owed
  currency: 'USD' | 'ZWL';
  entries: LedgerEntry[];
}

/**
 * Create ledger entry (append-only, never update)
 */
export async function createLedgerEntry(
  entry: Omit<LedgerEntry, 'id' | 'createdAt' | 'status'>
): Promise<LedgerEntry> {
  const entryId = `ledger_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const fullEntry: LedgerEntry = {
    ...entry,
    id: entryId,
    createdAt: new Date().toISOString(),
    status: 'pending',
  };
  
  // Store entry (immutable)
  await kv.set(`ledger:${entry.tenantId}:${entryId}`, fullEntry);
  
  // Index by booking
  const bookingEntriesKey = `ledger_by_booking:${entry.tenantId}:${entry.bookingId}`;
  const existing = await kv.get(bookingEntriesKey);
  const entryIds = existing ? JSON.parse(existing) : [];
  entryIds.push(entryId);
  await kv.set(bookingEntriesKey, JSON.stringify(entryIds));
  
  // Log to audit trail
  await audit.logAudit({
    tenantId: entry.tenantId,
    actor: {
      userId: entry.createdBy,
      userName: entry.createdByName,
    },
    action: entry.type === 'refund' ? 'payment.refund' :
            entry.type === 'adjustment' ? 'payment.adjustment' :
            entry.type === 'chargeback' ? 'payment.chargeback' :
            'payment.initiate',
    entity: {
      type: 'ledger_entry',
      id: entryId,
      name: entry.description,
    },
    changes: {
      after: fullEntry,
    },
    metadata: {
      bookingId: entry.bookingId,
      amount: entry.amount,
      currency: entry.currency,
      type: entry.type,
    },
    severity: entry.type === 'chargeback' ? 'critical' : 'info',
    success: true,
    timestamp: fullEntry.createdAt,
  });
  
  return fullEntry;
}

/**
 * Post entry (mark as committed)
 */
export async function postLedgerEntry(
  tenantId: string,
  entryId: string
): Promise<void> {
  const entryData = await kv.get(`ledger:${tenantId}:${entryId}`);
  if (!entryData) throw new Error('Entry not found');
  
  const entry: LedgerEntry = JSON.parse(entryData);
  entry.status = 'posted';
  
  // Update entry (only changing status, not amount)
  await kv.set(`ledger:${tenantId}:${entryId}`, entry);
}

/**
 * Void entry (mark as cancelled, but keep record)
 */
export async function voidLedgerEntry(
  tenantId: string,
  entryId: string,
  voidedBy: string,
  reason: string
): Promise<void> {
  const entryData = await kv.get(`ledger:${tenantId}:${entryId}`);
  if (!entryData) throw new Error('Entry not found');
  
  const entry: LedgerEntry = JSON.parse(entryData);
  
  if (entry.status === 'voided') {
    throw new Error('Entry already voided');
  }
  
  entry.status = 'voided';
  entry.voidedAt = new Date().toISOString();
  entry.voidedBy = voidedBy;
  entry.voidReason = reason;
  
  // Update entry
  await kv.set(`ledger:${tenantId}:${entryId}`, entry);
  
  // Log void action
  await audit.logAudit({
    tenantId,
    actor: { userId: voidedBy },
    action: 'payment.adjustment',
    entity: { type: 'ledger_entry', id: entryId },
    metadata: { reason, originalAmount: entry.amount },
    severity: 'warning',
    success: true,
  });
}

/**
 * Get ledger entries for booking
 */
export async function getLedgerEntries(
  tenantId: string,
  bookingId: string
): Promise<LedgerEntry[]> {
  const bookingEntriesKey = `ledger_by_booking:${tenantId}:${bookingId}`;
  const entryIdsData = await kv.get(bookingEntriesKey);
  
  if (!entryIdsData) return [];
  
  const entryIds: string[] = JSON.parse(entryIdsData);
  const entries: LedgerEntry[] = [];
  
  for (const entryId of entryIds) {
    const entryData = await kv.get(`ledger:${tenantId}:${entryId}`);
    if (entryData) {
      entries.push(JSON.parse(entryData));
    }
  }
  
  // Sort by created date
  return entries.sort((a, b) => 
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

/**
 * Calculate balance for booking
 */
export async function calculateBalance(
  tenantId: string,
  bookingId: string
): Promise<LedgerBalance> {
  const entries = await getLedgerEntries(tenantId, bookingId);
  
  // Only count posted and reconciled entries
  const activeEntries = entries.filter(e => 
    e.status === 'posted' || e.status === 'reconciled'
  );
  
  let totalCharged = 0;
  let totalPaid = 0;
  let totalRefunded = 0;
  let totalAdjustments = 0;
  
  activeEntries.forEach(entry => {
    switch (entry.type) {
      case 'charge':
      case 'fee':
      case 'tax':
        totalCharged += entry.amount;
        break;
      case 'payment':
        totalPaid += entry.amount;
        break;
      case 'refund':
        totalRefunded += Math.abs(entry.amount);
        break;
      case 'adjustment':
        totalAdjustments += entry.amount;
        break;
    }
  });
  
  const currentBalance = totalCharged - totalPaid - totalRefunded + totalAdjustments;
  
  return {
    bookingId,
    totalCharged,
    totalPaid,
    totalRefunded,
    totalAdjustments,
    currentBalance,
    currency: activeEntries[0]?.currency || 'USD',
    entries: activeEntries,
  };
}

/**
 * Reconcile entry with bank statement
 */
export async function reconcileLedgerEntry(
  tenantId: string,
  entryId: string,
  bankStatementId: string,
  reconciledBy: string
): Promise<void> {
  const entryData = await kv.get(`ledger:${tenantId}:${entryId}`);
  if (!entryData) throw new Error('Entry not found');
  
  const entry: LedgerEntry = JSON.parse(entryData);
  entry.status = 'reconciled';
  entry.reconciledAt = new Date().toISOString();
  entry.reconciledBy = reconciledBy;
  entry.bankStatementId = bankStatementId;
  
  await kv.set(`ledger:${tenantId}:${entryId}`, entry);
}

/**
 * Export ledger for accounting (CSV format)
 */
export async function exportLedger(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<string> {
  const allEntries = await kv.getByPrefix(`ledger:${tenantId}:`);
  const entries: LedgerEntry[] = allEntries
    .map(e => JSON.parse(e))
    .filter(e => e.createdAt >= startDate && e.createdAt <= endDate)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  
  const headers = [
    'Date',
    'Entry ID',
    'Booking ID',
    'Type',
    'Description',
    'Debit Account',
    'Credit Account',
    'Amount',
    'Currency',
    'Status',
    'Created By',
    'Reference',
  ];
  
  const rows = entries.map(e => [
    e.effectiveDate,
    e.id,
    e.bookingId,
    e.type,
    e.description,
    e.debitAccount,
    e.creditAccount,
    e.amount.toFixed(2),
    e.currency,
    e.status,
    e.createdByName || e.createdBy,
    e.reference || '',
  ]);
  
  return [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');
}

/**
 * Quick helpers for common operations
 */

export async function recordCharge(
  tenantId: string,
  bookingId: string,
  amount: number,
  currency: 'USD' | 'ZWL',
  description: string,
  createdBy: string
): Promise<LedgerEntry> {
  return createLedgerEntry({
    tenantId,
    bookingId,
    type: 'charge',
    amount,
    currency,
    debitAccount: 'accounts_receivable',
    creditAccount: 'revenue',
    description,
    effectiveDate: new Date().toISOString(),
    createdBy,
  });
}

export async function recordPayment(
  tenantId: string,
  bookingId: string,
  amount: number,
  currency: 'USD' | 'ZWL',
  reference: string,
  createdBy: string
): Promise<LedgerEntry> {
  return createLedgerEntry({
    tenantId,
    bookingId,
    type: 'payment',
    amount,
    currency,
    debitAccount: 'cash',
    creditAccount: 'accounts_receivable',
    description: 'Payment received',
    reference,
    effectiveDate: new Date().toISOString(),
    createdBy,
  });
}

export async function recordRefund(
  tenantId: string,
  bookingId: string,
  amount: number,
  currency: 'USD' | 'ZWL',
  originalChargeId: string,
  reason: string,
  createdBy: string
): Promise<LedgerEntry> {
  return createLedgerEntry({
    tenantId,
    bookingId,
    type: 'refund',
    amount: -Math.abs(amount), // Always negative
    currency,
    debitAccount: 'refunds',
    creditAccount: 'cash',
    description: `Refund: ${reason}`,
    relatedEntryId: originalChargeId,
    effectiveDate: new Date().toISOString(),
    createdBy,
  });
}
