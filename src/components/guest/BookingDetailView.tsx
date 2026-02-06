import React, { useState, useEffect } from 'react';
import {
  X, Calendar, Clock, Users, Mail, Phone, MapPin, Download, Trash2, 
  MessageCircle, PhoneCall, Sparkles, ShieldCheck, FileText, 
  CheckCircle, XCircle, Send, Plus, Minus, AlertTriangle, CheckCheck, Star,
  Share2, CalendarPlus, CloudRain, Sun, Cloud, CloudDrizzle, Wind, Droplets, ClipboardCheck
} from 'lucide-react';
import { tenantFetch } from '../../utils/tenantApi';

interface Booking {
  id: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  guestEmail: string;
  guestPhone?: string;
  guestCountry?: string;
  specialRequests?: string;
}

interface BookingDetailViewProps {
  booking: Booking;
  onClose: () => void;
  onCancel: (booking: Booking) => void;
  onDownloadInvoice: (booking: Booking) => void;
  loading: boolean;
  canCancel48h: (checkIn: string) => boolean;
  cancelByText: (checkIn: string) => string;
  isUpcoming: (checkIn: string) => boolean;
  formatDate: (date: string) => string;
  invoiceNumberFromBooking: (booking: Booking) => string;
  guestToken: string | null; // ✅ Add guest token for auth
}

const addOnsAvailable = [
  { id: 1, name: 'Airport Pickup', price: 35, icon: '🚗', description: 'Complimentary meet & greet' },
  { id: 2, name: 'Early Check-in', price: 25, icon: '🕐', description: 'Check in from 10:00 AM' },
  { id: 3, name: 'Late Check-out', price: 30, icon: '🕔', description: 'Check out until 4:00 PM' },
  { id: 4, name: 'Welcome Champagne', price: 45, icon: '🍾', description: 'Premium sparkling wine' },
  { id: 5, name: 'Breakfast Package', price: 15, icon: '🍳', description: 'Per person, per day' },
  { id: 6, name: 'Spa Package', price: 85, icon: '💆', description: '90-min couples massage' },
];

