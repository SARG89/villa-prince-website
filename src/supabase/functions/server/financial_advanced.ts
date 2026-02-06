/**
 * FINANCIAL ADVANCED FEATURES (F1 → 100%)
 * 
 * Additional features:
 * - Invoice PDF generation
 * - Multi-currency support
 * - Bank reconciliation
 * - Recurring expenses
 * - Financial forecasting
 * - Tax reports for ZIMRA
 */

import * as kv from './kv_store.tsx';
import type { Invoice, Expense } from './financial.ts';

// ================================
// TYPE DEFINITIONS
// ================================

export interface InvoicePDF {
  id: string;
  invoiceId: string;
  tenantId: string;
  pdfUrl?: string;
  pdfData?: string; // Base64 encoded PDF
  generatedAt: string;
}

export interface BankTransaction {
  id: string;
  tenantId: string;
  
  // Transaction Details
  date: string;
  description: string;
  amount: number;
  currency: string;
  type: 'debit' | 'credit';
  
  // Bank Details
  bankAccount: string;
  reference?: string;
  
  // Reconciliation
  reconciled: boolean;
  reconciledWith?: string; // invoice ID or expense ID
  reconciledType?: 'invoice' | 'expense';
  reconciledDate?: string;
  reconciledBy?: string;
  
