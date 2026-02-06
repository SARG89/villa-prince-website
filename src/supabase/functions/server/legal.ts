/**
 * F3: LEGAL & COMPLIANCE SYSTEM
 * 
 * Complete legal & compliance management with:
 * - Digital guest agreements
 * - E-signature capture
 * - License & certification tracking
 * - Compliance calendar
 * - Insurance policy tracking
 * - Zimbabwe Tourism Authority (ZTA) compliance
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface GuestAgreement {
  id: string;
  tenantId: string;
  
  // Agreement Details
  type: 'booking_terms' | 'cancellation_policy' | 'damage_waiver' | 'house_rules' | 'privacy_policy';
  version: string;
  content: string;
  
  // Guest Details
  guestId: string;
  guestName: string;
  guestEmail: string;
  bookingId?: string;
  
  // Signature
  signed: boolean;
  signature?: string; // Base64 signature image or text
  signatureDate?: string;
  ipAddress?: string;
  userAgent?: string;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
}

export interface License {
  id: string;
  tenantId: string;
  
  // License Details
  type: 'tourism_license' | 'business_license' | 'fire_safety' | 'health_inspection' | 'other';
  name: string;
  licenseNumber: string;
  issuingAuthority: string; // e.g., "Zimbabwe Tourism Authority"
  
  // Dates
  issueDate: string;
  expiryDate: string;
  reminderDate?: string; // When to remind about renewal
  
  // Status
  status: 'active' | 'expired' | 'pending_renewal' | 'cancelled';
  
  // Documents
  documentUrl?: string;
  
  // Renewal
  autoRenewal: boolean;
  renewalCost?: number;
  renewalNotes?: string;
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceItem {
  id: string;
  tenantId: string;
  
  // Compliance Details
  category: 'legal' | 'safety' | 'health' | 'insurance' | 'tax' | 'zta' | 'other';
  title: string;
  description: string;
  
  // Requirements
  frequency: 'once' | 'monthly' | 'quarterly' | 'annually';
  nextDueDate: string;
  
  // Status
  status: 'compliant' | 'due_soon' | 'overdue' | 'not_applicable';
  lastCompletedDate?: string;
  
  // Responsible
  assignedTo?: string;
  
  // Documentation
  documentUrls: string[];
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InsurancePolicy {
  id: string;
  tenantId: string;
  
  // Policy Details
  type: 'property' | 'liability' | 'business_interruption' | 'workers_comp' | 'other';
  provider: string;
  policyNumber: string;
  
  // Coverage
  coverageAmount: number;
  currency: string;
  deductible: number;
  
  // Dates
  startDate: string;
  endDate: string;
  
  // Premium
  premiumAmount: number;
  premiumFrequency: 'monthly' | 'quarterly' | 'annually';
  nextPaymentDate?: string;
  
  // Status
  status: 'active' | 'expired' | 'cancelled';
  
  // Documents
  documentUrl?: string;
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ================================
// GUEST AGREEMENTS
// ================================

/**
 * Create guest agreement
 */
export async function createGuestAgreement(
  tenantId: string,
  data: {
    type: GuestAgreement['type'];
    version: string;
    content: string;
    guestId: string;
    guestName: string;
    guestEmail: string;
    bookingId?: string;
  }
): Promise<GuestAgreement> {
  const agreementId = `agreement_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  const agreement: GuestAgreement = {
    id: agreementId,
    tenantId,
    type: data.type,
    version: data.version,
    content: data.content,
    guestId: data.guestId,
    guestName: data.guestName,
    guestEmail: data.guestEmail,
    bookingId: data.bookingId,
    signed: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `agreement:${tenantId}:${agreementId}`;
  await kv.set(key, agreement);
  
  return agreement;
}

/**
 * Sign agreement
 */
export async function signAgreement(
  tenantId: string,
  agreementId: string,
  signature: string,
  ipAddress?: string,
  userAgent?: string
): Promise<GuestAgreement | null> {
  const key = `agreement:${tenantId}:${agreementId}`;
  const agreement = await kv.get(key) as GuestAgreement | null;
  
  if (!agreement) return null;
  
  const updated: GuestAgreement = {
    ...agreement,
    signed: true,
    signature,
    signatureDate: new Date().toISOString(),
    ipAddress,
    userAgent,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(key, updated);
  return updated;
}

/**
 * List agreements
 */
export async function listAgreements(
  tenantId: string,
  filters?: {
    guestId?: string;
    bookingId?: string;
    type?: GuestAgreement['type'];
    signed?: boolean;
  }
): Promise<GuestAgreement[]> {
  const prefix = `agreement:${tenantId}:agreement_`;
  const allAgreements = await kv.getByPrefix(prefix);
  
  let agreements = allAgreements
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as GuestAgreement);
  
  if (filters?.guestId) {
    agreements = agreements.filter(a => a.guestId === filters.guestId);
  }
  
  if (filters?.bookingId) {
    agreements = agreements.filter(a => a.bookingId === filters.bookingId);
  }
  
  if (filters?.type) {
    agreements = agreements.filter(a => a.type === filters.type);
  }
  
  if (filters?.signed !== undefined) {
    agreements = agreements.filter(a => a.signed === filters.signed);
  }
  
  return agreements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ================================
// LICENSE MANAGEMENT
// ================================

/**
 * Create license
 */
export async function createLicense(
  tenantId: string,
  data: {
    type: License['type'];
    name: string;
    licenseNumber: string;
    issuingAuthority: string;
    issueDate: string;
    expiryDate: string;
    reminderDate?: string;
    documentUrl?: string;
    autoRenewal?: boolean;
    renewalCost?: number;
    renewalNotes?: string;
    notes?: string;
  }
): Promise<License> {
  const licenseId = `license_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Calculate status
  const expiryDate = new Date(data.expiryDate);
  const now = new Date();
  let status: License['status'] = 'active';
  
  if (expiryDate < now) {
    status = 'expired';
  } else if (expiryDate.getTime() - now.getTime() < 30 * 24 * 60 * 60 * 1000) {
    status = 'pending_renewal';
  }
  
  const license: License = {
    id: licenseId,
    tenantId,
    type: data.type,
    name: data.name,
    licenseNumber: data.licenseNumber,
    issuingAuthority: data.issuingAuthority,
    issueDate: data.issueDate,
    expiryDate: data.expiryDate,
    reminderDate: data.reminderDate,
    status,
    documentUrl: data.documentUrl,
    autoRenewal: data.autoRenewal ?? false,
    renewalCost: data.renewalCost,
    renewalNotes: data.renewalNotes,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `license:${tenantId}:${licenseId}`;
  await kv.set(key, license);
  
  return license;
}

/**
 * List licenses
 */
export async function listLicenses(
  tenantId: string,
  filters?: {
    type?: License['type'];
    status?: License['status'];
  }
): Promise<License[]> {
  const prefix = `license:${tenantId}:license_`;
  const allLicenses = await kv.getByPrefix(prefix);
  
  let licenses = allLicenses
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as License);
  
  if (filters?.type) {
    licenses = licenses.filter(l => l.type === filters.type);
  }
  
  if (filters?.status) {
    licenses = licenses.filter(l => l.status === filters.status);
  }
  
  return licenses.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
}

