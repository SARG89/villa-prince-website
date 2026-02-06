/**
 * F1: FINANCIAL & ACCOUNTING DASHBOARD
 * 
 * Complete financial management with:
 * - Invoice generation & management
 * - Expense tracking
 * - Financial reports (P&L)
 * - Refund processing
 * - Financial summary
 */

import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  RefreshCw,
  Download,
  Plus,
  Check,
  X,
  AlertCircle
} from 'lucide-react';

interface FinancialDashboardProps {
  apiUrl: string;
  authToken: string;
}

interface FinancialSummary {
  revenue: number;
  expenses: number;
  profit: number;
  profitMargin: number;
  invoicesIssued: number;
  invoicesPaid: number;
  invoicesOverdue: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  guestName: string;
  guestEmail: string;
  issueDate: string;
  dueDate: string;
  total: number;
  paidAmount: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded' | 'overdue';
  currency: string;
}

interface Expense {
  id: string;
  expenseNumber: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  vendor?: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
}

export function FinancialDashboard({ apiUrl, authToken }: FinancialDashboardProps) {
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'year'>('month');
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices' | 'expenses' | 'reports'>('overview');

  useEffect(() => {
    fetchAll();
  }, [period]);

  const fetchAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchSummary(),
      fetchInvoices(),
      fetchExpenses()
    ]);
    setLoading(false);
  };

  const fetchSummary = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/financial/summary?period=${period}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch summary');
      const data = await response.json();
      setSummary(data.summary);
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  const fetchInvoices = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/invoices`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch invoices');
      const data = await response.json();
      setInvoices(data.invoices || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/expenses`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch expenses');
      const data = await response.json();
      setExpenses(data.expenses || []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      paid: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      unpaid: 'bg-amber-100 text-amber-700 border-amber-200',
      overdue: 'bg-red-100 text-red-700 border-red-200',
      partial: 'bg-blue-100 text-blue-700 border-blue-200',
      refunded: 'bg-gray-100 text-gray-700 border-gray-200',
      approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      pending: 'bg-amber-100 text-amber-700 border-amber-200',
      rejected: 'bg-red-100 text-red-700 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#10403B]">Financial Management</h3>
          <p className="text-sm text-gray-500 mt-1">
            Revenue, expenses, invoices and reports
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['today', 'week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-[#10403B] text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
          <button
            onClick={fetchAll}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <SummaryCard
            icon={<DollarSign className="w-5 h-5" />}
            title="Revenue"
            value={formatCurrency(summary.revenue)}
            color="emerald"
            trend={summary.revenue > 0 ? '+' + summary.revenue.toFixed(0) : '0'}
          />
          <SummaryCard
            icon={<TrendingDown className="w-5 h-5" />}
            title="Expenses"
            value={formatCurrency(summary.expenses)}
            color="red"
            trend={summary.expenses > 0 ? '-' + summary.expenses.toFixed(0) : '0'}
          />
          <SummaryCard
            icon={<TrendingUp className="w-5 h-5" />}
            title="Net Profit"
            value={formatCurrency(summary.profit)}
            color={summary.profit >= 0 ? 'emerald' : 'red'}
            trend={`${summary.profitMargin.toFixed(1)}% margin`}
          />
          <SummaryCard
            icon={<FileText className="w-5 h-5" />}
            title="Invoices"
            value={`${summary.invoicesPaid}/${summary.invoicesIssued}`}
            color="blue"
            trend={summary.invoicesOverdue > 0 ? `${summary.invoicesOverdue} overdue` : 'All current'}
          />
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200 flex">
          {(['overview', 'invoices', 'expenses', 'reports'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-[#10403B] text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <OverviewTab
              summary={summary}
              invoices={invoices}
              expenses={expenses}
              formatCurrency={formatCurrency}
            />
          )}

          {activeTab === 'invoices' && (
            <InvoicesTab
              invoices={invoices}
              formatCurrency={formatCurrency}
              getStatusColor={getStatusColor}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesTab
              expenses={expenses}
              formatCurrency={formatCurrency}
              getStatusColor={getStatusColor}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsTab
              apiUrl={apiUrl}
              authToken={authToken}
              formatCurrency={formatCurrency}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Summary Card Component
function SummaryCard({
  icon,
  title,
  value,
  color,
  trend
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  color: 'emerald' | 'red' | 'blue' | 'purple';
  trend: string;
}) {
  const colorClasses = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200'
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center mb-3 ${colorClasses[color]}`}>
        {icon}
      </div>
      <div className="text-2xl font-bold text-[#10403B] mb-1">{value}</div>
      <div className="text-sm text-gray-600 mb-2">{title}</div>
      <div className="text-xs text-gray-500">{trend}</div>
    </div>
  );
}

// Overview Tab
function OverviewTab({
  summary,
  invoices,
  expenses,
  formatCurrency
}: {
  summary: FinancialSummary | null;
  invoices: Invoice[];
  expenses: Expense[];
  formatCurrency: (amount: number, currency?: string) => string;
}) {
  const recentInvoices = invoices.slice(0, 5);
  const recentExpenses = expenses.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div>
          <h4 className="font-bold text-[#10403B] mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Recent Invoices
          </h4>
          {recentInvoices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No invoices yet</div>
          ) : (
            <div className="space-y-2">
              {recentInvoices.map((invoice) => (
                <div key={invoice.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{invoice.invoiceNumber}</div>
                    <div className="text-sm text-gray-500">{invoice.guestName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-[#10403B]">{formatCurrency(invoice.total)}</div>
                    <div className="text-xs text-gray-500">{new Date(invoice.issueDate).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Expenses */}
        <div>
          <h4 className="font-bold text-[#10403B] mb-4 flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Recent Expenses
          </h4>
          {recentExpenses.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No expenses yet</div>
          ) : (
            <div className="space-y-2">
              {recentExpenses.map((expense) => (
                <div key={expense.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{expense.description}</div>
                    <div className="text-sm text-gray-500">{expense.category}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-[#10403B]">{formatCurrency(expense.amount)}</div>
                    <div className="text-xs text-gray-500">{new Date(expense.date).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Invoices Tab
function InvoicesTab({
  invoices,
  formatCurrency,
  getStatusColor
}: {
  invoices: Invoice[];
  formatCurrency: (amount: number, currency?: string) => string;
  getStatusColor: (status: string) => string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-[#10403B]">All Invoices ({invoices.length})</h4>
        <button className="px-4 py-2 bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Invoice
        </button>
      </div>

      {invoices.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No invoices found</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Invoice #</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Guest</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Issue Date</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Paid</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{invoice.invoiceNumber}</td>
                  <td className="py-3 px-4 text-sm text-gray-700">{invoice.guestName}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">{new Date(invoice.issueDate).toLocaleDateString()}</td>
                  <td className="text-right py-3 px-4 text-sm font-medium text-gray-900">{formatCurrency(invoice.total)}</td>
                  <td className="text-right py-3 px-4 text-sm text-gray-600">{formatCurrency(invoice.paidAmount)}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(invoice.paymentStatus)}`}>
                        {invoice.paymentStatus}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Expenses Tab
function ExpensesTab({
  expenses,
  formatCurrency,
  getStatusColor
}: {
  expenses: Expense[];
  formatCurrency: (amount: number, currency?: string) => string;
  getStatusColor: (status: string) => string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-[#10403B]">All Expenses ({expenses.length})</h4>
        <button className="px-4 py-2 bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Expense
        </button>
      </div>

      {expenses.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No expenses found</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Expense #</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Description</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Category</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{expense.expenseNumber}</td>
                  <td className="py-3 px-4 text-sm text-gray-700">{expense.description}</td>
                  <td className="py-3 px-4 text-sm text-gray-600 capitalize">{expense.category.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">{new Date(expense.date).toLocaleDateString()}</td>
                  <td className="text-right py-3 px-4 text-sm font-medium text-gray-900">{formatCurrency(expense.amount)}</td>
                  <td className="py-3 px-4">
                    <div className="flex justify-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(expense.status)}`}>
                        {expense.status}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Reports Tab
function ReportsTab({
  apiUrl,
  authToken,
  formatCurrency
}: {
  apiUrl: string;
  authToken: string;
  formatCurrency: (amount: number, currency?: string) => string;
}) {
  const [loading, setLoading] = useState(false);
  const [plReport, setPlReport] = useState<any>(null);

  const generatePLReport = async () => {
    setLoading(true);
    try {
      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      
      const response = await fetch(
        `${apiUrl}/admin/financial/reports/profit-loss?startDate=${startDate}&endDate=${endDate}`,
        {
          headers: { Authorization: `Bearer ${authToken}` }
        }
      );
      
      if (!response.ok) throw new Error('Failed to generate report');
      
      const data = await response.json();
      setPlReport(data.report);
    } catch (error) {
      console.error('Error generating P&L report:', error);
      alert('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-[#10403B]">Financial Reports</h4>
        <button
          onClick={generatePLReport}
          disabled={loading}
          className="px-4 py-2 bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          {loading ? 'Generating...' : 'Generate P&L Report'}
        </button>
      </div>

      {plReport && (
        <div className="space-y-4">
          <div className="border border-gray-200 rounded-xl p-6">
            <h5 className="font-bold text-[#10403B] mb-4">Profit & Loss Statement</h5>
            
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-gray-200">
                <span className="font-semibold text-gray-700">Total Revenue</span>
                <span className="font-bold text-emerald-600">{formatCurrency(plReport.revenue.total)}</span>
              </div>
              
              <div className="flex justify-between py-2 border-b border-gray-200">
                <span className="font-semibold text-gray-700">Total Expenses</span>
                <span className="font-bold text-red-600">{formatCurrency(plReport.expenses.total)}</span>
              </div>
              
              <div className="flex justify-between py-3 border-t-2 border-gray-300 mt-2">
                <span className="font-bold text-gray-900">Net Profit</span>
                <span className={`font-bold text-xl ${plReport.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatCurrency(plReport.netProfit)}
                </span>
              </div>
              
              <div className="flex justify-between py-2">
                <span className="text-sm text-gray-600">Profit Margin</span>
                <span className="text-sm font-medium text-gray-900">{plReport.profitMargin.toFixed(2)}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {!plReport && (
        <div className="text-center py-12 text-gray-500">
          Click "Generate P&L Report" to view profit & loss statement
        </div>
      )}
    </div>
  );
}
