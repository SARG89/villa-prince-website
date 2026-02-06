import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, User, Mail, Phone, MapPin, Loader2, CreditCard } from 'lucide-react';
import { PaymentMethodSelector } from '../PaymentMethodSelector';
import { PaymentProcessor } from '../PaymentProcessor';
import { CompactCalendar } from '../CompactCalendar';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { tenantFetchJsonPublic, tenantFetchJson } from '../../utils/tenantApi';
import { Portal } from '../ui/Portal'; // ✅ FIX: Portal to escape Figma navigation context

interface IndividualRoom {
  wingId: string;
  roomNumber: number;
  roomName: string;
  basePrice: number;
  maxOccupancy: number;
}

interface BookingCheckoutProps {
  room: IndividualRoom;
  onClose: () => void;
  onSuccess: (bookingId: string) => void;
  initialCheckIn?: Date;
  initialCheckOut?: Date;
  initialGuests?: number;
}

interface AddOnService {
  id: string;
  name: string;
  price: number;
  unit: string;
  description: string;
}

const addOnServices: AddOnService[] = [
  { id: 'breakfast', name: 'Full Breakfast', price: 8, unit: 'per person/night', description: 'English breakfast service' },
  { id: 'shuttle', name: 'Airport Shuttle', price: 20, unit: 'one-way', description: 'Pick-up or drop-off' },
  { id: 'bbq', name: 'BBQ Setup & Service', price: 30, unit: 'per session', description: 'Equipment and assistance' },
  { id: 'laundry', name: 'Laundry Service', price: 15, unit: 'per load', description: 'Wash, dry, and fold' },
  { id: 'grocery', name: 'Grocery Pre-Stocking', price: 25, unit: 'per service', description: 'Fridge stocked on arrival' },
];

