import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, Loader2, Phone } from 'lucide-react';
import { tenantFetch } from '../../utils/tenantApi';
import { adminTokenManager } from '../../utils/adminTokenManager';

// ============================================
// CANNED REPLIES & SLA HELPERS (BIT 1)
// ============================================

const CANNED_REPLIES: { label: string; text: string; category?: string }[] = [
  { label: "Wi-Fi help", text: "Hi! Here are the Wi-Fi details: Network: VillaPrince  Password: ZW2024!Luxury" },
  { label: "Late checkout", text: "Late checkout is possible depending on availability. What time do you need?" },
  { label: "Airport transfer", text: "We can arrange an airport transfer. Please share flight number + arrival time." },
  { label: "Housekeeping request", text: "Thanks — we've logged this. What time would you like housekeeping to come by?", category: "housekeeping"},
  { label: "Resolved", text: "We're glad we could help! This ticket is now resolved. Feel free to reach out if you need anything else." },
];

function computeSla(
  ticket: any,
  nowMs: number,
  slaMin = 30
): { overdue: boolean; minutes: number } {
  // ✅ GUARD: Safely handle undefined ticket
  if (!ticket) return { overdue: false, minutes: 0 };
  
  const lastGuest = ticket?.lastGuestMessageAtMs ?? null;
  const lastAdmin = ticket?.lastAdminMessageAtMs ?? null;
  if (!lastGuest) return { overdue: false, minutes: 0 };
  // If admin replied after the last guest message => not pending
  if (lastAdmin && lastAdmin >= lastGuest) return { overdue: false, minutes: 0 };

  const minutes = Math.floor((nowMs - lastGuest) / 60000);
  return { overdue: minutes >= slaMin, minutes };
}

interface Message {
  id: string;
  bookingId: string;
  message: string;
  senderType: 'guest' | 'admin';
  senderName: string;
  senderEmail: string;
  timestamp: string;
  read: boolean;
}

interface BookingMessageThreadProps {
  bookingId: string;
  authToken: string;
  userType: 'guest' | 'admin';
  guestName?: string;
  hotelPhone?: string;
}

