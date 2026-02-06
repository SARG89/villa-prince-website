import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import

import { X, Calendar, Users, Building2, ArrowRight, MapPin, CheckCircle, CheckCircle2, TrendingDown, Utensils, Plane, PartyPopper, Luggage, ShoppingBag, DollarSign, AlertCircle, Loader2 } from 'lucide-react';
import { tenantFetchJsonPublic } from '../utils/tenantApi';
import { individualRooms } from '../utils/individualRoomsData';

interface BookingWidgetProps {
  open: boolean;
  onClose: () => void;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: string;
  initialAddOns?: {
    breakfast?: boolean;
    shuttle?: boolean;
    bbq?: boolean;
    laundry?: boolean;
    grocery?: boolean;
  };
  onBookingCreated?: (bookingId: string, room: any) => void; // ✅ NEW: Callback when booking is created
}

export function BookingWidget({ open, onClose, initialCheckIn, initialCheckOut, initialGuests, initialAddOns, onBookingCreated }: BookingWidgetProps) {
  const [formData, setFormData] = useState({
    checkIn: initialCheckIn || '',
    checkOut: initialCheckOut || '',
    guests: initialGuests || '2',
    roomType: 'nancy',
    fullBreakfast: initialAddOns?.breakfast || false,
    airportShuttle: initialAddOns?.shuttle || false,
    bbqSetup: initialAddOns?.bbq || false,
    laundry: initialAddOns?.laundry || false,
    grocery: initialAddOns?.grocery || false,
  });

  // ✅ NEW: Guest info state
  const [guestInfo, setGuestInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
    specialRequests: '',
  });

  // ✅ NEW: Loading/error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ✅ NEW: Ref to the scrollable container
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  // ✅ UPDATE FORM DATA WHEN HERO DATES ARE PASSED IN
  useEffect(() => {
    if (initialCheckIn) {
      setFormData(prev => ({ ...prev, checkIn: initialCheckIn }));
    }
    if (initialCheckOut) {
      setFormData(prev => ({ ...prev, checkOut: initialCheckOut }));
    }
    if (initialGuests) {
      setFormData(prev => ({ ...prev, guests: initialGuests }));
    }
    // ✅ NEW: Update add-ons when passed from calculator
    if (initialAddOns) {
      setFormData(prev => ({ 
        ...prev, 
        fullBreakfast: initialAddOns.breakfast || false,
        airportShuttle: initialAddOns.shuttle || false,
        bbqSetup: initialAddOns.bbq || false,
        laundry: initialAddOns.laundry || false,
        grocery: initialAddOns.grocery || false,
      }));
    }
  }, [initialCheckIn, initialCheckOut, initialGuests, initialAddOns]);

  // ✅ NEW: Scroll to top when widget opens
  useEffect(() => {
    if (open && scrollContainerRef.current) {
      // Small delay to ensure render is complete
      setTimeout(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    }
  }, [open]);

  // Room prices per night
  const roomPrices: { [key: string]: number } = {
    nancy: 32,
    nicole: 36,
    natalie: 34,
    noreen: 45,
  };

  // Simulated availability (in real app, this would come from backend)
  const roomAvailability: { [key: string]: number } = {
    nancy: 2,
    nicole: 1,
    natalie: 3,
    noreen: 2,
  };

  // Calculate number of nights
  const calculateNights = () => {
    if (!formData.checkIn || !formData.checkOut) return 0;
    const checkIn = new Date(formData.checkIn);
    const checkOut = new Date(formData.checkOut);
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Calculate total price
  const calculateTotal = () => {
    const nights = calculateNights();
    const roomPrice = roomPrices[formData.roomType] || 0;
    const roomTotal = nights * roomPrice;
    const numGuests = parseInt(formData.guests) || 2;
    const breakfastPrice = formData.fullBreakfast ? (8 * numGuests * nights) : 0;
    const shuttlePrice = formData.airportShuttle ? 20 : 0;
    const bbqPrice = formData.bbqSetup ? 30 : 0;
    const laundryPrice = formData.laundry ? 15 : 0;
    const groceryPrice = formData.grocery ? 25 : 0;
    return {
      nights,
      roomPrice,
      roomTotal,
      numGuests,
      breakfastPrice,
      shuttlePrice,
      bbqPrice,
      laundryPrice,
      groceryPrice,
      total: roomTotal + breakfastPrice + shuttlePrice + bbqPrice + laundryPrice + groceryPrice,
    };
  };

  const pricing = calculateTotal();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setLoading(true);
    setError('');
    
    console.log('🎯 Booking form submitted:', formData, guestInfo);
    
    // ✅ Validate form data
    if (!formData.checkIn || !formData.checkOut) {
      setError('Please select check-in and check-out dates');
      setLoading(false);
      return;
    }
    
    if (!guestInfo.fullName || !guestInfo.email || !guestInfo.phone) {
      setError('Please fill in all guest information fields');
      setLoading(false);
      return;
    }
    
    try {
      // ✅ Find first available room in the selected wing
      const selectedWing = formData.roomType;
      const availableRoom = individualRooms.find(r => r.wingId === selectedWing);
      
      if (!availableRoom) {
        setError(`No rooms available in ${selectedWing} wing`);
        setLoading(false);
        return;
      }
      
      // ✅ Map add-ons to the format expected by the backend
      const addOnsMap: { [key: string]: number } = {};
      if (formData.fullBreakfast) addOnsMap['breakfast'] = 1;
      if (formData.airportShuttle) addOnsMap['shuttle'] = 1;
      if (formData.bbqSetup) addOnsMap['bbq'] = 1;
      if (formData.laundry) addOnsMap['laundry'] = 1;
      if (formData.grocery) addOnsMap['grocery'] = 1;
      
      // ✅ Create booking data
      const bookingData = {
        wingId: availableRoom.wingId,
        roomNumber: availableRoom.roomNumber,
        roomName: availableRoom.roomName,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        guests: parseInt(formData.guests) || 2,
        guestName: guestInfo.fullName,
        guestEmail: guestInfo.email,
        guestPhone: guestInfo.phone,
        guestCountry: 'Zimbabwe', // Default for now
        specialRequests: guestInfo.specialRequests || '',
        addOns: addOnsMap,
        basePrice: availableRoom.basePrice,
        totalAmount: pricing.total,
        nights: pricing.nights,
      };
      
      console.log('📝 Creating booking:', bookingData);
      
      // ✅ Call booking API
      const response = await tenantFetchJsonPublic<{ success: boolean; booking: { id: string } }>(
        `/villa/booking`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bookingData),
        }
      );
      
      console.log('✅ Booking response:', response);
      
      if (response.success && response.booking?.id) {
        // ✅ SUCCESS: Booking created!
        const bookingId = response.booking.id;
        console.log('🎉 Booking created successfully:', bookingId);
        
        // Close modal
        onClose();
        
        // ✅ Call callback to open payment modal
        if (onBookingCreated) {
          onBookingCreated(bookingId, availableRoom);
        } else {
          // Fallback: Show success message
          alert(`Booking created successfully!\\n\\nBooking ID: ${bookingId}\\nTotal: $${pricing.total}\\n\\nYou should now be redirected to payment.`);
        }
      } else {
        setError('Failed to create booking. Please try again.');
      }
      
    } catch (error) {
      console.error('❌ Booking failed:', error);
      setError('An error occurred while creating your booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-8"
      onClick={onClose}
      style={{ zoom: 1.33333 }}
    >
      <div
        className="bg-white rounded-2xl sm:rounded-3xl w-full overflow-y-auto scroll-smooth scrollbar-thin scrollbar-thumb-[#C9A45C] scrollbar-track-gray-100"
        style={{ maxWidth: '1400px', height: '95vh' }}
        onClick={(e) => e.stopPropagation()}
        ref={scrollContainerRef}
      >
        {/* Header - NOT sticky so content flows naturally */}
        <div className="bg-gradient-to-r from-[var(--teal)] to-[var(--teal-dark)] px-8 py-6 flex items-center justify-between border-b border-white/10">
          <div>
            <h2 className="text-3xl font-serif text-white mb-1">Reserve Your Stay</h2>
            <p className="text-white/70 text-sm">Experience the warmth of Villa Prince</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors hover:scale-110"
            aria-label="Close booking form"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white" style={{ zoom: 0.55 }}>
          {/* Best Price Guarantee Badge */}
          <div className="flex flex-wrap gap-3 mb-2">
            <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-full">
              <TrendingDown className="w-4 h-4 text-green-600" />
              <span className="text-sm font-semibold text-green-700">Best Price Guarantee</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-full">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-blue-700">Instant Confirmation</span>
            </div>
          </div>

          {/* Check-in & Check-out */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="flex items-center gap-2 text-sm text-[var(--charcoal)] mb-2 font-semibold">
                <Calendar className="w-4 h-4 text-[var(--gold)]" />
                Check-in
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={formData.checkIn}
                  min={new Date().toISOString().split('T')[0]} // Prevent past dates
                  onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                  className="w-full px-4 py-4 border-2 border-[var(--gray-medium)] text-[var(--charcoal)] focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none transition-all rounded-xl text-base font-medium cursor-pointer hover:border-[var(--gold)]/50"
                  style={{
                    colorScheme: 'light',
                  }}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Calendar className="w-5 h-5 text-[var(--gold)]" />
                </div>
              </div>
              {formData.checkIn && (
                <p className="mt-2 text-xs text-gray-600 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  {new Date(formData.checkIn).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              )}
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm text-[var(--charcoal)] mb-2 font-semibold">
                <Calendar className="w-4 h-4 text-[var(--gold)]" />
                Check-out
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={formData.checkOut}
                  min={formData.checkIn || new Date().toISOString().split('T')[0]} // Must be after check-in
                  onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                  className="w-full px-4 py-4 border-2 border-[var(--gray-medium)] text-[var(--charcoal)] focus:border-[var(--gold)] focus:ring-2 focus:ring-[var(--gold)]/20 focus:outline-none transition-all rounded-xl text-base font-medium cursor-pointer hover:border-[var(--gold)]/50"
                  style={{
                    colorScheme: 'light',
                  }}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Calendar className="w-5 h-5 text-[var(--gold)]" />
                </div>
              </div>
              {formData.checkOut && (
                <p className="mt-2 text-xs text-gray-600 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  {new Date(formData.checkOut).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Nights Display */}
          {formData.checkIn && formData.checkOut && calculateNights() > 0 && (
            <div className="bg-gradient-to-r from-[#C9A45C]/10 to-[#B8934D]/10 border-2 border-[#C9A45C]/30 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#C9A45C]/20 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-[#C9A45C]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Your Stay</p>
                    <p className="text-2xl font-bold text-[var(--charcoal)]">
                      {calculateNights()} {calculateNights() === 1 ? 'Night' : 'Nights'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Room Total</p>
                  <p className="text-xl font-bold text-[#C9A45C]">
                    ${(roomPrices[formData.roomType] * calculateNights()).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Guests */}
          <div>
            <label className="flex items-center gap-2 text-sm text-[var(--charcoal)] mb-2 font-semibold">
              <Users className="w-4 h-4 text-[var(--gold)]" />
              Number of Guests
            </label>
            <select
              value={formData.guests}
              onChange={(e) => setFormData({ ...formData, guests: e.target.value })}
              className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] focus:border-[var(--gold)] focus:outline-none transition-colors bg-white rounded-[6px]"
            >
              <option value="1">1 Guest</option>
              <option value="2">2 Guests</option>
              <option value="3">3 Guests</option>
              <option value="4">4 Guests</option>
              <option value="5+">5+ Guests</option>
            </select>
          </div>

          {/* Room Type */}
          <div>
            <label className="flex items-center gap-2 text-sm text-[var(--charcoal)] mb-2 font-semibold">
              <Building2 className="w-4 h-4 text-[var(--gold)]" />
              Room Type
            </label>
            <select
              value={formData.roomType}
              onChange={(e) => setFormData({ ...formData, roomType: e.target.value })}
              className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] focus:border-[var(--gold)] focus:outline-none transition-colors bg-white rounded-[6px]"
            >
              <option value="nancy">Nancy Wing - From $32/night</option>
              <option value="nicole">Nicole Wing - From $36/night</option>
              <option value="natalie">Natalie Wing - From $34/night</option>
              <option value="noreen">Noreen Wing - From $45/night</option>
            </select>
            
            {/* Live Availability Indicator */}
            <div
              className={`mt-3 px-3 py-2 rounded-md flex items-center gap-2 ${
                roomAvailability[formData.roomType] <= 2
                  ? 'bg-orange-50 border border-orange-200'
                  : 'bg-green-50 border border-green-200'
              }`}
            >
              {roomAvailability[formData.roomType] <= 2 ? (
                <>
                  <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <span className="text-sm text-orange-700">
                    <strong>Only {roomAvailability[formData.roomType]} room{roomAvailability[formData.roomType] !== 1 ? 's' : ''} left!</strong> Book now to secure your stay
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                  <span className="text-sm text-green-700">
                    <strong>Available</strong> - {roomAvailability[formData.roomType]} rooms remaining
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Full Breakfast */}
          <div className="bg-[var(--ivory)]/30 p-4 border border-[var(--gold)]/20 rounded-[6px]">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={formData.fullBreakfast}
                onChange={(e) => setFormData({ ...formData, fullBreakfast: e.target.checked })}
                className="mt-1 w-5 h-5 text-[var(--gold)] border-[var(--gray-medium)] rounded focus:ring-[var(--gold)] focus:ring-offset-0 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Utensils className="w-4 h-4 text-[var(--gold)]" />
                  <span className="font-semibold text-[var(--charcoal)]">Include Full Breakfast (+$8/person/night)</span>
                </div>
                <p className="text-xs text-[var(--gray-text)]">
                  Enjoy a delicious full breakfast each morning with local and international options
                </p>
              </div>
            </label>
          </div>

          {/* Airport Shuttle */}
          <div className="bg-[var(--ivory)]/30 p-4 border border-[var(--gold)]/20 rounded-[6px]">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={formData.airportShuttle}
                onChange={(e) => setFormData({ ...formData, airportShuttle: e.target.checked })}
                className="mt-1 w-5 h-5 text-[var(--gold)] border-[var(--gray-medium)] rounded focus:ring-[var(--gold)] focus:ring-offset-0 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Plane className="w-4 h-4 text-[var(--gold)]" />
                  <span className="font-semibold text-[var(--charcoal)]">Include Airport Shuttle (+$20)</span>
                </div>
                <p className="text-xs text-[var(--gray-text)]">
                  Convenient round-trip transportation between Robert Gabriel Mugabe International Airport and Villa Prince
                </p>
              </div>
            </label>
          </div>

          {/* BBQ Setup */}
          <div className="bg-[var(--ivory)]/30 p-4 border border-[var(--gold)]/20 rounded-[6px]">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={formData.bbqSetup}
                onChange={(e) => setFormData({ ...formData, bbqSetup: e.target.checked })}
                className="mt-1 w-5 h-5 text-[var(--gold)] border-[var(--gray-medium)] rounded focus:ring-[var(--gold)] focus:ring-offset-0 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <PartyPopper className="w-4 h-4 text-[var(--gold)]" />
                  <span className="font-semibold text-[var(--charcoal)]">BBQ Setup & Service (+$30)</span>
                </div>
                <p className="text-xs text-[var(--gray-text)]">
                  Complete BBQ setup with chef service for your outdoor dining experience
                </p>
              </div>
            </label>
          </div>

          {/* Laundry */}
          <div className="bg-[var(--ivory)]/30 p-4 border border-[var(--gold)]/20 rounded-[6px]">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={formData.laundry}
                onChange={(e) => setFormData({ ...formData, laundry: e.target.checked })}
                className="mt-1 w-5 h-5 text-[var(--gold)] border-[var(--gray-medium)] rounded focus:ring-[var(--gold)] focus:ring-offset-0 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Luggage className="w-4 h-4 text-[var(--gold)]" />
                  <span className="font-semibold text-[var(--charcoal)]">Laundry Service (+$15)</span>
                </div>
                <p className="text-xs text-[var(--gray-text)]">
                  Same-day washing and ironing service to keep your clothes fresh
                </p>
              </div>
            </label>
          </div>

          {/* Grocery */}
          <div className="bg-[var(--ivory)]/30 p-4 border border-[var(--gold)]/20 rounded-[6px]">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={formData.grocery}
                onChange={(e) => setFormData({ ...formData, grocery: e.target.checked })}
                className="mt-1 w-5 h-5 text-[var(--gold)] border-[var(--gray-medium)] rounded focus:ring-[var(--gold)] focus:ring-offset-0 cursor-pointer"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <ShoppingBag className="w-4 h-4 text-[var(--gold)]" />
                  <span className="font-semibold text-[var(--charcoal)]">Grocery Pre-Stocking (+$25)</span>
                </div>
                <p className="text-xs text-[var(--gray-text)]">
                  Have your room pre-stocked with groceries of your choice upon arrival
                </p>
              </div>
            </label>
          </div>

          {/* Guest Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm text-[var(--charcoal)] mb-2 block font-semibold">Full Name</label>
              <input
                type="text"
                required
                placeholder="John Doe"
                value={guestInfo.fullName}
                onChange={(e) => setGuestInfo({ ...guestInfo, fullName: e.target.value })}
                className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] placeholder-[var(--gray-text)] focus:border-[var(--gold)] focus:outline-none transition-colors rounded-[6px]"
              />
            </div>
            <div>
              <label className="text-sm text-[var(--charcoal)] mb-2 block font-semibold">Email</label>
              <input
                type="email"
                required
                placeholder="john@example.com"
                value={guestInfo.email}
                onChange={(e) => setGuestInfo({ ...guestInfo, email: e.target.value })}
                className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] placeholder-[var(--gray-text)] focus:border-[var(--gold)] focus:outline-none transition-colors rounded-[6px]"
              />
            </div>
          </div>

          <div>
            <label className="text-sm text-[var(--charcoal)] mb-2 block font-semibold">Phone</label>
            <input
              type="tel"
              required
              placeholder="+263 24 200 0000"
              value={guestInfo.phone}
              onChange={(e) => setGuestInfo({ ...guestInfo, phone: e.target.value })}
              className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] placeholder-[var(--gray-text)] focus:border-[var(--gold)] focus:outline-none transition-colors rounded-[6px]"
            />
          </div>

          {/* Special Requests */}
          <div>
            <label className="text-sm text-[var(--charcoal)] mb-2 block font-semibold">Special Requests</label>
            <textarea
              rows={4}
              placeholder="Any special requirements or preferences..."
              value={guestInfo.specialRequests}
              onChange={(e) => setGuestInfo({ ...guestInfo, specialRequests: e.target.value })}
              className="w-full px-4 py-3 border border-[var(--gray-medium)] text-[var(--charcoal)] placeholder-[var(--gray-text)] focus:border-[var(--gold)] focus:outline-none transition-colors resize-none rounded-[6px]"
            />
          </div>

          {/* Pricing Summary */}
          {pricing.nights > 0 && (
            <div
              className="bg-gradient-to-br from-[var(--ivory)] to-white p-6 border border-[var(--gold)] shadow-md rounded-[8px]"
            >
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-[var(--gold)]" />
                <h3 className="font-serif text-lg text-[var(--charcoal)]">Booking Summary</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[var(--gray-text)]">
                    {pricing.nights} night{pricing.nights !== 1 ? 's' : ''} × ${pricing.roomPrice}
                  </span>
                  <span className="text-[var(--charcoal)] font-medium">${pricing.roomTotal}</span>
                </div>
                {formData.fullBreakfast && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[var(--gray-text)]">Full Breakfast ({pricing.numGuests} guests × {pricing.nights} nights)</span>
                    <span className="text-[var(--charcoal)] font-medium">${pricing.breakfastPrice}</span>
                  </div>
                )}
                {formData.airportShuttle && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[var(--gray-text)]">Airport Shuttle</span>
                    <span className="text-[var(--charcoal)] font-medium">$20</span>
                  </div>
                )}
                {formData.bbqSetup && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[var(--gray-text)]">BBQ Setup</span>
                    <span className="text-[var(--charcoal)] font-medium">$30</span>
                  </div>
                )}
                {formData.laundry && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[var(--gray-text)]">Laundry Service</span>
                    <span className="text-[var(--charcoal)] font-medium">$15</span>
                  </div>
                )}
                {formData.grocery && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-[var(--gray-text)]">Grocery Delivery</span>
                    <span className="text-[var(--charcoal)] font-medium">$25</span>
                  </div>
                )}
                <div className="border-t border-[var(--gold)]/20 pt-3 flex justify-between items-center">
                  <span className="font-semibold text-[var(--charcoal)]">Total</span>
                  <span className="text-2xl font-serif text-[var(--gold)]">${pricing.total}</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm font-medium">{error}</p>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full px-8 py-4 bg-gradient-to-r from-[var(--gold)] to-[var(--gold-dark)] hover:from-[var(--gold-dark)] hover:to-[var(--gold)] text-white font-semibold text-lg transition-all duration-300 shadow-lg btn-luxury rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Creating Booking...</span>
              </>
            ) : (
              'Confirm Reservation'
            )}
          </button>

          <p className="text-xs text-[var(--gray-text)] text-center">
            By submitting, you agree to our terms and conditions. A confirmation email will be sent upon successful booking.
          </p>
        </form>
      </div>
    </div>
  );
}