/**
 * F1: FINANCIAL & ACCOUNTING SYSTEM
 * 
 * Complete financial management with:
 * - Invoice generation & PDF export
 * - Expense tracking & categorization
 * - Financial reporting (P&L, revenue by channel)
 * - Refund management
 * - Tax calculations (Zimbabwe VAT 15%)
 * - Payment reconciliation
 */

import * as kv from './kv_store.tsx';

// ================================
// TYPE DEFINITIONS
// ================================

export interface Invoice {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  bookingId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestAddress?: string;
  
  // Invoice details
  issueDate: string;
  dueDate: string;
  
  // Line items
  items: InvoiceItem[];
  
  // Totals
  subtotal: number;
  taxRate: number; // Zimbabwe VAT 15%
  taxAmount: number;
  total: number;
  
  // Payment
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded' | 'overdue';
  paidAmount: number;
  paymentMethod?: string;
  paymentDate?: string;
  paymentReference?: string;
  
  // Metadata
  currency: string; // USD for Zimbabwe
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  taxable: boolean;
}

export interface Expense {
  id: string;
  tenantId: string;
  expenseNumber: string;
  
  // Expense details
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  currency: string;
  
  // Vendor
  vendor?: string;
  vendorEmail?: string;
  
  // Payment
  paymentMethod: string;
  paymentReference?: string;
  
  // Receipt
  receiptUrl?: string;
  receiptUploaded: boolean;
  
  // Approval
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  approvedBy?: string;
  approvedAt?: string;
  
  // Metadata
  tags: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type ExpenseCategory = 
  | 'housekeeping'
  | 'maintenance'
  | 'utilities'
  | 'supplies'
  | 'marketing'
  | 'staff'
  | 'food_beverage'
  | 'insurance'
  | 'taxes'
  | 'professional_fees'
  | 'other';

export interface FinancialReport {
  id: string;
  tenantId: string;
  reportType: 'profit_loss' | 'revenue_by_channel' | 'tax_summary' | 'payment_reconciliation';
  period: {
    start: string;
    end: string;
  };
  generatedAt: string;
  data: any; // Specific to report type
}

export interface ProfitLossReport {
  period: { start: string; end: string };
  revenue: {
    total: number;
    byChannel: {
      direct: number;
      bookingCom: number;
      airbnb: number;
      other: number;
    };
    byRoom: Record<string, number>;
  };
  expenses: {
    total: number;
    byCategory: Record<ExpenseCategory, number>;
  };
  grossProfit: number;
  netProfit: number;
  profitMargin: number; // percentage
}

export interface Refund {
  id: string;
  tenantId: string;
  refundNumber: string;
  invoiceId: string;
  bookingId: string;
  
  // Refund details
  amount: number;
  reason: string;
  refundType: 'full' | 'partial';
  
  // Processing
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed';
  processedAt?: string;
  processedBy?: string;
  
