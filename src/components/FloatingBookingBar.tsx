import { useState, useEffect } from 'react';
import { Calendar, Users, Search, CheckCircle2 } from 'lucide-react';

interface FloatingBookingBarProps {
  onBookNow: () => void;
  isMenuOpen?: boolean; // ✅ NEW: Track if mobile menu is open
}

export function FloatingBookingBar({ onBookNow, isMenuOpen = false }: FloatingBookingBarProps) {
  const [opacity, setOpacity] = useState(0);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');
  const [roomType, setRoomType] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      if (scrollY > 700) {
        setOpacity(1);
      } else if (scrollY > 600) {
        setOpacity((scrollY - 600) / 100);
      } else {
        setOpacity(0);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleQuickBook = () => {
    // Scroll to rooms section for quick browsing
    const roomsSection = document.getElementById('rooms');
    if (roomsSection) {
      roomsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Calculate nights
  const calculateNights = () => {
    if (!checkIn || !checkOut) return 0;
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const diffTime = Math.abs(checkOutDate.getTime() - checkInDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const nights = calculateNights();

  // ✅ FIX: Hide when mobile menu is open
  if (isMenuOpen) {
    return null;
  }

  return (
    <div
      style={{ opacity, transform: `translateY(${(1 - opacity) * 100}px)` }}
      className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] shadow-[0_-10px_40px_rgba(0,0,0,0.3)] border-t border-[var(--gold)]/30 transition-all duration-300"
    >
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex flex-col md:flex-row items-center gap-4">
          {/* Quick Inputs */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3 w-full">
            {/* Check-in */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gold)] pointer-events-none z-10" />
              <input
                type="date"
                value={checkIn}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-white/10 backdrop-blur-sm border border-white/30 text-white placeholder-white/60 focus:border-[var(--gold)] focus:bg-white/20 focus:outline-none transition-all text-sm rounded-lg cursor-pointer hover:bg-white/15"
                style={{ colorScheme: 'dark' }}
              />
            </div>

            {/* Check-out */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gold)] pointer-events-none z-10" />
              <input
                type="date"
                value={checkOut}
                min={checkIn || new Date().toISOString().split('T')[0]}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-white/10 backdrop-blur-sm border border-white/30 text-white placeholder-white/60 focus:border-[var(--gold)] focus:bg-white/20 focus:outline-none transition-all text-sm rounded-lg cursor-pointer hover:bg-white/15"
                style={{ colorScheme: 'dark' }}
              />
            </div>

            {/* Guests */}
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--gold)] pointer-events-none z-10" />
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 bg-white/10 backdrop-blur-sm border border-white/30 text-white focus:border-[var(--gold)] focus:bg-white/20 focus:outline-none transition-all text-sm appearance-none rounded-lg cursor-pointer hover:bg-white/15 [&>option]:bg-[var(--charcoal)] [&>option]:text-white"
              >
                <option value="1">1 Guest</option>
                <option value="2">2 Guests</option>
                <option value="3">3 Guests</option>
                <option value="4">4+ Guests</option>
              </select>
            </div>

            {/* Room Type */}
            <div className="relative">
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3 py-2.5 bg-white/10 backdrop-blur-sm border border-white/30 text-white focus:border-[var(--gold)] focus:bg-white/20 focus:outline-none transition-all text-sm appearance-none rounded-lg cursor-pointer hover:bg-white/15 [&>option]:bg-[var(--charcoal)] [&>option]:text-white"
              >
                <option value="">Room Type</option>
                <option value="nancy">Nancy Wing</option>
                <option value="nicole">Nicole Wing</option>
                <option value="natalie">Natalie Wing</option>
                <option value="noreen">Noreen Wing</option>
              </select>
            </div>
          </div>

          {/* Nights Display & CTA */}
          <div className="flex items-center gap-3">
            {nights > 0 && (
              <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-[var(--gold)]/20 border border-[var(--gold)]/30 rounded-lg backdrop-blur-sm">
                <CheckCircle2 className="w-4 h-4 text-[var(--gold)]" />
                <span className="text-white font-semibold text-sm">
                  {nights} {nights === 1 ? 'Night' : 'Nights'}
                </span>
              </div>
            )}

            <button
              onClick={onBookNow}
              className="px-8 py-2.5 bg-gradient-to-r from-[var(--gold)] to-[#B8934D] hover:from-[#B8934D] hover:to-[var(--gold)] text-white font-semibold transition-all duration-300 whitespace-nowrap flex items-center gap-2 rounded-xl shadow-lg hover:shadow-xl hover:scale-105"
            >
              <Search className="w-4 h-4" />
              Search Rooms
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}