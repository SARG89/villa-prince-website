import { useEffect, useState } from 'react';
import { projectId } from '../../utils/supabase/info';
import { X, Send, Paperclip, Download } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface TicketReply {
  id: string;
  message: string;
  created_at: string;
  author_name: string;
  author_role: string;
  attachments?: string[];
}

interface TicketDetail {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  category: string;
  created_at: string;
  message: string;
  replies: TicketReply[];
}

interface TicketDetailModalProps {
  ticketId: string;
  session: any;
  onClose: () => void;
  onUpdate: () => void;
}

export function TicketDetailModal({ ticketId, session, onClose, onUpdate }: TicketDetailModalProps) {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchTicketDetail();
  }, [ticketId]);

  const fetchTicketDetail = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/tickets/${ticketId}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTicket(data.ticket);
      }
    } catch (error) {
      console.error('Error fetching ticket detail:', error);
      toast.error('Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setSending(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/tickets/${ticketId}/reply`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ message: replyMessage }),
        }
      );

      if (response.ok) {
        toast.success('Reply sent');
        setReplyMessage('');
        fetchTicketDetail();
        onUpdate();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to send reply');
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      toast.error('Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-purple-100 text-purple-800',
      'waiting-client': 'bg-orange-100 text-orange-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-gray-100 text-gray-700',
      medium: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700',
    };
    return colors[priority] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" style={{ zoom: 1.33333 }}>
        <div className="bg-white rounded-lg shadow-xl p-12" style={{ zoom: 0.55 }}>
          <p className="text-gray-600">Loading ticket...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" style={{ zoom: 1.33333 }}>
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col" style={{ zoom: 0.55 }}>
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-200">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-gray-900">{ticket.subject}</h2>
              <span className={`px-2 py-1 rounded-full text-sm ${getStatusColor(ticket.status)}`}>
                {ticket.status.replace('-', ' ')}
              </span>
              <span className={`px-2 py-1 rounded-full text-sm ${getPriorityColor(ticket.priority)}`}>
                {ticket.priority}
              </span>
            </div>
            <p className="text-gray-600 text-sm">
              Ticket #{ticket.ticket_number} • {ticket.category} • Created{' '}
              {new Date(ticket.created_at).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Original Message */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-gray-900">You</p>
                <p className="text-gray-600 text-sm">
                  {new Date(ticket.created_at).toLocaleString()}
                </p>
              </div>
            </div>
            <p className="text-gray-800 whitespace-pre-wrap">{ticket.message}</p>
          </div>

          {/* Replies */}
          {ticket.replies.map((reply) => (
            <div
              key={reply.id}
              className={`rounded-lg p-4 ${
                reply.author_role === 'client' ? 'bg-blue-50 ml-8' : 'bg-gray-50 mr-8'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-gray-900">
                    {reply.author_name}
                    {reply.author_role !== 'client' && (
                      <span className="ml-2 text-blue-600 text-sm">(Staff)</span>
                    )}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {new Date(reply.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <p className="text-gray-800 whitespace-pre-wrap">{reply.message}</p>
              {reply.attachments && reply.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {reply.attachments.map((attachment, idx) => (
                    <a
                      key={idx}
                      href={attachment}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-1 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                    >
                      <Download className="w-4 h-4" />
                      Attachment {idx + 1}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Reply Form */}
        {ticket.status !== 'closed' && (
          <form onSubmit={handleSendReply} className="border-t border-gray-200 p-6">
            <div className="flex gap-3">
              <textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your reply..."
                rows={3}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
              <button
                type="submit"
                disabled={sending || !replyMessage.trim()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