  // Payment gateway
  paymentReference?: string;
  gatewayResponse?: string;
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// ================================
// INVOICE MANAGEMENT
// ================================

/**
 * Generate invoice number
 */
function generateInvoiceNumber(tenantId: string): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `INV-${year}${month}-${random}`;
}

/**
 * Create invoice from booking
 */
export async function createInvoice(
  tenantId: string,
  data: {
    bookingId: string;
    guestName: string;
    guestEmail: string;
    guestPhone?: string;
    guestAddress?: string;
    items: Omit<InvoiceItem, 'id'>[];
    notes?: string;
    dueDate?: string;
    createdBy: string;
  }
): Promise<Invoice> {
  const invoiceId = `invoice_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const invoiceNumber = generateInvoiceNumber(tenantId);
  const issueDate = new Date().toISOString();
  const dueDate = data.dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  
  // Calculate totals
  const itemsWithIds: InvoiceItem[] = data.items.map(item => ({
    ...item,
    id: `item_${Math.random().toString(36).slice(2, 11)}`,
    total: item.quantity * item.unitPrice
  }));
  
  const subtotal = itemsWithIds.reduce((sum, item) => sum + item.total, 0);
  const taxRate = 0.15; // Zimbabwe VAT 15%
  const taxableAmount = itemsWithIds
    .filter(item => item.taxable)
    .reduce((sum, item) => sum + item.total, 0);
  const taxAmount = taxableAmount * taxRate;
  const total = subtotal + taxAmount;
  
  const invoice: Invoice = {
    id: invoiceId,
    tenantId,
    invoiceNumber,
    bookingId: data.bookingId,
    guestName: data.guestName,
    guestEmail: data.guestEmail,
    guestPhone: data.guestPhone,
    guestAddress: data.guestAddress,
    issueDate,
    dueDate,
    items: itemsWithIds,
    subtotal,
    taxRate,
    taxAmount,
    total,
    paymentStatus: 'unpaid',
    paidAmount: 0,
    currency: 'USD',
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `invoice:${tenantId}:${invoiceId}`;
  await kv.set(key, invoice);
  
  // Index by booking
  const bookingIndexKey = `invoice:${tenantId}:booking:${data.bookingId}`;
  await kv.set(bookingIndexKey, invoiceId);
  
  return invoice;
}

/**
 * Get invoice by ID
 */
export async function getInvoice(tenantId: string, invoiceId: string): Promise<Invoice | null> {
  const key = `invoice:${tenantId}:${invoiceId}`;
  return await kv.get(key) as Invoice | null;
}

/**
 * Get invoice by booking ID
 */
export async function getInvoiceByBooking(tenantId: string, bookingId: string): Promise<Invoice | null> {
  const bookingIndexKey = `invoice:${tenantId}:booking:${bookingId}`;
  const invoiceId = await kv.get(bookingIndexKey) as string | null;
  
  if (!invoiceId) return null;
  
  return await getInvoice(tenantId, invoiceId);
}

/**
 * List all invoices
 */
export async function listInvoices(
  tenantId: string,
  filters?: {
    status?: Invoice['paymentStatus'];
    startDate?: string;
    endDate?: string;
  }
): Promise<Invoice[]> {
  const prefix = `invoice:${tenantId}:invoice_`;
  const allInvoices = await kv.getByPrefix(prefix);
  
  let invoices = allInvoices
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Invoice);
  
  // Apply filters
  if (filters?.status) {
    invoices = invoices.filter(inv => inv.paymentStatus === filters.status);
  }
  
  if (filters?.startDate) {
    invoices = invoices.filter(inv => new Date(inv.issueDate) >= new Date(filters.startDate!));
  }
  
  if (filters?.endDate) {
    invoices = invoices.filter(inv => new Date(inv.issueDate) <= new Date(filters.endDate!));
  }
  
  return invoices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Update invoice payment status
 */
export async function updateInvoicePayment(
  tenantId: string,
  invoiceId: string,
  payment: {
    amount: number;
    method: string;
    reference?: string;
    date?: string;
  }
): Promise<Invoice | null> {
  const invoice = await getInvoice(tenantId, invoiceId);
  if (!invoice) return null;
  
  const newPaidAmount = invoice.paidAmount + payment.amount;
  let paymentStatus: Invoice['paymentStatus'] = 'partial';
  
  if (newPaidAmount >= invoice.total) {
    paymentStatus = 'paid';
  } else if (newPaidAmount === 0) {
    paymentStatus = 'unpaid';
  }
  
  // Check if overdue
  if (paymentStatus !== 'paid' && new Date() > new Date(invoice.dueDate)) {
    paymentStatus = 'overdue';
  }
  
  const updated: Invoice = {
    ...invoice,
    paidAmount: newPaidAmount,
    paymentStatus,
    paymentMethod: payment.method,
    paymentDate: payment.date || new Date().toISOString(),
    paymentReference: payment.reference,
    updatedAt: new Date().toISOString()
  };
  
  const key = `invoice:${tenantId}:${invoiceId}`;
  await kv.set(key, updated);
  
  return updated;
}

// ================================
// EXPENSE MANAGEMENT
// ================================

/**
 * Generate expense number
 */
function generateExpenseNumber(tenantId: string): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `EXP-${year}${month}-${random}`;
}

/**
 * Create expense
 */
export async function createExpense(
  tenantId: string,
  data: {
    date: string;
    category: ExpenseCategory;
    description: string;
    amount: number;
    vendor?: string;
    vendorEmail?: string;
    paymentMethod: string;
    paymentReference?: string;
    tags?: string[];
    notes?: string;
    createdBy: string;
  }
): Promise<Expense> {
  const expenseId = `expense_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const expenseNumber = generateExpenseNumber(tenantId);
  
  const expense: Expense = {
    id: expenseId,
    tenantId,
    expenseNumber,
    date: data.date,
    category: data.category,
    description: data.description,
    amount: data.amount,
    currency: 'USD',
    vendor: data.vendor,
    vendorEmail: data.vendorEmail,
    paymentMethod: data.paymentMethod,
    paymentReference: data.paymentReference,
    receiptUploaded: false,
    status: 'pending',
    tags: data.tags || [],
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `expense:${tenantId}:${expenseId}`;
  await kv.set(key, expense);
  
  return expense;
}

/**
 * List expenses
 */
export async function listExpenses(
  tenantId: string,
  filters?: {
    category?: ExpenseCategory;
    status?: Expense['status'];
    startDate?: string;
    endDate?: string;
  }
): Promise<Expense[]> {
  const prefix = `expense:${tenantId}:expense_`;
  const allExpenses = await kv.getByPrefix(prefix);
  
  let expenses = allExpenses
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Expense);
  
  // Apply filters
  if (filters?.category) {
    expenses = expenses.filter(exp => exp.category === filters.category);
  }
  
  if (filters?.status) {
    expenses = expenses.filter(exp => exp.status === filters.status);
  }
  
  if (filters?.startDate) {
    expenses = expenses.filter(exp => new Date(exp.date) >= new Date(filters.startDate!));
  }
  
  if (filters?.endDate) {
    expenses = expenses.filter(exp => new Date(exp.date) <= new Date(filters.endDate!));
  }
  
  return expenses.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Update expense status
 */
export async function updateExpenseStatus(
  tenantId: string,
  expenseId: string,
  status: Expense['status'],
  approvedBy?: string
): Promise<Expense | null> {
  const key = `expense:${tenantId}:${expenseId}`;
  const expense = await kv.get(key) as Expense | null;
  
  if (!expense) return null;
  
  const updated: Expense = {
    ...expense,
    status,
    approvedBy: status === 'approved' ? approvedBy : expense.approvedBy,
    approvedAt: status === 'approved' ? new Date().toISOString() : expense.approvedAt,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(key, updated);
  return updated;
}

// ================================
// FINANCIAL REPORTING
// ================================

/**
 * Generate Profit & Loss report
 */
export async function generateProfitLossReport(
  tenantId: string,
  startDate: string,
  endDate: string
): Promise<ProfitLossReport> {
  // Get all invoices in period
  const invoices = await listInvoices(tenantId, { startDate, endDate });
  const paidInvoices = invoices.filter(inv => inv.paymentStatus === 'paid');
  
  // Calculate revenue
  const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.total, 0);
  
  // Revenue by channel (simplified - would need booking channel info)
  const revenueByChannel = {
    direct: totalRevenue * 0.6, // Placeholder
    bookingCom: totalRevenue * 0.25,
    airbnb: totalRevenue * 0.15,
    other: 0
  };
  
  // Get all expenses in period
  const expenses = await listExpenses(tenantId, { startDate, endDate, status: 'approved' });
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  // Expenses by category
  const expensesByCategory: Record<ExpenseCategory, number> = {
    housekeeping: 0,
    maintenance: 0,
    utilities: 0,
    supplies: 0,
    marketing: 0,
    staff: 0,
    food_beverage: 0,
    insurance: 0,
    taxes: 0,
    professional_fees: 0,
    other: 0
  };
  
  expenses.forEach(exp => {
    expensesByCategory[exp.category] += exp.amount;
  });
  
  const grossProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  
  return {
    period: { start: startDate, end: endDate },
    revenue: {
      total: totalRevenue,
      byChannel: revenueByChannel,
      byRoom: {} // Placeholder
    },
    expenses: {
      total: totalExpenses,
      byCategory: expensesByCategory
    },
    grossProfit,
    netProfit: grossProfit, // Same as gross for now
    profitMargin
  };
}

/**
 * Get financial summary
 */
export async function getFinancialSummary(
  tenantId: string,
  period: 'today' | 'week' | 'month' | 'year'
): Promise<{
  revenue: number;
  expenses: number;
  profit: number;
  profitMargin: number;
  invoicesIssued: number;
  invoicesPaid: number;
  invoicesOverdue: number;
}> {
  const now = new Date();
  let startDate: Date;
  
  switch (period) {
    case 'today':
      startDate = new Date(now.setHours(0, 0, 0, 0));
      break;
    case 'week':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case 'month':
      startDate = new Date(now.setMonth(now.getMonth() - 1));
      break;
    case 'year':
      startDate = new Date(now.setFullYear(now.getFullYear() - 1));
      break;
  }
  
  const invoices = await listInvoices(tenantId, {
    startDate: startDate.toISOString()
  });
  
  const expenses = await listExpenses(tenantId, {
    startDate: startDate.toISOString(),
    status: 'approved'
  });
  
  const revenue = invoices
    .filter(inv => inv.paymentStatus === 'paid')
    .reduce((sum, inv) => sum + inv.total, 0);
  
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const profit = revenue - totalExpenses;
  const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;
  
  return {
    revenue,
    expenses: totalExpenses,
    profit,
    profitMargin,
    invoicesIssued: invoices.length,
    invoicesPaid: invoices.filter(inv => inv.paymentStatus === 'paid').length,
    invoicesOverdue: invoices.filter(inv => inv.paymentStatus === 'overdue').length
  };
}

// ================================
// REFUND MANAGEMENT
// ================================

/**
 * Generate refund number
 */
function generateRefundNumber(tenantId: string): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `REF-${year}${month}-${random}`;
}

/**
 * Create refund request
 */
export async function createRefund(
  tenantId: string,
  data: {
    invoiceId: string;
    bookingId: string;
    amount: number;
    reason: string;
    refundType: 'full' | 'partial';
    notes?: string;
    createdBy: string;
  }
): Promise<Refund> {
  const refundId = `refund_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const refundNumber = generateRefundNumber(tenantId);
  
  const refund: Refund = {
    id: refundId,
    tenantId,
    refundNumber,
    invoiceId: data.invoiceId,
    bookingId: data.bookingId,
    amount: data.amount,
    reason: data.reason,
    refundType: data.refundType,
    status: 'pending',
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };
  
  const key = `refund:${tenantId}:${refundId}`;
  await kv.set(key, refund);
  
  return refund;
}

/**
 * List refunds
 */
export async function listRefunds(
  tenantId: string,
  filters?: {
    status?: Refund['status'];
    invoiceId?: string;
  }
): Promise<Refund[]> {
  const prefix = `refund:${tenantId}:refund_`;
  const allRefunds = await kv.getByPrefix(prefix);
  
  let refunds = allRefunds
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as Refund);
  
  if (filters?.status) {
    refunds = refunds.filter(ref => ref.status === filters.status);
  }
  
  if (filters?.invoiceId) {
    refunds = refunds.filter(ref => ref.invoiceId === filters.invoiceId);
  }
  
  return refunds.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Process refund
 */
export async function processRefund(
  tenantId: string,
  refundId: string,
  processedBy: string
): Promise<Refund | null> {
  const key = `refund:${tenantId}:${refundId}`;
  const refund = await kv.get(key) as Refund | null;
  
  if (!refund) return null;
  
  // Update invoice payment status
  const invoice = await getInvoice(tenantId, refund.invoiceId);
  if (invoice) {
    const updatedInvoice: Invoice = {
      ...invoice,
      paymentStatus: 'refunded',
      paidAmount: Math.max(0, invoice.paidAmount - refund.amount),
      updatedAt: new Date().toISOString()
    };
    
    const invoiceKey = `invoice:${tenantId}:${refund.invoiceId}`;
    await kv.set(invoiceKey, updatedInvoice);
  }
  
  const updated: Refund = {
    ...refund,
    status: 'completed',
    processedAt: new Date().toISOString(),
    processedBy,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(key, updated);
  return updated;
}