export function BookingCheckout({ room, onClose, onSuccess, initialCheckIn, initialCheckOut, initialGuests }: BookingCheckoutProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Dates
  const [checkIn, setCheckIn] = useState(initialCheckIn ? initialCheckIn.toISOString().split('T')[0] : '');
  const [checkOut, setCheckOut] = useState(initialCheckOut ? initialCheckOut.toISOString().split('T')[0] : '');
  const [guests, setGuests] = useState(initialGuests || 1);

  // Step 2: Add-ons
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, number>>({});

  // Step 3: Guest Info
  const [guestInfo, setGuestInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    country: '',
    specialRequests: '',
  });

  // Step 4: Payment
  const [paymentMethod, setPaymentMethod] = useState<'ecocash' | 'onemoney' | 'card' | 'cash' | null>(null);
  const [paymentPhone, setPaymentPhone] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const calculateNights = () => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.max(0, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  };

  const calculateTotal = () => {
    const nights = calculateNights();
    let total = room.basePrice * nights;

    // Add-ons
    Object.entries(selectedAddOns).forEach(([addOnId, quantity]) => {
      const addOn = addOnServices.find(s => s.id === addOnId);
      if (addOn) {
        if (addOnId === 'breakfast') {
          total += addOn.price * quantity * nights * guests;
        } else {
          total += addOn.price * quantity;
        }
      }
    });

    return total;
  };

  const checkAvailability = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await tenantFetchJsonPublic<{ available: boolean; blockedDate?: string }>(
        `/villa/availability/check`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            wingId: room.wingId,
            roomNumber: room.roomNumber,
            checkIn,
            checkOut,
          }),
        }
      );

      if (data.available) {
        setStep(2);
      } else {
        setError(`Sorry, this room is not available on ${data.blockedDate}. Please choose different dates.`);
      }
    } catch (err) {
      setError('Error checking availability. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createBooking = async () => {
    // ✅ Defensive guard - prevent double submission
    if (loading) return;
    
    setLoading(true);
    setError('');
    
    console.log('🎯 createBooking started');

    try {
      const bookingData = {
        wingId: room.wingId,
        roomNumber: room.roomNumber,
        roomName: room.roomName,
        checkIn,
        checkOut,
        guests,
        guestName: `${guestInfo.firstName} ${guestInfo.lastName}`,
        guestEmail: guestInfo.email,
        guestPhone: guestInfo.phone,
        guestCountry: guestInfo.country,
        specialRequests: guestInfo.specialRequests,
        addOns: selectedAddOns,
        basePrice: room.basePrice,
        totalAmount: calculateTotal(),
        nights: calculateNights(),
      };
      
      console.log('📝 Booking data:', bookingData);

      // ✅ FIXED: Use tenantFetchJsonPublic since this is a public guest booking
      const data = await tenantFetchJsonPublic<{ success: boolean; booking: { id: string } }>(
        `/villa/booking`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bookingData),
        }
      );
      
      console.log('✅ API response:', data);

      if (data.success) {
        setBookingId(data.booking.id);
        setStep(4); // Move to payment step
        console.log('🎉 Booking created, moving to payment');
      } else {
        setError('Failed to create booking. Please try again.');
        console.error('❌ Booking failed:', data);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error creating booking. Please try again.';
      setError(errorMessage);
      console.error('❌ createBooking error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    if (bookingId) {
      onSuccess(bookingId);
    }
  };

  const handlePaymentError = (errorMsg: string) => {
    setError(errorMsg);
    setProcessingPayment(false);
  };

  const toggleAddOn = (addOnId: string) => {
    setSelectedAddOns(prev => {
      const newAddOns = { ...prev };
      if (newAddOns[addOnId]) {
        delete newAddOns[addOnId];
      } else {
        newAddOns[addOnId] = 1;
      }
      return newAddOns;
    });
  };

  const updateAddOnQuantity = (addOnId: string, quantity: number) => {
    if (quantity <= 0) {
      setSelectedAddOns(prev => {
        const newAddOns = { ...prev };
        delete newAddOns[addOnId];
        return newAddOns;
      });
    } else {
      setSelectedAddOns(prev => ({ ...prev, [addOnId]: quantity }));
    }
  };

  const minDate = new Date().toISOString().split('T')[0];
  const minCheckOut = checkIn ? new Date(new Date(checkIn).getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0] : minDate;

  return (
    <Portal>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-8"
        onClick={onClose}
        style={{ zoom: 1.33333 }}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="bg-gradient-to-br from-white via-[#FAF8F4] to-white rounded-2xl sm:rounded-3xl w-full overflow-y-auto scroll-smooth scrollbar-thin scrollbar-thumb-[#C9A45C] scrollbar-track-gray-100 shadow-2xl border-2 border-[#C9A45C]/20"
          onClick={(e) => e.stopPropagation()} // ✅ FIX: Prevent click bubbling
          style={{ maxWidth: '1400px', height: '95vh' }}
        >
          {/* Premium Header with Gradient */}
          <div className="sticky top-0 bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] text-white p-3 sm:p-4 flex items-center justify-between z-10 border-b border-[#C9A45C]/20">
            <div>
              <h2 className="text-xl sm:text-2xl font-cormorant font-light mb-0.5 tracking-tight">Complete Your Reservation</h2>
              <p className="text-[#C9A45C]/90 text-xs sm:text-sm font-light tracking-wide">{room.roomName}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hover:bg-white/10 p-2 rounded-full transition-all duration-300 hover:rotate-90 touch-manipulation flex-shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Enhanced Progress Indicator */}
          <div className="flex items-center justify-center gap-3 px-8 py-3 bg-gradient-to-b from-[#FAF8F4] to-white border-b border-gray-100">
            {[
              { num: 1, label: 'Dates' },
              { num: 2, label: 'Services' },
              { num: 3, label: 'Details' }
            ].map(({ num, label }, idx) => (
              <div key={num} className="flex items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-500 ${
                    step >= num 
                      ? 'bg-gradient-to-br from-[#C9A45C] to-[#B8934D] text-white shadow-lg scale-110' 
                      : 'bg-gray-100 text-gray-400 border-2 border-gray-200'
                  }`}>
                    {step > num ? <Check className="w-5 h-5" /> : num}
                  </div>
                  <span className={`text-xs font-medium transition-colors ${
                    step >= num ? 'text-[#C9A45C]' : 'text-gray-400'
                  }`}>{label}</span>
                </div>
                {idx < 2 && (
                  <div className={`w-20 h-0.5 mx-3 mb-5 transition-all duration-500 ${
                    step > num ? 'bg-gradient-to-r from-[#C9A45C] to-[#B8934D]' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>

          {/* Content with custom scrollbar */}
          <div className="p-6 sm:p-8 max-h-[calc(95vh-200px)] overflow-y-auto scrollbar-thin scrollbar-thumb-[#C9A45C] scrollbar-track-gray-100" style={{ zoom: 0.55 }}>
            <AnimatePresence mode="wait">
              {/* Step 1: Dates */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <h3 className="text-2xl font-cormorant text-[#0E2F2B] mb-6">Select Your Dates</h3>
                  
                  <div className="space-y-6">
                    {/* Premium Visual Calendar */}
                    <div className="flex justify-center">
                      <CompactCalendar
                        wingId={room.wingId}
                        roomNumber={room.roomNumber}
                        selectedCheckIn={checkIn ? new Date(checkIn) : null}
                        selectedCheckOut={checkOut ? new Date(checkOut) : null}
                        onDateSelect={(checkInDate, checkOutDate) => {
                          setCheckIn(checkInDate.toISOString().split('T')[0]);
                          setCheckOut(checkOutDate.toISOString().split('T')[0]);
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="guests-select" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                        <User className="w-4 h-4 inline mr-2 text-[#C9A45C]" />
                        Number of Guests
                      </label>
                      <select
                        id="guests-select"
                        name="guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 font-medium text-[#2A2A2A]"
                      >
                        {Array.from({ length: room.maxOccupancy }, (_, i) => i + 1).map(n => (
                          <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>
                        ))}
                      </select>
                    </div>

                    {calculateNights() > 0 && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] p-6 rounded-2xl border border-[#C9A45C]/20 shadow-sm"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className="text-sm text-[#7A7A7A] uppercase tracking-wide font-medium">Duration</p>
                            <p className="text-lg font-semibold text-[#2A2A2A]">
                              {calculateNights()} {calculateNights() === 1 ? 'night' : 'nights'} • {guests} {guests === 1 ? 'guest' : 'guests'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-[#7A7A7A] uppercase tracking-wide font-medium">Subtotal</p>
                            <p className="text-3xl font-cormorant font-semibold text-[#C9A45C]">
                              ${room.basePrice * calculateNights()}
                            </p>
                          </div>
                        </div>
                        <div className="text-xs text-[#7A7A7A] bg-white/60 px-3 py-2 rounded-lg">
                          💡 Best price guaranteed • Free cancellation within 24 hours
                        </div>
                      </motion.div>
                    )}

                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-red-50 border-2 border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3"
                      >
                        <div className="w-5 h-5 rounded-full bg-red-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <X className="w-3 h-3" />
                        </div>
                        <p className="flex-1">{error}</p>
                      </motion.div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        checkAvailability();
                      }}
                      disabled={!checkIn || !checkOut || loading}
                      className="group w-full bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white py-4 px-6 rounded-xl hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2 font-semibold relative overflow-hidden min-h-[56px] touch-manipulation"
                    >
                      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin relative z-10" />
                          <span className="relative z-10">Checking Availability...</span>
                        </>
                      ) : (
                        <span className="relative z-10">Check Availability & Continue</span>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Add-ons */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <h3 className="text-2xl font-cormorant text-[#0E2F2B] mb-2">Enhance Your Stay</h3>
                  <p className="text-[#7A7A7A] mb-6">Select optional services (you can skip this step)</p>
                  
                  <div className="space-y-4 mb-6">
                    {addOnServices.map(service => (
                      <div
                        key={service.id}
                        className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${
                          selectedAddOns[service.id] ? 'border-[#C9A45C] bg-[#C9A45C]/5' : 'border-gray-200 hover:border-[#C9A45C]/50'
                        }`}
                        onClick={() => !selectedAddOns[service.id] && toggleAddOn(service.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                selectedAddOns[service.id] ? 'border-[#C9A45C] bg-[#C9A45C]' : 'border-gray-300'
                              }`}>
                                {selectedAddOns[service.id] && <Check className="w-3 h-3 text-white" />}
                              </div>
                              <h4 className="font-semibold text-[#2A2A2A]">{service.name}</h4>
                            </div>
                            <p className="text-sm text-[#7A7A7A] ml-8">{service.description}</p>
                          </div>
                          <div className="text-right ml-4">
                            <p className="font-semibold text-[#C9A45C]">${service.price}</p>
                            <p className="text-xs text-[#7A7A7A]">{service.unit}</p>
                          </div>
                        </div>

                        {selectedAddOns[service.id] && (
                          <div className="flex items-center gap-3 mt-3 ml-8">
                            <label className="text-sm text-[#2A2A2A]">Quantity:</label>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAddOnQuantity(service.id, selectedAddOns[service.id] - 1);
                                }}
                                className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                              >
                                -
                              </button>
                              <span className="w-12 text-center font-medium">{selectedAddOns[service.id]}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateAddOnQuantity(service.id, selectedAddOns[service.id] + 1);
                                }}
                                className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 border-2 border-gray-300 text-[#2A2A2A] py-4 rounded-xl hover:bg-gray-50 transition-all"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="flex-1 bg-[#C9A45C] text-white py-4 rounded-xl hover:bg-[#B8935A] transition-all"
                    >
                      Continue
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Guest Info */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <h3 className="text-2xl font-cormorant text-[#0E2F2B] mb-6">Guest Information</h3>
                  
                  {/* ✅ FIX: Wrap in controlled form to prevent native navigation */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      createBooking();
                    }}
                  >
                    <div className="space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label htmlFor="first-name-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                            <User className="w-4 h-4 inline mr-2 text-[#C9A45C]" />
                            First Name
                          </label>
                          <input
                            type="text"
                            id="first-name-input"
                            name="firstName"
                            autoComplete="given-name"
                            value={guestInfo.firstName}
                            onChange={(e) => setGuestInfo({ ...guestInfo, firstName: e.target.value })}
                            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 placeholder:text-gray-400"
                            placeholder="John"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="last-name-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                            Last Name
                          </label>
                          <input
                            type="text"
                            id="last-name-input"
                            name="lastName"
                            autoComplete="family-name"
                            value={guestInfo.lastName}
                            onChange={(e) => setGuestInfo({ ...guestInfo, lastName: e.target.value })}
                            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 placeholder:text-gray-400"
                            placeholder="Doe"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="email-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                          <Mail className="w-4 h-4 inline mr-2 text-[#C9A45C]" />
                          Email Address
                        </label>
                        <input
                          type="email"
                          id="email-input"
                          name="email"
                          autoComplete="email"
                          value={guestInfo.email}
                          onChange={(e) => setGuestInfo({ ...guestInfo, email: e.target.value })}
                          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 placeholder:text-gray-400"
                          placeholder="john.doe@example.com"
                          required
                        />
                      </div>

                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label htmlFor="phone-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                            <Phone className="w-4 h-4 inline mr-2 text-[#C9A45C]" />
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            id="phone-input"
                            name="phone"
                            autoComplete="tel"
                            value={guestInfo.phone}
                            onChange={(e) => setGuestInfo({ ...guestInfo, phone: e.target.value })}
                            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 placeholder:text-gray-400"
                            placeholder="+263 77 123 4567"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="country-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                            <MapPin className="w-4 h-4 inline mr-2 text-[#C9A45C]" />
                            Country
                          </label>
                          <input
                            type="text"
                            id="country-input"
                            name="country"
                            autoComplete="country-name"
                            value={guestInfo.country}
                            onChange={(e) => setGuestInfo({ ...guestInfo, country: e.target.value })}
                            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 placeholder:text-gray-400"
                            placeholder="Zimbabwe"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="special-requests-input" className="block text-sm font-semibold text-[#2A2A2A] mb-3 tracking-wide">
                          Special Requests <span className="text-gray-400 font-normal">(Optional)</span>
                        </label>
                        <textarea
                          id="special-requests-input"
                          name="specialRequests"
                          value={guestInfo.specialRequests}
                          onChange={(e) => setGuestInfo({ ...guestInfo, specialRequests: e.target.value })}
                          rows={4}
                          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-[#C9A45C]/30 focus:border-[#C9A45C] transition-all duration-300 bg-white hover:border-gray-300 resize-none placeholder:text-gray-400"
                          placeholder="Let us know if you have any special requirements such as early check-in, late check-out, dietary restrictions, or accessibility needs..."
                        />
                      </div>

                      {/* Booking Summary */}
                      <div className="bg-[#FAF8F4] p-6 rounded-xl">
                        <h4 className="font-semibold text-[#2A2A2A] mb-4">Booking Summary</h4>
                        <div className="space-y-2 text-sm mb-4">
                          <div className="flex justify-between">
                            <span className="text-[#7A7A7A]">{room.roomName}</span>
                            <span className="text-[#2A2A2A]">${room.basePrice} x {calculateNights()} nights</span>
                          </div>
                          {Object.entries(selectedAddOns).map(([id, qty]) => {
                            const service = addOnServices.find(s => s.id === id);
                            if (!service) return null;
                            return (
                              <div key={id} className="flex justify-between">
                                <span className="text-[#7A7A7A]">{service.name} x {qty}</span>
                                <span className="text-[#2A2A2A]">${service.price * qty}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="border-t border-gray-300 pt-3 flex justify-between items-center">
                          <span className="font-semibold text-[#2A2A2A]">Total</span>
                          <span className="text-3xl font-cormorant text-[#C9A45C]">${calculateTotal()}</span>
                        </div>
                      </div>

                      {error && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-xl">
                          {error}
                        </div>
                      )}

                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          disabled={loading}
                          className="flex-1 border-2 border-gray-300 text-[#2A2A2A] py-4 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
                        >
                          Back
                        </button>
                        {/* ✅ FIX: Changed to type="submit" and removed onClick handler */}
                        <button
                          type="submit"
                          disabled={loading || !guestInfo.firstName || !guestInfo.lastName || !guestInfo.email || !guestInfo.phone || !guestInfo.country}
                          className="flex-1 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] hover:from-[#12393A] hover:to-[#0E2F2B] text-white py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 border border-[#C9A45C]/30 shadow-lg"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              <span>Processing...</span>
                            </>
                          ) : (
                            <>
                              <CreditCard className="w-5 h-5" />
                              <span>Continue to Payment</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-center text-[#7A7A7A]">
                        Free cancellation up to 24 hours before check-in.
                      </p>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* Step 4: Payment */}
              {step === 4 && bookingId && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <h3 className="text-3xl font-cormorant font-semibold text-[#2A2A2A] mb-2">
                      Complete Payment
                    </h3>
                    <p className="text-[#7A7A7A]">Choose your payment method</p>
                  </div>

                  {!processingPayment ? (
                    <div className="space-y-6">
                      <PaymentMethodSelector
                        selectedMethod={paymentMethod}
                        onSelect={setPaymentMethod}
                        onPhoneChange={setPaymentPhone}
                        phone={paymentPhone}
                        totalAmount={calculateTotal()}
                      />

                      {error && (
                        <div className="bg-red-50 text-red-700 p-4 rounded-xl">
                          {error}
                        </div>
                      )}

                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          disabled={processingPayment}
                          className="flex-1 border-2 border-gray-300 text-[#2A2A2A] py-4 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50"
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!paymentMethod) {
                              setError('Please select a payment method');
                              return;
                            }
                            if ((paymentMethod === 'ecocash' || paymentMethod === 'onemoney') && !paymentPhone) {
                              setError('Please enter your mobile number');
                              return;
                            }
                            setProcessingPayment(true);
                            setError('');
                          }}
                          disabled={!paymentMethod || processingPayment}
                          className="flex-1 bg-[#C9A45C] text-white py-4 rounded-xl hover:bg-[#B8935A] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                          <Check className="w-5 h-5" />
                          <span>Pay ${calculateTotal().toFixed(2)}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <PaymentProcessor
                      bookingId={bookingId}
                      amount={calculateTotal()}
                      method={paymentMethod!}
                      phone={paymentPhone}
                      onSuccess={handlePaymentSuccess}
                      onError={handlePaymentError}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Portal>
  );
}