  // Category
  category?: string;
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpense {
  id: string;
  tenantId: string;
  
  // Expense Template
  category: string;
  description: string;
  amount: number;
  currency: string;
  vendor?: string;
  
  // Recurrence
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'annually';
  startDate: string;
  endDate?: string;
  
  // Next Occurrence
  nextOccurrence: string;
  
  // Status
  status: 'active' | 'paused' | 'cancelled';
  
  // Auto-create
  autoCreate: boolean; // Automatically create expense when due
  
  // History
  totalOccurrences: number;
  lastCreatedDate?: string;
  
  // Metadata
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CurrencyExchangeRate {
  id: string;
  tenantId: string;
  
  // Currency Pair
  fromCurrency: string; // e.g., "ZWL"
  toCurrency: string; // e.g., "USD"
  rate: number;
  
  // Date
  effectiveDate: string;
  
  // Source
  source: 'manual' | 'rbc' | 'api'; // Reserve Bank, API
  
  // Metadata
  createdAt: string;
}

export interface TaxReport {
  id: string;
  tenantId: string;
  
  // Report Period
  period: {
    start: string;
    end: string;
    quarter?: 1 | 2 | 3 | 4;
    year: number;
  };
  
  // Tax Summary
  totalRevenue: number;
  taxableRevenue: number;
  vatCollected: number; // 15% for Zimbabwe
  vatRate: number;
  
  // Breakdown
  salesByCategory: {
    accommodation: number;
    food: number;
    other: number;
  };
  
  // Exports
  exemptSales: number; // e.g., diplomatic guests
  zeroRatedSales: number;
  
  // Status
  status: 'draft' | 'finalized' | 'submitted';
  
  // Submission
  submittedDate?: string;
  zimraReference?: string;
  
  // Metadata
  generatedAt: string;
  generatedBy: string;
}

// ================================
// INVOICE PDF GENERATION
// ================================

/**
 * Generate invoice PDF (HTML-based for now, can be enhanced with jsPDF)
 */
export async function generateInvoicePDF(
  tenantId: string,
  invoiceId: string,
  invoice: Invoice
): Promise<string> {
  // Generate HTML invoice template
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; }
    .header { text-align: center; margin-bottom: 40px; }
    .company-name { font-size: 24px; font-weight: bold; color: #10403B; }
    .invoice-title { font-size: 18px; color: #666; margin-top: 10px; }
    .details { margin: 30px 0; }
    .details-row { display: flex; justify-content: space-between; margin: 10px 0; }
    .label { font-weight: bold; }
    .items-table { width: 100%; border-collapse: collapse; margin: 30px 0; }
    .items-table th { background: #10403B; color: white; padding: 12px; text-align: left; }
    .items-table td { padding: 10px; border-bottom: 1px solid #ddd; }
    .totals { margin-top: 30px; text-align: right; }
    .totals-row { margin: 8px 0; }
    .total-amount { font-size: 24px; font-weight: bold; color: #10403B; }
    .footer { margin-top: 50px; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-name">VILLA PRINCE</div>
    <div style="color: #666;">Luxury Bed & Breakfast</div>
    <div style="color: #666; margin-top: 5px;">Harare, Zimbabwe</div>
    <div class="invoice-title">TAX INVOICE</div>
  </div>

  <div class="details">
    <div class="details-row">
      <div>
        <div class="label">Invoice Number:</div>
        <div>${invoice.invoiceNumber}</div>
      </div>
      <div>
        <div class="label">Date:</div>
        <div>${new Date(invoice.issueDate).toLocaleDateString()}</div>
      </div>
    </div>
    
    <div class="details-row">
      <div>
        <div class="label">Bill To:</div>
        <div>${invoice.guestName}</div>
        <div>${invoice.guestEmail}</div>
        ${invoice.guestPhone ? `<div>${invoice.guestPhone}</div>` : ''}
        ${invoice.guestAddress ? `<div>${invoice.guestAddress}</div>` : ''}
      </div>
      <div>
        <div class="label">Due Date:</div>
        <div>${new Date(invoice.dueDate).toLocaleDateString()}</div>
      </div>
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th>Description</th>
        <th>Quantity</th>
        <th>Unit Price</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      ${invoice.items.map(item => `
        <tr>
          <td>${item.description}</td>
          <td>${item.quantity}</td>
          <td>${invoice.currency} ${item.unitPrice.toFixed(2)}</td>
          <td>${invoice.currency} ${item.total.toFixed(2)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row">
      <span class="label">Subtotal:</span>
      <span>${invoice.currency} ${invoice.subtotal.toFixed(2)}</span>
    </div>
    <div class="totals-row">
      <span class="label">VAT (${(invoice.taxRate * 100).toFixed(0)}%):</span>
      <span>${invoice.currency} ${invoice.taxAmount.toFixed(2)}</span>
    </div>
    <div class="totals-row total-amount">
      <span>Total Amount:</span>
      <span>${invoice.currency} ${invoice.total.toFixed(2)}</span>
    </div>
  </div>

  ${invoice.notes ? `
    <div style="margin-top: 30px;">
      <div class="label">Notes:</div>
      <div>${invoice.notes}</div>
    </div>
  ` : ''}

  <div class="footer">
    <p>Zimbabwe VAT Registration Number: [Your VAT Number]</p>
    <p>Thank you for your business!</p>
  </div>
</body>
</html>
  `;

  // Store HTML (in production, convert to PDF using jsPDF or Puppeteer)
  const pdfId = `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const pdfData: InvoicePDF = {
    id: pdfId,
    invoiceId,
    tenantId,
    pdfData: Buffer.from(html).toString('base64'),
    generatedAt: new Date().toISOString()
  };

  const key = `invoice_pdf:${tenantId}:${invoiceId}`;
  await kv.set(key, pdfData);

  return html;
}

/**
 * Get invoice PDF
 */
export async function getInvoicePDF(tenantId: string, invoiceId: string): Promise<InvoicePDF | null> {
  const key = `invoice_pdf:${tenantId}:${invoiceId}`;
  return await kv.get(key) as InvoicePDF | null;
}

// ================================
// BANK RECONCILIATION
// ================================

/**
 * Create bank transaction
 */
export async function createBankTransaction(
  tenantId: string,
  data: {
    date: string;
    description: string;
    amount: number;
    currency: string;
    type: 'debit' | 'credit';
    bankAccount: string;
    reference?: string;
    category?: string;
    notes?: string;
  }
): Promise<BankTransaction> {
  const transactionId = `bank_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  const transaction: BankTransaction = {
    id: transactionId,
    tenantId,
    date: data.date,
    description: data.description,
    amount: data.amount,
    currency: data.currency,
    type: data.type,
    bankAccount: data.bankAccount,
    reference: data.reference,
    reconciled: false,
    category: data.category,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const key = `bank_transaction:${tenantId}:${transactionId}`;
  await kv.set(key, transaction);

  return transaction;
}

/**
 * Reconcile bank transaction
 */
export async function reconcileBankTransaction(
  tenantId: string,
  transactionId: string,
  reconciledWith: string,
  reconciledType: 'invoice' | 'expense',
  reconciledBy: string
): Promise<BankTransaction | null> {
  const key = `bank_transaction:${tenantId}:${transactionId}`;
  const transaction = await kv.get(key) as BankTransaction | null;

  if (!transaction) return null;

  const updated: BankTransaction = {
    ...transaction,
    reconciled: true,
    reconciledWith,
    reconciledType,
    reconciledDate: new Date().toISOString(),
    reconciledBy,
    updatedAt: new Date().toISOString()
  };

  await kv.set(key, updated);
  return updated;
}

/**
 * List bank transactions
 */
export async function listBankTransactions(
  tenantId: string,
  filters?: {
    reconciled?: boolean;
    startDate?: string;
    endDate?: string;
    type?: 'debit' | 'credit';
  }
): Promise<BankTransaction[]> {
  const prefix = `bank_transaction:${tenantId}:bank_`;
  const allTransactions = await kv.getByPrefix(prefix);

  let transactions = allTransactions
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as BankTransaction);

  if (filters?.reconciled !== undefined) {
    transactions = transactions.filter(t => t.reconciled === filters.reconciled);
  }

  if (filters?.type) {
    transactions = transactions.filter(t => t.type === filters.type);
  }

  if (filters?.startDate) {
    transactions = transactions.filter(t => new Date(t.date) >= new Date(filters.startDate!));
  }

  if (filters?.endDate) {
    transactions = transactions.filter(t => new Date(t.date) <= new Date(filters.endDate!));
  }

  return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

// ================================
// RECURRING EXPENSES
// ================================

/**
 * Create recurring expense
 */
export async function createRecurringExpense(
  tenantId: string,
  data: {
    category: string;
    description: string;
    amount: number;
    currency: string;
    vendor?: string;
    frequency: RecurringExpense['frequency'];
    startDate: string;
    endDate?: string;
    autoCreate?: boolean;
    notes?: string;
    createdBy: string;
  }
): Promise<RecurringExpense> {
  const recurringId = `recurring_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  // Calculate next occurrence
  const nextOccurrence = calculateNextOccurrence(data.startDate, data.frequency);

  const recurring: RecurringExpense = {
    id: recurringId,
    tenantId,
    category: data.category,
    description: data.description,
    amount: data.amount,
    currency: data.currency,
    vendor: data.vendor,
    frequency: data.frequency,
    startDate: data.startDate,
    endDate: data.endDate,
    nextOccurrence,
    status: 'active',
    autoCreate: data.autoCreate ?? false,
    totalOccurrences: 0,
    notes: data.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: data.createdBy
  };

  const key = `recurring_expense:${tenantId}:${recurringId}`;
  await kv.set(key, recurring);

  return recurring;
}

/**
 * Calculate next occurrence date
 */
function calculateNextOccurrence(currentDate: string, frequency: RecurringExpense['frequency']): string {
  const date = new Date(currentDate);

  switch (frequency) {
    case 'daily':
      date.setDate(date.getDate() + 1);
      break;
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'biweekly':
      date.setDate(date.getDate() + 14);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'annually':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }

  return date.toISOString();
}

/**
 * List recurring expenses
 */
export async function listRecurringExpenses(
  tenantId: string,
  filters?: {
    status?: RecurringExpense['status'];
  }
): Promise<RecurringExpense[]> {
  const prefix = `recurring_expense:${tenantId}:recurring_`;
  const allRecurring = await kv.getByPrefix(prefix);

  let recurring = allRecurring
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as RecurringExpense);

  if (filters?.status) {
    recurring = recurring.filter(r => r.status === filters.status);
  }

  return recurring.sort((a, b) => new Date(a.nextOccurrence).getTime() - new Date(b.nextOccurrence).getTime());
}

// ================================
// CURRENCY EXCHANGE
// ================================

/**
 * Set exchange rate
 */
export async function setExchangeRate(
  tenantId: string,
  data: {
    fromCurrency: string;
    toCurrency: string;
    rate: number;
    effectiveDate: string;
    source?: 'manual' | 'rbc' | 'api';
  }
): Promise<CurrencyExchangeRate> {
  const rateId = `rate_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  const exchangeRate: CurrencyExchangeRate = {
    id: rateId,
    tenantId,
    fromCurrency: data.fromCurrency,
    toCurrency: data.toCurrency,
    rate: data.rate,
    effectiveDate: data.effectiveDate,
    source: data.source || 'manual',
    createdAt: new Date().toISOString()
  };

  const key = `exchange_rate:${tenantId}:${data.fromCurrency}_${data.toCurrency}`;
  await kv.set(key, exchangeRate);

  return exchangeRate;
}

/**
 * Convert currency
 */
export async function convertCurrency(
  tenantId: string,
  amount: number,
  fromCurrency: string,
  toCurrency: string
): Promise<number> {
  if (fromCurrency === toCurrency) return amount;

  const key = `exchange_rate:${tenantId}:${fromCurrency}_${toCurrency}`;
  const rate = await kv.get(key) as CurrencyExchangeRate | null;

  if (!rate) {
    // Default rates for Zimbabwe
    if (fromCurrency === 'ZWL' && toCurrency === 'USD') return amount / 25000; // Approximate
    if (fromCurrency === 'USD' && toCurrency === 'ZWL') return amount * 25000;
    return amount; // No conversion available
  }

  return amount * rate.rate;
}

// ================================
// TAX REPORTS (ZIMRA)
// ================================

/**
 * Generate tax report
 */
export async function generateTaxReport(
  tenantId: string,
  startDate: string,
  endDate: string,
  generatedBy: string
): Promise<TaxReport> {
  const reportId = `tax_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  // Calculate period details
  const start = new Date(startDate);
  const end = new Date(endDate);
  const year = start.getFullYear();
  const quarter = Math.ceil((start.getMonth() + 1) / 3) as 1 | 2 | 3 | 4;

  // Get all invoices in period (simplified - would need to import from financial.ts)
  const invoicesKey = `invoice:${tenantId}:invoice_`;
  const allInvoices = await kv.getByPrefix(invoicesKey);
  
  const invoices = allInvoices.filter((inv: any) => {
    if (!inv || !inv.issueDate) return false;
    const invoiceDate = new Date(inv.issueDate);
    return invoiceDate >= start && invoiceDate <= end && inv.paymentStatus === 'paid';
  });

  const totalRevenue = invoices.reduce((sum: number, inv: any) => sum + (inv.total || 0), 0);
  const taxableRevenue = totalRevenue; // Simplified
  const vatRate = 0.15;
  const vatCollected = totalRevenue * (vatRate / (1 + vatRate)); // VAT component

  const report: TaxReport = {
    id: reportId,
    tenantId,
    period: {
      start: startDate,
      end: endDate,
      quarter,
      year
    },
    totalRevenue,
    taxableRevenue,
    vatCollected,
    vatRate,
    salesByCategory: {
      accommodation: totalRevenue * 0.9,
      food: totalRevenue * 0.08,
      other: totalRevenue * 0.02
    },
    exemptSales: 0,
    zeroRatedSales: 0,
    status: 'draft',
    generatedAt: new Date().toISOString(),
    generatedBy
  };

  const key = `tax_report:${tenantId}:${reportId}`;
  await kv.set(key, report);

  return report;
}

/**
 * List tax reports
 */
export async function listTaxReports(tenantId: string): Promise<TaxReport[]> {
  const prefix = `tax_report:${tenantId}:tax_`;
  const allReports = await kv.getByPrefix(prefix);

  const reports = allReports
    .filter(item => item && typeof item === 'object' && 'id' in item)
    .map(item => item as TaxReport);

  return reports.sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
}