export function BookingMessageThread({ 
  bookingId, 
  authToken, 
  userType,
  guestName,
  hotelPhone = '+263 77 123 4567'
}: BookingMessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [ticket, setTicket] = useState<any>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isAdmin = userType === 'admin';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    try {
      setLoading(true);
      
      // ✅ Get fresh token from token manager (admin) or use prop (guest)
      const currentToken = isAdmin ? (adminTokenManager.getToken() || authToken) : authToken;
      
      const response = await tenantFetch(`/villa/messages/${bookingId}`, {
        headers: {
          'Authorization': `Bearer ${currentToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load messages');
      }

      const data = await response.json();
      setMessages(data.messages || []);
      setTicket(data.ticket || null);
      setTimeout(scrollToBottom, 100);
    } catch (err: any) {
      console.error('Error loading messages:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      setSending(true);
      setError('');

      // ✅ Get fresh token from token manager (admin) or use prop (guest)
      const currentToken = isAdmin ? (adminTokenManager.getToken() || authToken) : authToken;

      const response = await tenantFetch('/villa/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookingId,
          message: newMessage.trim(),
          senderType: userType,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to send message');
      }

      const data = await response.json();
      if (data.message) {
        setMessages(prev => [...prev, data.message]);
      }
      if (data.ticket) {
        setTicket(data.ticket);
      }
      setNewMessage('');
      setTimeout(scrollToBottom, 100);
    } catch (err: any) {
      console.error('Error sending message:', err);
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  // Admin ticket update function (ticket-only update)
  const updateTicket = async (patch: any) => {
    try {
      // ✅ Get fresh token from token manager
      const currentToken = adminTokenManager.getToken() || authToken;
      
      const response = await tenantFetch('/villa/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bookingId,
          senderType: 'admin',
          message: '',  // ticket-only update
          ticket: patch,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update ticket');
      }

      const data = await response.json();
      if (data.ticket) {
        setTicket(data.ticket);
      }
    } catch (err: any) {
      console.error('Error updating ticket:', err);
      setError(err.message);
    }
  };

  useEffect(() => {
    loadMessages();
    // Poll for new messages every 10 seconds
    const interval = setInterval(loadMessages, 10000);
    return () => clearInterval(interval);
  }, [bookingId, authToken]);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // ✅ LOADING STATE - Show spinner if data hasn't loaded yet
  if (loading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-[#C9A45C]" />
      </div>
    );
  }

  // ✅ EARLY RETURN - Never render UI if ticket data is loading
  // This prevents undefined access crashes
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-[#C9A45C]" />
        <p className="ml-3 text-gray-500">Loading conversation...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border-2 border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0E2F2B] to-[#1a4a43] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#C9A45C]/20 flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-[#C9A45C]" />
          </div>
          <div>
            <h3 className="text-white font-semibold">
              {userType === 'guest' ? 'Villa Prince Team' : guestName || 'Guest'}
            </h3>
            <p className="text-white/70 text-sm">Booking #{bookingId.slice(0, 8)}</p>
          </div>
        </div>
        
        {/* Click-to-call button for guests */}
        {userType === 'guest' && hotelPhone && (
          <a
            href={`tel:${hotelPhone.replace(/\s/g, '')}`}
            className="flex items-center gap-2 px-4 py-2 bg-[#C9A45C] hover:bg-[#B8934D] text-white rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl touch-manipulation"
            title={`Call ${hotelPhone}`}
          >
            <Phone className="w-4 h-4" />
            <span className="font-medium hidden sm:inline">Call Us</span>
          </a>
        )}
      </div>

      {/* Ticket Header with Admin Controls (BIT 1) */}
      {ticket && (
        <div className="border-b border-gray-200 p-4 bg-gradient-to-br from-gray-50 to-white">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
              ticket.status === 'open' ? 'bg-green-100 text-green-700' :
              ticket.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
              'bg-gray-100 text-gray-700'
            }`}>
              {ticket.status?.toUpperCase()}
            </span>
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
              ticket.priority === 'urgent' ? 'bg-red-100 text-red-700' :
              ticket.priority === 'high' ? 'bg-orange-100 text-orange-700' :
              ticket.priority === 'normal' ? 'bg-blue-100 text-blue-700' :
              'bg-gray-100 text-gray-600'
            }`}>
              {ticket.priority?.toUpperCase()}
            </span>
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-purple-100 text-purple-700">
              {ticket.category || 'general'}
            </span>
            {ticket.assignedTo && (
              <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-indigo-100 text-indigo-700">
                👤 {ticket.assignedTo}
              </span>
            )}
            {(() => {
              const sla = computeSla(ticket, Date.now(), 30);
              return sla.overdue ? (
                <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-red-500 text-white animate-pulse">
                  ⚠️ SLA OVERDUE ({sla.minutes}m)
                </span>
              ) : null;
            })()}
          </div>

          {/* ADMIN CONTROLS */}
          {isAdmin && (
            <>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4 mb-3">
                <select
                  className="rounded-lg bg-white border-2 border-gray-200 p-2 text-sm focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all"
                  value={ticket.status}
                  onChange={(e) => updateTicket({ status: e.target.value })}
                >
                  <option value="open">🟢 Open</option>
                  <option value="pending">🟡 Pending</option>
                  <option value="resolved">✅ Resolved</option>
                </select>

                <select
                  className="rounded-lg bg-white border-2 border-gray-200 p-2 text-sm focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all"
                  value={ticket.priority}
                  onChange={(e) => updateTicket({ priority: e.target.value })}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">⬆️ High</option>
                  <option value="urgent">🔴 Urgent</option>
                </select>

                <select
                  className="rounded-lg bg-white border-2 border-gray-200 p-2 text-sm focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all"
                  value={ticket.category || "general"}
                  onChange={(e) => updateTicket({ category: e.target.value })}
                >
                  <option value="general">General</option>
                  <option value="frontdesk">Front Desk</option>
                  <option value="housekeeping">Housekeeping</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="management">Management</option>
                </select>

                <select
                  className="rounded-lg bg-white border-2 border-gray-200 p-2 text-sm focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all"
                  value={ticket.assignedTo || ""}
                  onChange={(e) => updateTicket({ assignedTo: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  <option value="Front Desk">Front Desk</option>
                  <option value="Housekeeping">Housekeeping</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Manager">Manager</option>
                </select>
              </div>

              {/* CANNED REPLIES */}
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-gray-500 font-medium self-center">Quick replies:</span>
                {CANNED_REPLIES.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    className="text-xs px-3 py-1.5 rounded-full bg-[#C9A45C]/10 hover:bg-[#C9A45C]/20 text-[#8B6914] font-medium transition-all border border-[#C9A45C]/20"
                    onClick={() => {
                      if (r.category && ticket?.category !== r.category) {
                        updateTicket({ category: r.category }).catch(() => {});
                      }
                      setNewMessage(r.text);
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-b from-gray-50 to-white" style={{ maxHeight: '500px' }}>
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No messages yet</p>
            <p className="text-sm text-gray-400 mt-1">Send a message to start the conversation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isCurrentUser = msg.senderType === userType;
            return (
              <div
                key={msg.id}
                className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} animate-fadeIn`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                    isCurrentUser
                      ? 'bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white'
                      : 'bg-white border border-gray-200 text-gray-800'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                  <div className={`text-xs mt-2 ${isCurrentUser ? 'text-white/80' : 'text-gray-500'}`}>
                    {formatTime(msg.timestamp)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4 bg-white">
        {error && (
          <div className="mb-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Type your message..."
              rows={2}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all resize-none placeholder:text-gray-400"
              disabled={sending}
            />
            <p className="text-xs text-gray-500 mt-1">Press Enter to send, Shift+Enter for new line</p>
          </div>
          
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            className="px-6 py-3 bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white rounded-xl hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-2 font-semibold touch-manipulation min-h-[52px]"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span className="hidden sm:inline">Send</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}