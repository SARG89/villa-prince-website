import { useEffect, useState } from 'react';
import { projectId } from '../../utils/supabase/info';
import { FileText, Download, CreditCard, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Invoice {
  id: string;
  invoice_number: string;
  status: string;
  total: number;
  subtotal: number;
  tax: number;
  due_date: string;
  created_at: string;
  paid_date?: string;
  items: InvoiceItem[];
}

interface InvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

interface ClientInvoicesProps {
  session: any;
}

export function ClientInvoices({ session }: ClientInvoicesProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/invoices`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setInvoices(data.invoices || []);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async (invoiceId: string) => {
    setPaymentLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/invoices/${invoiceId}/pay`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.paymentUrl) {
          window.location.href = data.paymentUrl;
        }
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to create payment');
      }
    } catch (error) {
      console.error('Error initiating payment:', error);
      toast.error('Failed to initiate payment');
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleDownloadPDF = async (invoiceId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/invoices/${invoiceId}/pdf`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoiceId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        toast.success('Invoice downloaded');
      } else {
        toast.error('Failed to download invoice');
      }
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Failed to download invoice');
    }
  };

  const getStatusIcon = (status: string) => {
    if (status === 'paid') {
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    } else if (status === 'overdue') {
      return <AlertCircle className="w-5 h-5 text-red-500" />;
    }
    return <Clock className="w-5 h-5 text-orange-500" />;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      paid: 'bg-green-100 text-green-800',
      unpaid: 'bg-orange-100 text-orange-800',
      overdue: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return <div className="text-center py-12">Loading invoices...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-gray-900">Invoices</h2>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-600">Paid</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span className="text-gray-600">Unpaid</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-gray-600">Overdue</span>
          </div>
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No invoices found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {invoices.map((invoice) => (
            <div
              key={invoice.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  {getStatusIcon(invoice.status)}
                  <div>
                    <h3 className="text-gray-900">Invoice #{invoice.invoice_number}</h3>
                    <p className="text-gray-600 text-sm mt-1">
                      Issued {new Date(invoice.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-gray-900 mb-2">£{invoice.total.toFixed(2)}</p>
                  <span className={`px-2 py-1 rounded-full text-sm ${getStatusColor(invoice.status)}`}>
                    {invoice.status}
                  </span>
                </div>
              </div>

              {selectedInvoice?.id === invoice.id && (
                <div className="mb-6 border-t border-gray-200 pt-6">
                  <h4 className="text-gray-900 mb-4">Invoice Items</h4>
                  <div className="space-y-3 mb-4">
                    {invoice.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-gray-900">{item.description}</p>
                          <p className="text-gray-600 text-sm">
                            Qty: {item.quantity} × £{item.unit_price.toFixed(2)}
                          </p>
                        </div>
                        <p className="text-gray-900">£{item.total.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-gray-200 pt-4 space-y-2">
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>£{invoice.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-gray-600">
                      <span>Tax</span>
                      <span>£{invoice.tax.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-gray-900 pt-2 border-t border-gray-200">
                      <span>Total</span>
                      <span>£{invoice.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  onClick={() =>
                    setSelectedInvoice(selectedInvoice?.id === invoice.id ? null : invoice)
                  }
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {selectedInvoice?.id === invoice.id ? 'Hide Details' : 'View Details'}
                </button>
                <button
                  onClick={() => handleDownloadPDF(invoice.id)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  PDF
                </button>
                {invoice.status !== 'paid' && (
                  <button
                    onClick={() => handlePayInvoice(invoice.id)}
                    disabled={paymentLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    <CreditCard className="w-4 h-4" />
                    Pay Now
                  </button>
                )}
              </div>

              {invoice.paid_date && (
                <p className="mt-4 text-sm text-green-600 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Paid on {new Date(invoice.paid_date).toLocaleDateString()}
                </p>
              )}
              {invoice.status === 'unpaid' && (
                <p className="mt-4 text-sm text-gray-600">
                  Due: {new Date(invoice.due_date).toLocaleDateString()}
                </p>
              )}
              {invoice.status === 'overdue' && (
                <p className="mt-4 text-sm text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Overdue since {new Date(invoice.due_date).toLocaleDateString()}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}