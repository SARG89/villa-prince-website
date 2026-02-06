import { useState, useEffect } from 'react';
import { MessageCircle, Search, X, Phone, Mail, Loader2, User } from 'lucide-react';
import { BookingMessageThread } from '../messaging/BookingMessageThread';
import { tenantFetch } from '../../utils/tenantApi';

interface Booking {
  id: string;
  bookingId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  status: string;
  unreadCount?: number;
}

interface AdminMessageCenterProps {
  adminToken: string;
  onClose: () => void;
}

export function AdminMessageCenter({ adminToken, onClose }: AdminMessageCenterProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  const loadBookings = async () => {
    try {
      setLoading(true);
      
      // Load all bookings
      const response = await tenantFetch('/villa/admin/bookings', {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load bookings');
      }

      const data = await response.json();
      setBookings(data.bookings || []);
      setFilteredBookings(data.bookings || []);
    } catch (err) {
      console.error('Error loading bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadCounts = async () => {
    try {
      const response = await tenantFetch('/villa/messages/unread-counts', {
        headers: {
          'Authorization': `Bearer ${adminToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load unread counts');
      }

      const data = await response.json();
      setUnreadCounts(data.unreadCounts || {});
    } catch (err) {
      console.error('Error loading unread counts:', err);
    }
  };

  useEffect(() => {
    loadBookings();
    loadUnreadCounts();
    
    // Poll for new messages every 15 seconds
    const interval = setInterval(loadUnreadCounts, 15000);
    return () => clearInterval(interval);
  }, [adminToken]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredBookings(bookings);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = bookings.filter(b => 
      b.guestName?.toLowerCase().includes(term) ||
      b.guestEmail?.toLowerCase().includes(term) ||
      b.bookingId?.toLowerCase().includes(term) ||
      b.roomName?.toLowerCase().includes(term)
    );
    setFilteredBookings(filtered);
  }, [searchTerm, bookings]);

  const totalUnread = Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{ zoom: 1.33333 }}>
      <div 
        className="bg-white rounded-2xl w-full max-w-7xl h-[90vh] shadow-2xl flex flex-col overflow-hidden"
        style={{ zoom: 1.0 }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0E2F2B] to-[#1a4a43] px-6 py-4 flex items-center justify-between border-b border-[#C9A45C]/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#C9A45C]/20 rounded-full flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-[#C9A45C]" />
            </div>
            <div>
              <h2 className="text-2xl font-cormorant font-semibold text-white">Message Center</h2>
              <p className="text-white/70 text-sm">
                {totalUnread > 0 ? `${totalUnread} unread message${totalUnread !== 1 ? 's' : ''}` : 'All caught up'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Close"
          >
            <X className="w-6 h-6 text-white" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar - Bookings List */}
          <div className="w-96 border-r border-gray-200 flex flex-col bg-gray-50">
            {/* Search */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search bookings..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C]"
                />
              </div>
            </div>

            {/* Bookings List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-[#C9A45C]" />
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No bookings found</p>
                </div>
              ) : (
                filteredBookings.map((booking) => {
                  const unreadCount = unreadCounts[booking.bookingId] || 0;
                  const isSelected = selectedBooking?.bookingId === booking.bookingId;

                  return (
                    <button
                      key={booking.bookingId}
                      onClick={() => setSelectedBooking(booking)}
                      className={`w-full text-left p-4 border-b border-gray-200 hover:bg-white transition-colors ${
                        isSelected ? 'bg-white border-l-4 border-l-[#C9A45C]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-full flex items-center justify-center text-white font-semibold">
                            {booking.guestName?.charAt(0)?.toUpperCase() || <User className="w-5 h-5" />}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">{booking.guestName}</h4>
                            <p className="text-xs text-gray-500">{booking.roomName}</p>
                          </div>
                        </div>
                        {unreadCount > 0 && (
                          <div className="w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </div>
                        )}
                      </div>
                      
                      <div className="text-xs text-gray-500 mt-2">
                        <div>Check-in: {new Date(booking.checkIn).toLocaleDateString()}</div>
                        <div>Booking: #{booking.bookingId.slice(0, 8)}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Main Content - Message Thread */}
          <div className="flex-1 flex flex-col bg-white">
            {selectedBooking ? (
              <>
                {/* Guest Info Header */}
                <div className="border-b border-gray-200 px-6 py-4 bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">{selectedBooking.guestName}</h3>
                      <p className="text-sm text-gray-600">{selectedBooking.roomName} • {new Date(selectedBooking.checkIn).toLocaleDateString()} - {new Date(selectedBooking.checkOut).toLocaleDateString()}</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {selectedBooking.guestPhone && (
                        <a
                          href={`tel:${selectedBooking.guestPhone}`}
                          className="flex items-center gap-2 px-4 py-2 bg-[#C9A45C] hover:bg-[#B8934D] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                          title={`Call ${selectedBooking.guestPhone}`}
                        >
                          <Phone className="w-4 h-4" />
                          <span className="font-medium">Call Guest</span>
                        </a>
                      )}
                      
                      {selectedBooking.guestEmail && (
                        <a
                          href={`mailto:${selectedBooking.guestEmail}`}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title={`Email ${selectedBooking.guestEmail}`}
                        >
                          <Mail className="w-5 h-5 text-gray-600" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Message Thread */}
                <div className="flex-1 overflow-hidden">
                  <BookingMessageThread
                    bookingId={selectedBooking.bookingId}
                    authToken={adminToken}
                    userType="admin"
                    guestName={selectedBooking.guestName}
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-white">
                <div className="text-center px-6">
                  <MessageCircle className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-700 mb-2">Select a booking to view messages</h3>
                  <p className="text-gray-500">Choose a guest from the list to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
