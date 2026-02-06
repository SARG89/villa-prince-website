import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, X, User, Check, CheckCheck, Clock, AlertCircle, RefreshCw, Loader2, Mail, Calendar } from 'lucide-react';
import { adminTokenManager } from '../../utils/adminTokenManager';
import { tenantFetch } from '../../utils/tenantApi';
import { safeFirst, safeFind } from '../../utils/safe'; // ✅ Safe array access

type BookingMessage = {
  id: string;
  bookingId: string;
  message: string;
  senderType: 'guest' | 'admin';
  senderName: string;
  senderEmail: string;
  timestamp: string;
  read: boolean;
};

type BookingThread = {
  bookingId: string;
  guestName: string;
  guestEmail: string;
  roomName?: string;
  checkIn?: string;
  checkOut?: string;
  lastMessage?: BookingMessage;
  unreadCount: number;
  messages: BookingMessage[];
};

export function AdminMessagesInbox() {
  const [loading, setLoading] = useState(false);
  const [threads, setThreads] = useState<BookingThread[]>([]);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  // ✅ FIXED: Use safeFind to prevent undefined.find() crash during Figma hydration
  const activeThread = safeFind(threads, t => t.bookingId === activeBookingId);

  // Load all bookings with messages
  const loadThreads = async () => {
    setLoading(true);
    try {
      // ✅ Get fresh admin token
      const adminToken = adminTokenManager.getToken();
      
      // First get unread counts
      const unreadResponse = await tenantFetch('/villa/messages/unread-counts', {
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (unreadResponse.ok) {
        const unreadData = await unreadResponse.json();
        setUnreadCounts(unreadData.unreadCounts || {});
      }

      // Get all bookings
      const bookingsResponse = await tenantFetch('/villa/bookings', {
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (!bookingsResponse.ok) {
        console.error('Failed to load bookings');
        return;
      }

      const bookingsData = await bookingsResponse.json();
      const allBookings = bookingsData.bookings || [];

      // For each booking, check if it has messages
      const threadsWithMessages: BookingThread[] = [];
      
      for (const booking of allBookings) {
        try {
          const messagesResponse = await tenantFetch(`/villa/messages/${booking.id}`, {
            headers: { 'Authorization': `Bearer ${adminToken}` },
          });
          if (messagesResponse.ok) {
            const messagesData = await messagesResponse.json();
            const bookingMessages = messagesData.messages || [];
            
            if (bookingMessages.length > 0) {
              threadsWithMessages.push({
                bookingId: booking.id,
                guestName: booking.guestName || booking.guestEmail,
                guestEmail: booking.guestEmail,
                roomName: booking.roomName,
                checkIn: booking.checkIn,
                checkOut: booking.checkOut,
                lastMessage: bookingMessages[bookingMessages.length - 1],
                unreadCount: unreadCounts[booking.id] || 0,
                messages: bookingMessages,
              });
            }
          }
        } catch (error) {
          console.error(`Failed to load messages for booking ${booking.id}:`, error);
        }
      }

      // Sort by last message timestamp (most recent first)
      threadsWithMessages.sort((a, b) => {
        const timeA = new Date(a.lastMessage?.timestamp || 0).getTime();
        const timeB = new Date(b.lastMessage?.timestamp || 0).getTime();
        return timeB - timeA;
      });

      setThreads(threadsWithMessages);

      // ✅ FIXED: Auto-select first thread safely using safeFirst
      if (!activeBookingId) {
        const firstThread = safeFirst(threadsWithMessages);
        if (firstThread) {
          setActiveBookingId(firstThread.bookingId);
        }
      }
    } catch (error) {
      console.error('Error loading threads:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load messages for active booking
  const loadMessages = async (bookingId: string) => {
    try {
      // ✅ Get fresh admin token
      const adminToken = adminTokenManager.getToken();
      
      const response = await tenantFetch(`/villa/messages/${bookingId}`, {
        headers: { 'Authorization': `Bearer ${adminToken}` },
      });
      if (!response.ok) {
        console.error('Failed to load messages');
        return;
      }
      const data = await response.json();
      setMessages(data.messages || []);

      // Update thread to mark as read
      setThreads(prev => prev.map(t => 
        t.bookingId === bookingId ? { ...t, unreadCount: 0 } : t
      ));
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  // Send reply
  const sendReply = async () => {
    if (!activeBookingId || !replyText.trim()) return;

    setSending(true);
    try {
      // ✅ Get fresh admin token
      const adminToken = adminTokenManager.getToken();
      
      const response = await tenantFetch('/villa/messages/send', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({
          bookingId: activeBookingId,
          message: replyText.trim(),
          senderType: 'admin',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.error || 'Failed to send message');
        return;
      }

      const data = await response.json();
      
      // Add new message to UI
      const newMessage: BookingMessage = {
        id: data.message.id,
        bookingId: activeBookingId,
        message: data.message.message,
        senderType: 'admin',
        senderName: data.message.senderName,
        senderEmail: data.message.senderEmail,
        timestamp: data.message.timestamp,
        read: false,
      };
      
      setMessages(prev => [...prev, newMessage]);
      setReplyText('');

      // Update thread's last message
      setThreads(prev => prev.map(t => 
        t.bookingId === activeBookingId 
          ? { ...t, lastMessage: newMessage }
          : t
      ));
      
      // Reload to get fresh data
      setTimeout(() => loadMessages(activeBookingId), 500);
    } catch (error: any) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadThreads();
  }, []);

  // Load messages when active booking changes
  useEffect(() => {
    if (activeBookingId) {
      loadMessages(activeBookingId);
    }
  }, [activeBookingId]);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0E2F2B] to-[#1a4a43] text-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-cormorant font-bold mb-1">Guest Messages</h2>
            <p className="text-[#C9A45C] text-sm">
              {totalUnread > 0 ? `${totalUnread} unread message${totalUnread === 1 ? '' : 's'}` : 'All caught up!'}
            </p>
          </div>
          <button
            onClick={loadThreads}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 p-3 rounded-xl transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-[380px_1fr] h-[600px]">
        {/* Threads List */}
        <div className="border-r border-gray-200 overflow-y-auto bg-gray-50">
          {loading && threads.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-[#C9A45C]" />
            </div>
          ) : threads.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 font-medium">No messages yet</p>
              <p className="text-sm text-gray-400 mt-2">Guest messages will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {threads.map((thread) => (
                <button
                  key={thread.bookingId}
                  onClick={() => setActiveBookingId(thread.bookingId)}
                  className={`w-full text-left p-4 hover:bg-white transition-all ${
                    activeBookingId === thread.bookingId ? 'bg-white border-l-4 border-[#C9A45C]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full bg-[#C9A45C]/10 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-[#C9A45C]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-[#0E2F2B] truncate">
                          {thread.guestName}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">{thread.guestEmail}</p>
                      </div>
                    </div>
                    {thread.unreadCount > 0 && (
                      <span className="bg-[#C9A45C] text-white text-xs px-2 py-1 rounded-full font-semibold flex-shrink-0">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>

                  <div className="ml-12">
                    {thread.roomName && (
                      <p className="text-xs text-gray-600 mb-1">📍 {thread.roomName}</p>
                    )}
                    {thread.lastMessage && (
                      <>
                        <p className="text-sm text-gray-700 truncate mb-1">
                          {thread.lastMessage.senderType === 'guest' ? '👤 ' : '💼 '}
                          {thread.lastMessage.message}
                        </p>
                        <p className="text-xs text-gray-400">
                          {formatTime(thread.lastMessage.timestamp)}
                        </p>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex flex-col">
          {!activeBookingId ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500 font-medium">Select a conversation</p>
              <p className="text-sm text-gray-400 mt-2">Choose a guest to view messages</p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              {activeThread && (
                <div className="border-b border-gray-200 p-4 bg-white">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#C9A45C]/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-[#C9A45C]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-[#0E2F2B]">{activeThread.guestName}</h3>
                        <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {activeThread.guestEmail}
                          </span>
                          {activeThread.roomName && (
                            <span>📍 {activeThread.roomName}</span>
                          )}
                        </div>
                        {activeThread.checkIn && activeThread.checkOut && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(activeThread.checkIn).toLocaleDateString()} - {new Date(activeThread.checkOut).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => loadMessages(activeBookingId)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-all"
                    >
                      <RefreshCw className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 bg-gray-50 space-y-4">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-400">No messages yet</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.senderType === 'admin' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                          msg.senderType === 'admin'
                            ? 'bg-[#0E2F2B] text-white'
                            : 'bg-white border border-gray-200 text-gray-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold opacity-70">
                            {msg.senderType === 'admin' ? 'You' : msg.senderName}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed">{msg.message}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <p className="text-xs opacity-60">
                            {new Date(msg.timestamp).toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </p>
                          {msg.senderType === 'admin' && (
                            <CheckCheck className="w-3 h-3 opacity-60" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Reply Input */}
              <div className="border-t border-gray-200 p-4 bg-white">
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !sending && sendReply()}
                    placeholder="Type your reply..."
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    disabled={sending}
                  />
                  <button
                    onClick={sendReply}
                    disabled={!replyText.trim() || sending}
                    className="bg-[#0E2F2B] hover:bg-[#1a4a43] text-white px-6 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {sending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Send
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}