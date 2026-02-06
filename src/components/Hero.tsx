import * as React from 'react';
import { useState } from 'react'; // ✅ FIGMA-SAFE: Direct import
import { Calendar, Users, Search } from 'lucide-react';
import heroImage from 'figma:asset/7348638ffe3f2e729d9793ef39021404de547605.png';
// Removed TrustSignals import - component was deleted

interface HeroProps {
  onBookNow: (prefilledData?: { checkIn: string; checkOut: string; guests: string }) => void;
}

export function Hero({ onBookNow }: HeroProps) {
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('2');

  // Calculate minimum dates
  const today = new Date().toISOString().split('T')[0];
  const minCheckOut = checkIn 
    ? new Date(new Date(checkIn).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    : today;

  const handleSearch = () => {
    if (checkIn && checkOut && new Date(checkOut) > new Date(checkIn)) {
      onBookNow({ checkIn, checkOut, guests });
    }
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pb-20">
      {/* Background Image with Parallax */}
      <div
        className="absolute inset-0"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('${heroImage}')`,
          }}
        />
        {/* Deep emerald gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0E2F2B]/60 via-[#0A2420]/40 to-[#0E2F2B]/80" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 text-center pt-52 md:pt-60">
        <div>
          <h1 className="text-white text-5xl md:text-7xl font-serif mb-6 leading-tight">
            Welcome to <span className="text-[#C9A45C]">Villa Prince</span>
          </h1>
          <p className="text-white/90 text-lg md:text-xl mb-12 max-w-2xl mx-auto">
            A family-owned bed & breakfast in Harare, where comfort meets genuine hospitality
          </p>
        </div>

        {/* Booking Form */}
        <div
          className="max-w-4xl mx-auto bg-[var(--teal)] p-8 shadow-luxury-lg rounded-[6px] border border-[var(--gold)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Check In */}
            <div className="text-left">
              <label className="block text-white/80 text-sm mb-2 uppercase tracking-wider">Check In</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none z-10" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  min={today}
                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 text-white placeholder-white/40 focus:border-[var(--gold)] focus:outline-none transition-all backdrop-blur-sm rounded-[6px]"
                />
              </div>
            </div>

            {/* Check Out */}
            <div className="text-left">
              <label className="block text-white/80 text-sm mb-2 uppercase tracking-wider">Check Out</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none z-10" />
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  min={minCheckOut}
                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 text-white placeholder-white/40 focus:border-[var(--gold)] focus:outline-none transition-all backdrop-blur-sm rounded-[6px]"
                />
              </div>
            </div>

            {/* Guests */}
            <div className="text-left">
              <label className="block text-white/80 text-sm mb-2 uppercase tracking-wider">Guests</label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none z-10" />
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/20 text-white focus:border-[var(--gold)] focus:outline-none transition-all backdrop-blur-sm appearance-none [&>option]:bg-[var(--charcoal)] [&>option]:text-white rounded-[6px]"
                >
                  <option value="1">1 Guest</option>
                  <option value="2">2 Guests</option>
                  <option value="3">3 Guests</option>
                  <option value="4">4+ Guests</option>
                </select>
              </div>
            </div>

            {/* Search Button */}
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                className="w-full px-6 py-3 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] hover:from-[#12393A] hover:to-[#0E2F2B] text-white font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg btn-luxury rounded-[10px] hover:scale-105 border border-[#C9A45C]/30"
              >
                <Search className="w-5 h-5" />
                Search
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}