export function BookingDetailView({
  booking,
  onClose,
  onCancel,
  onDownloadInvoice,
  loading,
  canCancel48h,
  cancelByText,
  isUpcoming,
  formatDate,
  invoiceNumberFromBooking,
  guestToken,
}: BookingDetailViewProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'messages' | 'addons' | 'checkin'>('details');
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedAddOns, setSelectedAddOns] = useState<{[key: number]: number}>({});
  const [showShareSuccess, setShowShareSuccess] = useState(false);
  const [checkInForm, setCheckInForm] = useState({
    estimatedArrival: '',
    flightNumber: '',
    dietaryRestrictions: '',
    roomPreferences: '',
    specialOccasion: '',
  });

  // Calendar export functions
  const addToGoogleCalendar = () => {
    const startDate = new Date(booking.checkIn).toISOString().replace(/-|:|\.\d\d\d/g, '');
    const endDate = new Date(booking.checkOut).toISOString().replace(/-|:|\.\d\d\d/g, '');
    const title = encodeURIComponent(`Villa Prince - ${booking.roomName}`);
    const details = encodeURIComponent(`Check-in at Villa Prince\nBooking ID: ${booking.id}\nRoom: ${booking.roomName}\nGuests: ${booking.guests}`);
    const location = encodeURIComponent('Villa Prince, Harare, Zimbabwe');
    
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}/${endDate}&details=${details}&location=${location}`;
    window.open(url, '_blank');
  };

  const downloadICalendar = () => {
    const startDate = new Date(booking.checkIn).toISOString().replace(/-|:|\.\d\d\d/g, '');
    const endDate = new Date(booking.checkOut).toISOString().replace(/-|:|\.\d\d\d/g, '');
    
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Villa Prince//Booking//EN
BEGIN:VEVENT
UID:${booking.id}@villaprince.com
DTSTAMP:${new Date().toISOString().replace(/-|:|\.\d\d\d/g, '')}
DTSTART:${startDate}
DTEND:${endDate}
SUMMARY:Villa Prince - ${booking.roomName}
DESCRIPTION:Check-in at Villa Prince\\nBooking ID: ${booking.id}\\nRoom: ${booking.roomName}\\nGuests: ${booking.guests}
LOCATION:Villa Prince, Harare, Zimbabwe
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.download = `villa-prince-booking-${booking.id.slice(0, 8)}.ics`;
    link.click();
  };

  // Share booking
  const shareBooking = () => {
    const shareUrl = `${window.location.origin}/booking/${booking.id}`;
    const shareText = `My booking at Villa Prince:\n${booking.roomName}\n${formatDate(booking.checkIn)} - ${formatDate(booking.checkOut)}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Villa Prince Booking',
        text: shareText,
        url: shareUrl,
      }).catch(() => {
        copyToClipboard(shareUrl);
      });
    } else {
      copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setShowShareSuccess(true);
      setTimeout(() => setShowShareSuccess(false), 3000);
    });
  };

  // Weather data (mock - can be connected to weather API)
  const getWeatherForecast = () => {
    const checkInDate = new Date(booking.checkIn);
    const today = new Date();
    const daysUntil = Math.ceil((checkInDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntil < 0 || daysUntil > 7) return null;
    
    // Mock weather data for Harare (can be replaced with real API)
    return [
      { day: 'Mon', high: 28, low: 18, icon: Sun, condition: 'Sunny' },
      { day: 'Tue', high: 26, low: 17, icon: Cloud, condition: 'Partly Cloudy' },
      { day: 'Wed', high: 24, low: 16, icon: CloudDrizzle, condition: 'Light Rain' },
      { day: 'Thu', high: 27, low: 18, icon: Sun, condition: 'Sunny' },
      { day: 'Fri', high: 29, low: 19, icon: Sun, condition: 'Clear' },
      { day: 'Sat', high: 25, low: 17, icon: Cloud, condition: 'Cloudy' },
      { day: 'Sun', high: 26, low: 18, icon: Sun, condition: 'Sunny' },
    ];
  };

  const weatherForecast = getWeatherForecast();

  // 🔄 Load messages from backend when messages tab is opened
  useEffect(() => {
    if (activeTab === 'messages') {
      loadMessages();
    }
  }, [activeTab, booking.id]);

  const loadMessages = async () => {
    try {
      // ✅ Use guest token for auth
      const response = await tenantFetch(`/villa/messages/${booking.id}`, {
        headers: {
          'Authorization': `Bearer ${guestToken}`,
        },
      });
      if (!response.ok) {
        console.error('Failed to load messages');
        return;
      }
      const data = await response.json();
      
      // Transform backend format to frontend format
      const transformedMessages = (data.messages || []).map((msg: any) => ({
        id: msg.id,
        text: msg.message,
        sender: msg.senderType === 'guest' ? 'guest' : 'hotel',
        timestamp: msg.timestamp,
        senderName: msg.senderName,
      }));
      
      setMessages(transformedMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async () => {
    if (!messageText.trim()) return;
    setSendingMessage(true);
    
    try {
      // ✅ Use guest token for auth
      const response = await tenantFetch('/villa/messages/send', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${guestToken}`,
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({
          bookingId: booking.id,
          message: messageText.trim(),
          senderType: 'guest',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(error.error || 'Failed to send message');
        return;
      }

      const data = await response.json();
      
      // Add new message to UI
      const newMessage = {
        id: data.message.id,
        text: data.message.message,
        sender: 'guest',
        timestamp: data.message.timestamp,
      };
      
      setMessages(prev => [...prev, newMessage]);
      setMessageText('');
      
      // Reload messages to get any updates
      setTimeout(() => loadMessages(), 1000);
      
    } catch (error: any) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  const updateAddOn = (id: number, delta: number) => {
    setSelectedAddOns(prev => {
      const current = prev[id] || 0;
      const newValue = Math.max(0, current + delta);
      if (newValue === 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: newValue };
    });
  };

  const totalAddOns = Object.entries(selectedAddOns).reduce((sum, [id, qty]) => {
    const addOn = addOnsAvailable.find(a => a.id === Number(id));
    return sum + (addOn ? addOn.price * qty : 0);
  }, 0);

  const StatusChip = ({ status }: { status: string }) => {
    const s = (status || '').toLowerCase();
    const isConfirmed = s === 'confirmed';
    const isCancelled = s === 'cancelled';
    const cls = isConfirmed
      ? 'bg-emerald-500/20 text-emerald-700 border border-emerald-500/30'
      : isCancelled
      ? 'bg-red-500/20 text-red-700 border border-red-500/30'
      : 'bg-amber-500/20 text-amber-700 border border-amber-500/30';
    
    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider ${cls}`}>
        {status}
      </span>
    );
  };

  const PaymentChip = ({ paymentStatus }: { paymentStatus: string }) => {
    const p = (paymentStatus || '').toLowerCase();
    const isPaid = p === 'paid' || p === 'completed';
    const cls = isPaid
      ? 'bg-green-500/20 text-green-700 border border-green-500/30'
      : 'bg-orange-500/20 text-orange-700 border border-orange-500/30';
    
    return (
      <span className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider ${cls}`}>
        {paymentStatus}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] z-[60] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Icon, Status Badges & Room Name */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#C9A45C]/20 flex items-center justify-center backdrop-blur-sm border border-[#C9A45C]/30 flex-shrink-0">
                <FileText className="w-5 h-5 text-[#C9A45C]" />
              </div>
              
              <div className="flex-1 min-w-0">
                {/* Status Badges - Inline */}
                <div className="flex items-center gap-2 mb-1.5">
                  <StatusChip status={booking.status} />
                  <PaymentChip paymentStatus={booking.paymentStatus} />
                </div>
                
                {/* Room Name */}
                <h2 className="text-2xl sm:text-3xl font-cormorant font-bold leading-tight mb-1 truncate">
                  {booking.roomName}
                </h2>
                
                {/* Booking Info - Compact */}
                <p className="text-[#C9A45C] text-xs font-mono truncate">
                  Booking ID: {booking.id.slice(0, 8).toUpperCase()} • Invoice: {invoiceNumberFromBooking(booking)}
                </p>
              </div>
            </div>

            {/* Center: Quick Actions */}
            <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
              <a
                href={`https://wa.me/263777123456?text=Hi, I have a question about booking ${booking.id.slice(0, 8).toUpperCase()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#20BD5A] text-white transition-all shadow-lg text-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="font-medium">WhatsApp</span>
              </a>
              <a
                href="tel:+263777123456"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all border border-white/20 text-sm"
              >
                <PhoneCall className="w-4 h-4" />
                <span className="font-medium">Call</span>
              </a>
              <button
                onClick={() => onDownloadInvoice(booking)}
                disabled={loading}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all border border-white/20 disabled:opacity-50 text-sm"
              >
                <Download className="w-4 h-4" />
                <span className="font-medium">Invoice</span>
              </button>
            </div>
            
            {/* Right: Close Button */}
            <button
              onClick={onClose}
              className="hover:bg-white/20 p-2 rounded-xl transition-all border border-white/10 backdrop-blur-sm flex-shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Quick Actions - Below on small screens */}
          <div className="flex lg:hidden items-center gap-2 mt-3 pt-3 border-t border-white/10">
            <a
              href={`https://wa.me/263777123456?text=Hi, I have a question about booking ${booking.id.slice(0, 8).toUpperCase()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#25D366] hover:bg-[#20BD5A] text-white transition-all shadow-lg text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="font-medium">WhatsApp</span>
            </a>
            <a
              href="tel:+263777123456"
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all border border-white/20 text-sm"
            >
              <PhoneCall className="w-4 h-4" />
              <span className="font-medium">Call</span>
            </a>
            <button
              onClick={() => onDownloadInvoice(booking)}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-all border border-white/20 disabled:opacity-50 text-sm"
            >
              <Download className="w-4 h-4" />
              <span className="font-medium">Invoice</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('details')}
              className={`px-4 py-3 font-medium transition-all relative text-sm ${
                activeTab === 'details'
                  ? 'text-[#0E2F2B] border-b-2 border-[#C9A45C]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Booking Details
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`px-4 py-3 font-medium transition-all relative text-sm ${
                activeTab === 'messages'
                  ? 'text-[#0E2F2B] border-b-2 border-[#C9A45C]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                Messages
                {messages.length > 0 && (
                  <span className="bg-[#C9A45C] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {messages.length}
                  </span>
                )}
              </div>
            </button>
            <button
              onClick={() => setActiveTab('addons')}
              className={`px-4 py-3 font-medium transition-all relative text-sm ${
                activeTab === 'addons'
                  ? 'text-[#0E2F2B] border-b-2 border-[#C9A45C]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center gap-2">
                Add-ons & Extras
                {Object.keys(selectedAddOns).length > 0 && (
                  <span className="bg-emerald-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                    {Object.keys(selectedAddOns).length}
                  </span>
                )}
              </div>
            </button>
            <button
              onClick={() => setActiveTab('checkin')}
              className={`px-4 py-3 font-medium transition-all relative text-sm ${
                activeTab === 'checkin'
                  ? 'text-[#0E2F2B] border-b-2 border-[#C9A45C]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Check-in Details
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'details' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Left Column */}
              <div className="lg:col-span-2 space-y-6">
                {/* Stay Details */}
                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                  <h3 className="text-xl font-cormorant font-semibold text-[#0E2F2B] mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#C9A45C]" />
                    Stay Details
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-4">
                      <p className="text-xs text-[#7A7A7A] uppercase tracking-wider mb-1">Check-in</p>
                      <p className="font-bold text-[#0E2F2B] text-2xl mb-1">{formatDate(booking.checkIn)}</p>
                      <p className="text-xs text-[#7A7A7A]">After 2:00 PM</p>
                    </div>
                    <div className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-xl p-4">
                      <p className="text-xs text-[#7A7A7A] uppercase tracking-wider mb-1">Check-out</p>
                      <p className="font-bold text-[#0E2F2B] text-2xl mb-1">{formatDate(booking.checkOut)}</p>
                      <p className="text-xs text-[#7A7A7A]">Before 11:00 AM</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-3 bg-gradient-to-r from-[#FAF8F4] to-white rounded-lg p-3">
                      <div className="w-10 h-10 rounded-lg bg-[#C9A45C]/10 flex items-center justify-center">
                        <Users className="w-5 h-5 text-[#C9A45C]" />
                      </div>
                      <div>
                        <p className="text-xs text-[#7A7A7A]">Guests</p>
                        <p className="font-semibold text-[#0E2F2B]">{booking.guests} {booking.guests === 1 ? 'Guest' : 'Guests'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 bg-gradient-to-r from-[#FAF8F4] to-white rounded-lg p-3">
                      <div className="w-10 h-10 rounded-lg bg-[#C9A45C]/10 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-[#C9A45C]" />
                      </div>
                      <div>
                        <p className="text-xs text-[#7A7A7A]">Duration</p>
                        <p className="font-semibold text-[#0E2F2B]">{booking.nights} {booking.nights === 1 ? 'Night' : 'Nights'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Guest Information */}
                <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                  <h3 className="text-xl font-cormorant font-semibold text-[#0E2F2B] mb-4 flex items-center gap-2">
                    <Mail className="w-5 h-5 text-[#C9A45C]" />
                    Guest Information
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <Mail className="w-4 h-4 text-[#C9A45C]" />
                      <span className="text-[#2A2A2A]">{booking.guestEmail}</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <Phone className="w-4 h-4 text-[#C9A45C]" />
                      <span className="text-[#2A2A2A]">{booking.guestPhone || '—'}</span>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <MapPin className="w-4 h-4 text-[#C9A45C]" />
                      <span className="text-[#2A2A2A]">{booking.guestCountry || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Special Requests */}
                {booking.specialRequests && (
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200">
                    <h3 className="text-xl font-cormorant font-semibold text-[#0E2F2B] mb-3 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-600" />
                      Special Requests
                    </h3>
                    <p className="text-[#2A2A2A] leading-relaxed">{booking.specialRequests}</p>
                  </div>
                )}

                {/* Cancellation Policy */}
                {booking.status !== 'cancelled' && isUpcoming(booking.checkIn) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-blue-600 mt-1" />
                      <div>
                        <h4 className="font-semibold text-blue-900 mb-1">Cancellation Policy</h4>
                        {canCancel48h(booking.checkIn) ? (
                          <p className="text-sm text-blue-800">
                            Free cancellation until <span className="font-semibold">{cancelByText(booking.checkIn)}</span>
                          </p>
                        ) : (
                          <p className="text-sm text-amber-700 flex items-center gap-1">
                            <AlertTriangle className="w-4 h-4" />
                            Cancellation window closed. Contact us for assistance.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column - Pricing & Actions */}
              <div className="space-y-6">
                {/* Pricing Card */}
                <div className="bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-2xl p-6 text-white shadow-2xl">
                  <h3 className="text-lg font-cormorant font-semibold mb-4 text-[#C9A45C]">Booking Summary</h3>
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/70">Room Rate ({booking.nights} nights)</span>
                      <span className="font-semibold">${booking.totalAmount.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-white/20 pt-3">
                      <div className="flex justify-between text-xl font-bold">
                        <span>Total</span>
                        <span className="text-[#C9A45C]">${booking.totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {booking.status !== 'cancelled' && isUpcoming(booking.checkIn) && (
                    <button
                      onClick={() => onCancel(booking)}
                      disabled={!canCancel48h(booking.checkIn)}
                      className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      title={!canCancel48h(booking.checkIn) ? `Cancelable until ${cancelByText(booking.checkIn)}` : 'Cancel booking'}
                    >
                      <Trash2 className="w-4 h-4" />
                      Cancel Booking
                    </button>
                  )}
                </div>

                {/* Quick Actions Card */}
                <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100">
                  <h3 className="text-lg font-semibold text-[#0E2F2B] mb-4">Quick Actions</h3>
                  <div className="space-y-2">
                    {/* Add to Calendar */}
                    <button
                      onClick={addToGoogleCalendar}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <CalendarPlus className="w-5 h-5" />
                        <span className="font-medium">Add to Google Calendar</span>
                      </div>
                    </button>

                    {/* Download iCal */}
                    <button
                      onClick={downloadICalendar}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <Download className="w-5 h-5" />
                        <span className="font-medium">Download iCal File</span>
                      </div>
                    </button>

                    {/* Share Booking */}
                    <button
                      onClick={shareBooking}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white rounded-xl hover:shadow-lg transition-all group relative"
                    >
                      <div className="flex items-center gap-3">
                        <Share2 className="w-5 h-5" />
                        <span className="font-medium">Share Booking</span>
                      </div>
                      {showShareSuccess && (
                        <span className="absolute -top-2 -right-2 bg-emerald-500 text-white text-xs px-2 py-1 rounded-full animate-bounce">
                          Copied!
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Weather Forecast Widget */}
                {weatherForecast && isUpcoming(booking.checkIn) && (
                  <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-2xl p-5 border border-sky-200 shadow-lg">
                    <h3 className="text-lg font-semibold text-[#0E2F2B] mb-1 flex items-center gap-2">
                      <Sun className="w-5 h-5 text-amber-500" />
                      Weather in Harare
                    </h3>
                    <p className="text-xs text-gray-600 mb-4">7-day forecast for your stay</p>
                    
                    <div className="grid grid-cols-7 gap-1">
                      {weatherForecast.map((day, idx) => {
                        const WeatherIcon = day.icon;
                        return (
                          <div key={idx} className="bg-white rounded-lg p-2 text-center shadow-sm">
                            <p className="text-xs font-medium text-gray-600 mb-1">{day.day}</p>
                            <WeatherIcon className="w-6 h-6 mx-auto text-amber-500 mb-1" />
                            <p className="text-sm font-bold text-[#0E2F2B]">{day.high}°</p>
                            <p className="text-xs text-gray-500">{day.low}°</p>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-xs text-center text-gray-500 mt-3">Perfect weather for your stay! ☀️</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
                {/* Messages Header */}
                <div className="bg-gradient-to-r from-[#0E2F2B] to-[#1a4a43] text-white p-6">
                  <h3 className="text-2xl font-cormorant font-semibold mb-1">Message Front Desk</h3>
                  <p className="text-[#C9A45C] text-sm">Get instant support from Villa Prince team</p>
                </div>

                {/* Messages Area */}
                <div className="p-6 space-y-4 min-h-[400px] max-h-[500px] overflow-y-auto bg-gray-50">
                  {messages.length === 0 ? (
                    <div className="text-center py-12">
                      <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">No messages yet. Start a conversation!</p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender === 'guest' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                            msg.sender === 'guest'
                              ? 'bg-[#0E2F2B] text-white'
                              : 'bg-white border border-gray-200 text-gray-800'
                          }`}
                        >
                          <p className="text-sm">{msg.text}</p>
                          <p className="text-xs opacity-60 mt-1">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Message Input */}
                <div className="p-6 bg-white border-t border-gray-200">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !sendingMessage && sendMessage()}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                      disabled={sendingMessage}
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!messageText.trim() || sendingMessage}
                      className="bg-[#0E2F2B] hover:bg-[#1a4a43] text-white px-6 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'addons' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-2xl font-cormorant font-semibold text-[#0E2F2B] mb-2">Enhance Your Stay</h3>
                <p className="text-gray-600 mb-6">Add extra services to make your experience unforgettable</p>

                <div className="space-y-4">
                  {addOnsAvailable.map((addon) => {
                    const qty = selectedAddOns[addon.id] || 0;
                    return (
                      <div
                        key={addon.id}
                        className="flex items-start gap-4 p-5 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all"
                      >
                        <div className="text-4xl flex-shrink-0 mt-1">{addon.icon}</div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-[#0E2F2B] text-lg">{addon.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{addon.description}</p>
                          <p className="text-xl font-bold text-[#C9A45C] mt-2">${addon.price}</p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <button
                            onClick={() => updateAddOn(addon.id, -1)}
                            disabled={qty === 0}
                            className="w-9 h-9 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-10 text-center font-semibold text-lg">{qty}</span>
                          <button
                            onClick={() => updateAddOn(addon.id, 1)}
                            className="w-9 h-9 rounded-lg bg-[#0E2F2B] hover:bg-[#1a4a43] text-white flex items-center justify-center transition-all"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add-ons Summary */}
                {Object.keys(selectedAddOns).length > 0 && (
                  <div className="mt-6 p-6 bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-2xl text-white">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-lg font-semibold">Selected Add-ons</h4>
                      <div className="text-2xl font-bold text-[#C9A45C]">${totalAddOns.toFixed(2)}</div>
                    </div>
                    <button className="w-full bg-[#C9A45C] hover:bg-[#B8934D] text-white py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Request Add-ons
                    </button>
                    <p className="text-xs text-white/60 text-center mt-2">
                      Our team will confirm availability and add these to your booking
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'checkin' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-2xl font-cormorant font-semibold text-[#0E2F2B] mb-2">Check-in Details</h3>
                <p className="text-gray-600 mb-6">Prepare for your stay with these details</p>

                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all p-5">
                    <h4 className="font-semibold text-[#0E2F2B] text-lg">Estimated Arrival Time</h4>
                    <input
                      type="time"
                      value={checkInForm.estimatedArrival}
                      onChange={(e) => setCheckInForm({ ...checkInForm, estimatedArrival: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    />
                  </div>
                  <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all p-5">
                    <h4 className="font-semibold text-[#0E2F2B] text-lg">Flight Number</h4>
                    <input
                      type="text"
                      value={checkInForm.flightNumber}
                      onChange={(e) => setCheckInForm({ ...checkInForm, flightNumber: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    />
                  </div>
                  <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all p-5">
                    <h4 className="font-semibold text-[#0E2F2B] text-lg">Dietary Restrictions</h4>
                    <input
                      type="text"
                      value={checkInForm.dietaryRestrictions}
                      onChange={(e) => setCheckInForm({ ...checkInForm, dietaryRestrictions: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    />
                  </div>
                  <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all p-5">
                    <h4 className="font-semibold text-[#0E2F2B] text-lg">Room Preferences</h4>
                    <input
                      type="text"
                      value={checkInForm.roomPreferences}
                      onChange={(e) => setCheckInForm({ ...checkInForm, roomPreferences: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    />
                  </div>
                  <div className="bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-200 hover:border-[#C9A45C] transition-all p-5">
                    <h4 className="font-semibold text-[#0E2F2B] text-lg">Special Occasion</h4>
                    <input
                      type="text"
                      value={checkInForm.specialOccasion}
                      onChange={(e) => setCheckInForm({ ...checkInForm, specialOccasion: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C9A45C] focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Add-ons Summary */}
                {Object.keys(selectedAddOns).length > 0 && (
                  <div className="mt-6 p-6 bg-gradient-to-br from-[#0E2F2B] to-[#1a4a43] rounded-2xl text-white">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-lg font-semibold">Selected Add-ons</h4>
                      <div className="text-2xl font-bold text-[#C9A45C]">${totalAddOns.toFixed(2)}</div>
                    </div>
                    <button className="w-full bg-[#C9A45C] hover:bg-[#B8934D] text-white py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Request Add-ons
                    </button>
                    <p className="text-xs text-white/60 text-center mt-2">
                      Our team will confirm availability and add these to your booking
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}