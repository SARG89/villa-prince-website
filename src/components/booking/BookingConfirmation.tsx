import { useState, useEffect } from 'react';
import { Check, Calendar, Users, MapPin, Mail, Phone, Download, Share2, Sparkles, Shield, Clock, Home, MessageCircle } from 'lucide-react';
// Removed motion to fix CSP issue
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface BookingConfirmationProps {
  bookingId: string;
  onBackHome: () => void;
}

// Confetti Component
function Confetti() {
  const confettiPieces = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    size: 8 + Math.random() * 8,
    color: ['#C9A45C', '#0E2F2B', '#FAF8F4', '#F0E68C', '#FFD700'][Math.floor(Math.random() * 5)],
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {confettiPieces.map((piece) => (
        <div
          key={piece.id}
          style={{
            position: 'absolute',
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '0%',
            animation: `confetti ${piece.duration}s ${piece.delay}s ease-in forwards`,
          }}
        />
      ))}
    </div>
  );
}

export function BookingConfirmation({ bookingId, onBackHome }: BookingConfirmationProps) {
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const fetchBooking = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/booking/${bookingId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();
      if (data.booking) {
        setBooking(data.booking);
      }
    } catch (err) {
      console.error('Error fetching booking:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#C9A45C] border-t-transparent mx-auto mb-4"></div>
          <p className="text-[#7A7A7A]">Loading your booking...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-cormorant text-[#2A2A2A] mb-4">Booking Not Found</h2>
          <button
            onClick={onBackHome}
            className="text-[#C9A45C] hover:underline"
          >
            Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF8F4] via-[#FFFFFF] to-[#F5F2ED] py-6 sm:py-12 px-4 sm:px-6 relative overflow-hidden">
      {/* Confetti Animation */}
      <Confetti />
      
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-64 sm:w-96 h-64 sm:h-96 bg-[#C9A45C]/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-64 sm:w-96 h-64 sm:h-96 bg-[#0E2F2B]/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      
      <div className="max-w-4xl mx-auto relative z-10">
        {/* Premium Success Animation */}
        <div
          className="text-center mb-8 sm:mb-12"
        >
          <div className="relative inline-block mb-4 sm:mb-6">
            {/* Pulsing rings */}
            <div
              className="absolute inset-0 bg-green-400 rounded-full blur-xl"
              style={{
                animation: 'pulse 2s infinite',
              }}
            />
            <div
              className="absolute inset-0 bg-[#C9A45C] rounded-full blur-xl"
              style={{
                animation: 'pulse 2s infinite 0.5s',
              }}
            />
            
            {/* Success Icon - Smaller on mobile */}
            <div className="relative bg-gradient-to-br from-green-400 to-green-600 rounded-full p-6 sm:p-8 shadow-2xl">
              <Check className="w-16 h-16 sm:w-20 sm:h-20 text-white" strokeWidth={2.5} />
            </div>
            
            {/* Sparkle effects */}
            <div
              className="absolute -top-2 -right-2"
              style={{
                animation: 'rotate 3s infinite linear',
              }}
            >
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-[#C9A45C]" />
            </div>
          </div>
          
          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-cormorant font-bold text-[#0E2F2B] mb-3 tracking-tight px-4"
          >
            Reservation Confirmed!
          </h1>
          <p
            className="text-lg sm:text-xl text-[#7A7A7A] max-w-2xl mx-auto mb-2 px-4"
          >
            Welcome to Villa Prince, {booking.guestName.split(' ')[0]}! Your luxurious escape awaits.
          </p>
          <p
            className="text-sm text-[#7A7A7A] px-4"
          >
            Booking confirmation sent to <span className="font-semibold text-[#C9A45C] break-all">{booking.guestEmail}</span>
          </p>
        </div>

        {/* Main Booking Card - Enhanced Premium Design */}
        <div
          className="bg-white rounded-3xl shadow-luxury-lg overflow-hidden mb-8 border border-gray-100"
        >
          {/* Gradient Header */}
          <div className="bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] text-white p-8 relative overflow-hidden">
            {/* Decorative pattern overlay */}
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: 'radial-gradient(circle, #C9A45C 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }} />
            
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-[#C9A45C]/20 flex items-center justify-center backdrop-blur-sm border border-[#C9A45C]/30">
                    <Shield className="w-6 h-6 text-[#C9A45C]" />
                  </div>
                  <div>
                    <p className="text-white/60 text-xs uppercase tracking-wider font-medium">Booking Reference</p>
                    <p className="text-2xl font-mono font-bold tracking-wide">{booking.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                </div>
                <h2 className="text-3xl font-cormorant font-light text-white/95 mb-1">{booking.roomName}</h2>
                <p className="text-[#C9A45C]/80 text-sm">Villa Prince • Harare, Zimbabwe</p>
              </div>
              <div className="text-left md:text-right">
                <p className="text-white/60 text-sm uppercase tracking-wider font-medium mb-2">Total Amount</p>
                <p className="text-5xl font-cormorant font-bold text-[#C9A45C]">${booking.totalAmount}</p>
                <p className="text-white/60 text-sm mt-1">Payment at property</p>
              </div>
            </div>
          </div>

          {/* Room Info */}
          <div className="p-6 border-b">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#C9A45C] mt-1" />
                <div>
                  <p className="text-sm text-[#7A7A7A]">Check-in</p>
                  <p className="font-medium text-[#2A2A2A]">{formatDate(booking.checkIn)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#C9A45C] mt-1" />
                <div>
                  <p className="text-sm text-[#7A7A7A]">Check-out</p>
                  <p className="font-medium text-[#2A2A2A]">{formatDate(booking.checkOut)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-[#C9A45C] mt-1" />
                <div>
                  <p className="text-sm text-[#7A7A7A]">Guests</p>
                  <p className="font-medium text-[#2A2A2A]">{booking.guests} {booking.guests === 1 ? 'Guest' : 'Guests'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C9A45C] mt-1" />
                <div>
                  <p className="text-sm text-[#7A7A7A]">Duration</p>
                  <p className="font-medium text-[#2A2A2A]">{booking.nights} {booking.nights === 1 ? 'Night' : 'Nights'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Guest Info */}
          <div className="p-6 border-b">
            <h3 className="font-semibold text-[#2A2A2A] mb-4">Guest Information</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#C9A45C]" />
                <span className="text-[#2A2A2A]">{booking.guestEmail}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#C9A45C]" />
                <span className="text-[#2A2A2A]">{booking.guestPhone}</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#C9A45C]" />
                <span className="text-[#2A2A2A]">{booking.guestCountry}</span>
              </div>
            </div>
          </div>

          {/* Add-ons */}
          {booking.addOns && Object.keys(booking.addOns).length > 0 && (
            <div className="p-6 border-b">
              <h3 className="font-semibold text-[#2A2A2A] mb-4">Selected Services</h3>
              <div className="space-y-2">
                {Object.entries(booking.addOns).map(([id, qty]: [string, any]) => (
                  <div key={id} className="flex justify-between text-sm">
                    <span className="text-[#7A7A7A] capitalize">{id.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span className="text-[#2A2A2A]">Qty: {qty}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Special Requests */}
          {booking.specialRequests && (
            <div className="p-6 border-b">
              <h3 className="font-semibold text-[#2A2A2A] mb-2">Special Requests</h3>
              <p className="text-[#7A7A7A] text-sm">{booking.specialRequests}</p>
            </div>
          )}

          {/* Important Info */}
          <div className="p-6 bg-[#FAF8F4]">
            <h3 className="font-semibold text-[#2A2A2A] mb-3">Important Information</h3>
            <ul className="space-y-2 text-sm text-[#2A2A2A]">
              <li className="flex items-start gap-2">
                <span className="text-[#C9A45C] mt-1">•</span>
                <span>A confirmation email has been sent to {booking.guestEmail}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#C9A45C] mt-1">•</span>
                <span>Check-in time: 2:00 PM | Check-out time: 11:00 AM</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#C9A45C] mt-1">•</span>
                <span>Payment will be collected at the property</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#C9A45C] mt-1">•</span>
                <span>Free cancellation up to 24 hours before check-in</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#C9A45C] mt-1">•</span>
                <span>Please bring a valid ID for check-in</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
        >
          <button
            onClick={() => window.print()}
            className="group relative overflow-hidden border-2 border-[#C9A45C] text-[#C9A45C] py-4 px-6 rounded-xl hover:border-[#B8934D] transition-all flex items-center justify-center gap-2 font-medium"
          >
            <div className="absolute inset-0 bg-[#C9A45C] translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            <Download className="w-5 h-5 relative z-10 group-hover:text-white transition-colors" />
            <span className="relative z-10 group-hover:text-white transition-colors">Save as PDF</span>
          </button>
          
          <button
            onClick={() => {
              const shareText = `I just booked ${booking.roomName} at Villa Prince! 🏨✨`;
              if (navigator.share) {
                navigator.share({ title: 'Villa Prince Booking', text: shareText });
              } else {
                navigator.clipboard.writeText(shareText);
                alert('Booking details copied to clipboard!');
              }
            }}
            className="group relative overflow-hidden border-2 border-gray-300 text-[#2A2A2A] py-4 px-6 rounded-xl hover:border-[#C9A45C] transition-all flex items-center justify-center gap-2 font-medium"
          >
            <Share2 className="w-5 h-5 group-hover:text-[#C9A45C] transition-colors" />
            <span className="group-hover:text-[#C9A45C] transition-colors">Share</span>
          </button>
          
          <button
            onClick={onBackHome}
            className="group relative overflow-hidden bg-gradient-to-r from-[#0E2F2B] to-[#1a4a43] text-white py-4 px-6 rounded-xl hover:shadow-xl transition-all flex items-center justify-center gap-2 font-medium"
          >
            <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
            <Home className="w-5 h-5 relative z-10" />
            <span className="relative z-10">Home</span>
          </button>
        </div>

        {/* What's Next Section - Premium Addition */}
        <div
          className="bg-white rounded-3xl shadow-lg overflow-hidden mb-8 border border-gray-100"
        >
          <div className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-[#C9A45C]/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-[#C9A45C]" />
              </div>
              <h3 className="text-2xl font-cormorant font-semibold text-[#0E2F2B]">What Happens Next?</h3>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              {/* Step 1 */}
              <div className="relative">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#2A2A2A] mb-2">Confirmation Email</h4>
                    <p className="text-sm text-[#7A7A7A] leading-relaxed">
                      Check your inbox for a detailed confirmation with all booking information and directions.
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="relative">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#2A2A2A] mb-2">Pre-Arrival Reminder</h4>
                    <p className="text-sm text-[#7A7A7A] leading-relaxed">
                      We'll send you a reminder 24 hours before check-in with helpful arrival information.
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="relative">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white flex items-center justify-center font-bold text-sm">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#2A2A2A] mb-2">Arrive & Enjoy</h4>
                    <p className="text-sm text-[#7A7A7A] leading-relaxed">
                      Check in at 2:00 PM and start your luxurious Villa Prince experience!
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Tips */}
            <div className="mt-8 pt-6 border-t border-gray-100">
              <h4 className="font-semibold text-[#2A2A2A] mb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C9A45C]" />
                Quick Tips for Your Stay
              </h4>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-[#C9A45C] mt-0.5">✓</span>
                  <span className="text-[#7A7A7A]">Airport transfers available - book in advance</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#C9A45C] mt-0.5">✓</span>
                  <span className="text-[#7A7A7A]">Free WiFi throughout the property</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#C9A45C] mt-0.5">✓</span>
                  <span className="text-[#7A7A7A]">Complimentary parking for all guests</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[#C9A45C] mt-0.5">✓</span>
                  <span className="text-[#7A7A7A]">24/7 concierge service available</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Contact - Enhanced */}
        <div
          className="text-center bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100"
        >
          <MessageCircle className="w-8 h-8 text-green-600 mx-auto mb-3" />
          <p className="text-[#2A2A2A] font-medium mb-2">Questions about your booking?</p>
          <p className="text-[#7A7A7A] text-sm mb-4">Our team is here to help 24/7</p>
          <a
            href="https://wa.me/263123456789"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-medium transition-all shadow-lg hover:shadow-xl"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}