// ================================
// COMPLIANCE TRACKING
// ================================

/**
 * Create compliance item
 */
export async function createComplianceItem(
  tenantId: string,
  data: {
    category: ComplianceItem['category'];
    title: string;
    description: string;
    frequency: ComplianceItem['frequency'];
    nextDueDate: string;
    assignedTo?: string;
    documentUrls?: string[];
    notes?: string;
  }
): Promise<ComplianceItem> {
  const itemId = `compliance_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Calculate status
  const dueDate = new Date(data.nextDueDate);
  const now = new Date();
  let status: ComplianceItem['status'] = 'compliant';
  
  if (dueDate < now) {
    status = 'overdue';
  } else if (dueDate.getTime() - now.getTime() < 14 * 24 * 60 * 60 * 1000) {
    status = 'due_soon';
  }
  
  const item: ComplianceItem = {
    id: itemId,
    tenantId,
    category: data.category,
    title: data.title,
    description: data.description,
    frequency: data.frequency,
    nextDueDate: data.nextDueDate,
    status,
    assignedTo: data.assignedTo,
    documentUrls: data.documentUrls || [],
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `compliance:${tenantId}:${itemId}`;
  await kv.set(key, item);
  
  return item;
}

/**
 * List compliance items
 */
export async function listComplianceItems(
  tenantId: string,
  filters?: {
    category?: ComplianceItem['category'];
    status?: ComplianceItem['status'];
  }
): Promise<ComplianceItem[]> {
  const prefix = `compliance:${tenantId}:compliance_`;
  const allItems = await kv.getByPrefix(prefix);
  
  let items = allItems
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as ComplianceItem);
  
  if (filters?.category) {
    items = items.filter(i => i.category === filters.category);
  }
  
  if (filters?.status) {
    items = items.filter(i => i.status === filters.status);
  }
  
  return items.sort((a, b) => new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime());
}

// ================================
// INSURANCE MANAGEMENT
// ================================

/**
 * Create insurance policy
 */
export async function createInsurancePolicy(
  tenantId: string,
  data: {
    type: InsurancePolicy['type'];
    provider: string;
    policyNumber: string;
    coverageAmount: number;
    currency: string;
    deductible: number;
    startDate: string;
    endDate: string;
    premiumAmount: number;
    premiumFrequency: InsurancePolicy['premiumFrequency'];
    nextPaymentDate?: string;
    documentUrl?: string;
    notes?: string;
  }
): Promise<InsurancePolicy> {
  const policyId = `insurance_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  
  // Calculate status
  const endDate = new Date(data.endDate);
  const now = new Date();
  const status: InsurancePolicy['status'] = endDate < now ? 'expired' : 'active';
  
  const policy: InsurancePolicy = {
    id: policyId,
    tenantId,
    type: data.type,
    provider: data.provider,
    policyNumber: data.policyNumber,
    coverageAmount: data.coverageAmount,
    currency: data.currency,
    deductible: data.deductible,
    startDate: data.startDate,
    endDate: data.endDate,
    premiumAmount: data.premiumAmount,
    premiumFrequency: data.premiumFrequency,
    nextPaymentDate: data.nextPaymentDate,
    status,
    documentUrl: data.documentUrl,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const key = `insurance:${tenantId}:${policyId}`;
  await kv.set(key, policy);
  
  return policy;
}

/**
 * List insurance policies
 */
export async function listInsurancePolicies(
  tenantId: string,
  filters?: {
    type?: InsurancePolicy['type'];
    status?: InsurancePolicy['status'];
  }
): Promise<InsurancePolicy[]> {
  const prefix = `insurance:${tenantId}:insurance_`;
  const allPolicies = await kv.getByPrefix(prefix);
  
  let policies = allPolicies
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as InsurancePolicy);
  
  if (filters?.type) {
    policies = policies.filter(p => p.type === filters.type);
  }
  
  if (filters?.status) {
    policies = policies.filter(p => p.status === filters.status);
  }
  
  return policies.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
}
